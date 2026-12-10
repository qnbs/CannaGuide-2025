/**
 * The process plumbing of the native updater qualification (GH #987 / #995): a feed server
 * behind a CONNECT proxy that lets only the updater endpoint through, the published AppImage
 * in an isolated synthetic profile, and AT-SPI to drive its window. Nothing here judges a
 * result; `desktop-updater-qualify-lib.mjs` does.
 *
 * The app trusts the throwaway CA only through SSL_CERT_FILE and reaches the feed only
 * through HTTPS_PROXY, both set on the one child process: no hosts file, no system store,
 * no root. The proxy records CONNECT requests. Native CI separately restricts direct
 * network access by running the app, probe and test servers in a namespace without an uplink.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
    SMOKE_PROFILE_PREFIX,
    infoDigest,
    readMetadata,
    recordKeys,
    recordsDigest,
} from './desktop-smoke-idb.mjs'
import { createFeedServer, generateTlsMaterial } from './desktop-updater-feed.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const PROBE = join(HERE, 'desktop-atspi.py')
const CONNECT_LINE = /^CONNECT ([^:\s]+):(\d+) HTTP\/1\.[01]$/

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/** Polls `read` until it returns something truthy or the time is up; returns the last value. */
export async function waitFor(read, timeoutMs, stepMs = 1500) {
    const deadline = Date.now() + timeoutMs
    let value = await read()
    while (!value && Date.now() < deadline) {
        await sleep(stepMs)
        value = await read()
    }
    return value
}

const liveApps = new Set()
const liveDirs = new Set()
const liveServers = new Set()

/** A folder that `releaseDir` removes, or `emergencyCleanup` when the run is cancelled. */
export function trackDir(dir) {
    liveDirs.add(dir)
    return dir
}

export function releaseDir(dir) {
    rmSync(dir, { recursive: true, force: true })
    liveDirs.delete(dir)
}

const killGroup = (pid, signal) => {
    try {
        process.kill(-pid, signal)
    } catch {
        // A process can exit between observation and signalling.
    }
}

/** Stop the scenario's own listeners and processes before removing its temporary files. */
export async function emergencyCleanup() {
    for (const close of liveServers) close()
    await Promise.all(Array.from(liveApps, (app) => app.kill()))
    for (const dir of liveDirs) releaseDir(dir)
}

/** A new empty profile folder with the XDG layout the app writes into. */
export function createProfile() {
    const root = trackDir(mkdtempSync(join(tmpdir(), SMOKE_PROFILE_PREFIX)))
    try {
        for (const dir of ['home', 'data', 'config', 'cache', 'state', 'runtime']) {
            mkdirSync(join(root, dir), { mode: 0o700 })
        }
        return root
    } catch (error) {
        releaseDir(root)
        throw error
    }
}

const MAX_HEAD_BYTES = 8192
const HEAD_TIMEOUT_MS = 5000
const TUNNEL_IDLE_MS = 30_000

/** Read one bounded CONNECT header, preserving bytes after its terminator. */
function readHead(client, done) {
    let buffered = Buffer.alloc(0)
    const timer = setTimeout(() => client.destroy(), HEAD_TIMEOUT_MS)
    client.once('close', () => clearTimeout(timer))
    const onData = (chunk) => {
        buffered = Buffer.concat([buffered, chunk])
        const end = buffered.indexOf('\r\n\r\n')
        if (end === -1 && buffered.length <= MAX_HEAD_BYTES) return
        clearTimeout(timer)
        client.off('data', onData)
        client.pause()
        if (end === -1 || end + 4 > MAX_HEAD_BYTES) {
            done('', Buffer.alloc(0))
            return
        }
        done(buffered.subarray(0, end).toString('latin1'), buffered.subarray(end + 4))
    }
    client.on('data', onData)
}

/** A proxy that tunnels `allowedTarget` to `upstreamPort` and refuses every other CONNECT. */
function createProxy(allowedTarget, upstreamPort, proxied) {
    return createServer((client) => {
        client.on('error', () => client.destroy())
        readHead(client, (head, rest) => {
            const match = CONNECT_LINE.exec(head.split('\r\n')[0])
            const target = match ? `${match[1]}:${match[2]}` : 'not a CONNECT request'
            const allowed = target === allowedTarget
            proxied.push({ target, allowed, at: Date.now() })
            if (!allowed) {
                client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
                return
            }
            const upstream = connect(upstreamPort, '127.0.0.1', () => {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
                if (rest.length > 0) upstream.write(rest)
                upstream.pipe(client)
                client.pipe(upstream)
            })
            upstream.on('error', () => client.destroy())
            upstream.on('close', () => client.destroy())
            client.on('close', () => upstream.destroy())
            client.setTimeout(TUNNEL_IDLE_MS, () => client.destroy())
        })
    })
}

