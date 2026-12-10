/**
 * The process plumbing of the native updater qualification (GH #987 / #995): a feed server
 * behind a CONNECT proxy that lets only the updater endpoint through, the published AppImage
 * in an isolated synthetic profile, and AT-SPI to drive its window. Nothing here judges a
 * result; `desktop-updater-qualify-lib.mjs` does.
 *
 * The app trusts the throwaway CA only through SSL_CERT_FILE and reaches the feed only
 * through HTTPS_PROXY, both set on the one child process: no hosts file, no system store,
 * no root.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SMOKE_PROFILE_PREFIX, readMetadata, recordKeys } from './desktop-smoke-idb.mjs'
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

/** A new empty profile folder with the XDG layout the app writes into. */
export function createProfile() {
    const root = mkdtempSync(join(tmpdir(), SMOKE_PROFILE_PREFIX))
    for (const dir of ['home', 'data', 'config', 'cache', 'state']) {
        mkdirSync(join(root, dir), { recursive: true })
    }
    return root
}

/** A proxy that tunnels `allowedTarget` to `upstreamPort` and refuses every other CONNECT. */
function createProxy(allowedTarget, upstreamPort, proxied) {
    return createServer((client) => {
        client.once('data', (chunk) => {
            const match = CONNECT_LINE.exec(chunk.toString('latin1').split('\r\n')[0])
            const target = match ? `${match[1]}:${match[2]}` : 'not a CONNECT request'
            const allowed = target === allowedTarget
            proxied.push({ target, allowed, at: Date.now() })
            if (!allowed) {
                client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
                return
            }
            const upstream = connect(upstreamPort, '127.0.0.1', () => {
                client.write('HTTP/1.1 200 Connection Established\r\n\r\n')
                upstream.pipe(client)
                client.pipe(upstream)
            })
            upstream.on('error', () => client.destroy())
            client.on('error', () => upstream.destroy())
        })
        client.on('error', () => undefined)
    })
}

const listen = (server) =>
    new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)))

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
    const proxied = []
    const feedPort = await listen(feed.server)
    const proxy = createProxy(`${host}:443`, feedPort, proxied)
    const proxyPort = await listen(proxy)
    return {
        ca: tls.ca,
        proxyUrl: `http://127.0.0.1:${proxyPort}`,
        requests: feed.requests,
        proxied,
        reset: () => {
            feed.requests.length = 0
            proxied.length = 0
        },
        close: () => {
            proxy.close()
            feed.server.close()
        },
    }
}

/** The environment of the app: an isolated profile, the proxy and, if trusted, the CA. */
export function appEnvironment({ profile, proxyUrl, ca, trustCa, extractAndRun }) {
    const env = {
        ...process.env,
        HOME: join(profile, 'home'),
        XDG_DATA_HOME: join(profile, 'data'),
        XDG_CONFIG_HOME: join(profile, 'config'),
        XDG_CACHE_HOME: join(profile, 'cache'),
        XDG_STATE_HOME: join(profile, 'state'),
        HTTPS_PROXY: proxyUrl,
        https_proxy: proxyUrl,
    }
    for (const name of [
        'NO_PROXY',
        'no_proxy',
        'ALL_PROXY',
        'all_proxy',
        'HTTP_PROXY',
        'http_proxy',
    ]) {
        delete env[name]
    }
    for (const name of ['SSL_CERT_FILE', 'SSL_CERT_DIR', 'APPIMAGE_EXTRACT_AND_RUN'])
        delete env[name]
    if (trustCa) env.SSL_CERT_FILE = ca
    if (extractAndRun) env.APPIMAGE_EXTRACT_AND_RUN = '1'
    return env
}

const killGroup = (child, signal) => {
    try {
        process.kill(-child.pid, signal)
    } catch {
        // the group is already gone
    }
}

/** Starts the AppImage in its own process group; `stop()` asks first and kills only if ignored. */
export function launchApp(appImage, env) {
    const child = spawn(resolve(appImage), [], {
        env,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
    })
    const output = []
    let exit = null
    child.stdout.on('data', (chunk) => output.push(chunk))
    child.stderr.on('data', (chunk) => output.push(chunk))
    child.on('exit', (code, signal) => {
        exit = { code, signal }
    })
    return {
        output: () => Buffer.concat(output),
        exited: () => exit,
        async stop(graceMs = 15_000) {
            if (exit) return { stoppedOnRequest: false, exit }
            killGroup(child, 'SIGTERM')
            const stopped = await waitFor(() => exit !== null, graceMs, 500)
            if (!stopped) killGroup(child, 'SIGKILL')
            await sleep(500)
            return { stoppedOnRequest: Boolean(stopped), exit }
        },
    }
}

/** The AT-SPI commands of `desktop-atspi.py`, each one a short-lived python process. */
export function createProbe(appPattern = 'canna') {
    const run = (...args) => {
        const result = spawnSync('python3', ['-I', PROBE, ...args], {
            encoding: 'utf8',
            timeout: 60_000,
        })
        try {
            return JSON.parse(result.stdout)
        } catch {
            return { error: (result.stderr || result.stdout || 'no output').slice(0, 300) }
        }
    }
    return {
        accessible: () =>
            run('apps').find?.((name) => new RegExp(appPattern, 'i').test(name)) ?? null,
        texts: () => run('texts', appPattern).texts ?? [],
        dump: () => run('dump', appPattern, '6000'),
        showing: () => (run('dump', appPattern, '6000').nodes ?? []).filter((node) => node.showing),
        act: (role, name, { any = false } = {}) =>
            run('act', appPattern, role, name, ...(any ? ['any'] : [])),
    }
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

/** Clicks through first-run dialogs by accessible name until none is on screen; returns what it chose. */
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
        log(`onboarding: ${pick.name}`)
        chosen.push(pick.name)
        probe.act('^push button$', exactly(pick.name))
        await sleep(2500)
    }
    return chosen
}

/** The databases of a profile as the smoke tests read them; empty while the app has written none yet. */
export function snapshotProfile(profile) {
    try {
        return { metadata: readMetadata(profile), keys: recordKeys(profile) }
    } catch {
        return { metadata: [], keys: [] }
    }
}