const listen = (server) =>
    new Promise((done, reject) => {
        server.once('error', reject)
        server.listen(0, '127.0.0.1', () => {
            server.off('error', reject)
            done(server.address().port)
        })
    })

/** Close the listener and every accepted socket, including incomplete handshakes. */
function ownServer(server) {
    const sockets = new Set()
    server.on('connection', (socket) => {
        sockets.add(socket)
        socket.once('close', () => sockets.delete(socket))
    })
    const close = () => {
        liveServers.delete(close)
        server.close()
        for (const socket of sockets) socket.destroy()
    }
    liveServers.add(close)
    return close
}

/**
 * The feed, the proxy and the CA for one scenario. `requests` and `proxied` fill while the
 * app runs; `reset()` empties them between two starts.
 */
export async function startInterception({ feedVariant, version, currentVersion, workDir }) {
    const host = 'github.com'
    const tls = generateTlsMaterial(join(workDir, 'tls'), host)
    const feed = createFeedServer({
        variant: feedVariant,
        version,
        currentVersion,
        origin: `https://${host}`,
        key: readFileSync(tls.key),
        cert: readFileSync(tls.cert),
    })
    const closeFeed = ownServer(feed.server)
    let closeProxy
    try {
        const proxied = []
        const feedPort = await listen(feed.server)
        const proxy = createProxy(`${host}:443`, feedPort, proxied)
        closeProxy = ownServer(proxy)
        const proxyPort = await listen(proxy)
        return {
            ca: tls.ca,
            proxyUrl: `http://127.0.0.1:${proxyPort}`,
            requests: feed.requests,
            tlsErrors: feed.tlsErrors,
            proxied,
            reset: () => {
                feed.requests.length = 0
                feed.tlsErrors.length = 0
                proxied.length = 0
            },
            close: () => {
                closeProxy()
                closeFeed()
            },
        }
    } catch (error) {
        closeProxy?.()
        closeFeed()
        throw error
    }
}

// GUI/session variables supplied by dbus-run-session and xvfb-run.
const SESSION_SETTINGS = ['DISPLAY', 'XAUTHORITY', 'DBUS_SESSION_BUS_ADDRESS', 'LANG', 'LC_ALL']

/** The environment of the app: an isolated profile, the proxy and, if trusted, the CA. */
export function appEnvironment({ profile, proxyUrl, ca, trustCa, extractAndRun }) {
    const env = {
        PATH: '/usr/bin:/bin',
        HOME: join(profile, 'home'),
        XDG_DATA_HOME: join(profile, 'data'),
        XDG_CONFIG_HOME: join(profile, 'config'),
        XDG_CACHE_HOME: join(profile, 'cache'),
        XDG_STATE_HOME: join(profile, 'state'),
        XDG_RUNTIME_DIR: join(profile, 'runtime'),
        NO_AT_BRIDGE: '0',
        GIO_USE_NETWORK_MONITOR: 'netlink',
        HTTPS_PROXY: proxyUrl,
        https_proxy: proxyUrl,
    }
    for (const name of SESSION_SETTINGS) {
        if (process.env[name] !== undefined) env[name] = process.env[name]
    }
    if (trustCa) env.SSL_CERT_FILE = ca
    if (extractAndRun) env.APPIMAGE_EXTRACT_AND_RUN = '1'
    return env
}

/** Starts the AppImage in its own process group; `stop()` asks first and kills only if ignored. */
export function launchApp(appImage, env, args = []) {
    const child = spawn(resolve(appImage), args, {
        env,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = Buffer.alloc(0)
    let exit = null
    let closed = false
    const collect = (chunk) => {
        output = Buffer.concat([output, chunk]).subarray(-256 * 1024)
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    // A file that cannot be started ends the run the same way as one that exits.
    child.on('error', (error) => {
        exit = { code: null, signal: null, error: error.message }
    })
    child.on('exit', (code, signal) => {
        exit = { code, signal }
    })
    child.on('close', () => {
        closed = true
    })
    const kill = async () => {
        if (child.pid) killGroup(child.pid, 'SIGKILL')
        await waitFor(() => closed, 2000, 50)
        liveApps.delete(app)
    }
    const app = {
        output: () => output,
        exited: () => exit,
        kill,
        async stop(graceMs = 15_000) {
            const requested = !exit && Boolean(child.pid)
            if (requested) killGroup(child.pid, 'SIGTERM')
            const stopped = requested && (await waitFor(() => closed, graceMs, 100))
            await kill()
            const normal = exit?.signal === 'SIGTERM' || exit?.code === 0
            return { stoppedOnRequest: Boolean(stopped && normal), exit }
        },
    }
    liveApps.add(app)
    return app
}

/** The AT-SPI commands of `desktop-atspi.py`, each one a short-lived python process. */
export function createProbe(appPattern = 'canna') {
    let lastError = null
    const run = (...args) => {
        const result = spawnSync('python3', ['-I', PROBE, ...args], {
            encoding: 'utf8',
            timeout: 15_000,
        })
        try {
            if (result.status !== 0) throw new Error('probe failed')
            const value = JSON.parse(result.stdout)
            lastError = null
            return value
        } catch {
            lastError = (
                result.error?.message ||
                result.stderr ||
                result.stdout ||
                'no output'
            ).slice(0, 300)
            return { error: lastError }
        }
    }
    const apps = () => {
        const result = run('apps')
        return Array.isArray(result) ? result : []
    }
    return {
        apps,
        lastError: () => lastError,
        accessible: () => apps().find((name) => new RegExp(appPattern, 'i').test(name)) ?? null,
        texts: () => run('texts', appPattern).texts ?? [],
        dump: () => run('dump', appPattern, '6000'),
        showing: () => (run('dump', appPattern, '6000').nodes ?? []).filter((node) => node.showing),
        act: (role, name, { any = false } = {}) =>
            run('act', appPattern, role, name, ...(any ? ['any'] : [])),
    }
}

/** Why a window did not show: how the app ended, what AT-SPI sees and the end of its output. */
export function describeApp(app, probe) {
    const exit = app.exited()
    const tail = app.output().toString('utf8').slice(-600).replace(/\s+/g, ' ')
    const failure = probe.lastError() ?? 'none'
    return `exit ${exit ? JSON.stringify(exit) : 'none'}; probe error: ${failure}; output: ${tail}`
}

/** Waits for the app's window: accessible through AT-SPI and showing some text. */
export function createWindowWaiter(probe, timeoutMs, stepMs = 2000) {
    return async (app) => {
        const shown = await waitFor(
            () => {
                requireRunning(app, probe)
                return probe.accessible() && probe.texts().length >= 5
            },
            timeoutMs,
            stepMs,
        )
        if (!shown)
            throw new Error(`the app window never became accessible (${describeApp(app, probe)})`)
    }
}

export function requireRunning(app, probe) {
    if (app.exited()) throw new Error(`the app exited early (${describeApp(app, probe)})`)
}

const escapePattern = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const exactly = (text) => `^${escapePattern(text)}$`

// First run: the age gate, the language, the wizard, then the legal notice, by button name.
const ONBOARDING_ORDER = [
    /agree/i,
    /grow|perfect|finish|done|get started/i,
    /^(accept|allow|continue|next|skip|got it|start|close|ok)\b/i,
    /^English$/,
]
const NOT_A_CHOICE = /under 18|deutsch|espanol|francais|nederlands|^back$/i

/** Clicks through first-run dialogs and returns the names of actions that ran. */
export async function onboard(probe, log, maxSteps = 14) {
    const chosen = []
    for (let index = 0; index < maxSteps; index += 1) {
        const nodes = probe.showing()
        if (!nodes.some((node) => node.role === 'dialog')) break
        const buttons = nodes.filter(
            (node) => node.role === 'push button' && node.name && !NOT_A_CHOICE.test(node.name),
        )
        const pick =
            ONBOARDING_ORDER.map((order) => buttons.find((b) => order.test(b.name))).find(
                Boolean,
            ) ?? buttons[0]
        if (!pick) break
        const { acted } = probe.act('^push button$', exactly(pick.name))
        log(`onboarding: ${pick.name}, acted ${Boolean(acted)}`)
        if (acted) chosen.push(pick.name)
        await sleep(2500)
    }
    return chosen
}

/** The databases of a profile as the smoke tests read them; a failed read keeps its reason. */
export function snapshotProfile(profile) {
    try {
        return {
            metadata: readMetadata(profile),
            info: infoDigest(profile),
            records: recordsDigest(profile),
            keys: recordKeys(profile),
            error: null,
        }
    } catch (error) {
        return { metadata: [], info: [], records: [], keys: [], error: error.message }
    }
}
