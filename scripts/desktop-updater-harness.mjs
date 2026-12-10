/**
 * The process plumbing of the native updater qualification (GH #987 / #995): a feed server
 * behind a CONNECT proxy that lets only the updater endpoint through, the published AppImage
 * in an isolated synthetic profile, and AT-SPI to drive its window. Nothing here judges a
 * result; `desktop-updater-qualify-lib.mjs` does.
 *
 * The app trusts the throwaway CA only through SSL_CERT_FILE and reaches the feed only
 * through HTTPS_PROXY, both set on the one child process: no hosts file, no system store,
 * no root. The proxy is cooperative: it sees the traffic of a client that honours
 * HTTPS_PROXY (the updater does, which the run checks), and a direct connection of the app
 * to another host is neither blocked nor recorded here.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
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

const liveGroups = new Set()
const liveDirs = new Set()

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
        // the group is already gone
    }
}

/** On SIGINT or SIGTERM: no AppImage keeps running and no profile or work folder is left behind. */
export function emergencyCleanup() {
    for (const pid of liveGroups) killGroup(pid, 'SIGKILL')
    liveGroups.clear()
    for (const dir of [...liveDirs]) releaseDir(dir)
}

/** A new empty profile folder with the XDG layout the app writes into. */
export function createProfile() {
    const root = trackDir(mkdtempSync(join(tmpdir(), SMOKE_PROFILE_PREFIX)))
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

const INHERITED_NETWORK_SETTINGS = [
    'NO_PROXY',
    'no_proxy',
    'ALL_PROXY',
    'all_proxy',
    'HTTP_PROXY',
    'http_proxy',
    'SSL_CERT_FILE',
    'SSL_CERT_DIR',
    'APPIMAGE_EXTRACT_AND_RUN',
]
// The job's or the developer's credentials: the app under test never needs them.
const SECRET_NAME =
    /^(?:GH_|GITHUB_|ACTIONS_|RUNNER_|INPUT_)|TOKEN|SECRET|PASSWORD|CREDENTIAL|API_?KEY/i

/** The environment without credentials, so the app under test cannot inherit the job's token. */
export const scrubbedEnvironment = (env) =>
    Object.fromEntries(Object.entries(env).filter(([name]) => !SECRET_NAME.test(name)))

/** The environment of the app: an isolated profile, the proxy and, if trusted, the CA. */
export function appEnvironment({ profile, proxyUrl, ca, trustCa, extractAndRun }) {
    const env = {
        ...scrubbedEnvironment(process.env),
        HOME: join(profile, 'home'),
        XDG_DATA_HOME: join(profile, 'data'),
        XDG_CONFIG_HOME: join(profile, 'config'),
        XDG_CACHE_HOME: join(profile, 'cache'),
        XDG_STATE_HOME: join(profile, 'state'),
        HTTPS_PROXY: proxyUrl,
        https_proxy: proxyUrl,
    }
    for (const name of INHERITED_NETWORK_SETTINGS) delete env[name]
    if (trustCa) env.SSL_CERT_FILE = ca
    if (extractAndRun) env.APPIMAGE_EXTRACT_AND_RUN = '1'
    return env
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
    if (child.pid) liveGroups.add(child.pid)
    child.stdout.on('data', (chunk) => output.push(chunk))
    child.stderr.on('data', (chunk) => output.push(chunk))
    // A file that cannot be started ends the run the same way as one that exits.
    child.on('error', (error) => {
        exit = { code: null, signal: null, error: error.message }
    })
    child.on('exit', (code, signal) => {
        exit = { code, signal }
        liveGroups.delete(child.pid)
    })
    return {
        output: () => Buffer.concat(output),
        exited: () => exit,
        async stop(graceMs = 15_000) {
            if (exit) return { stoppedOnRequest: false, exit }
            killGroup(child.pid, 'SIGTERM')
            const stopped = await waitFor(() => exit !== null, graceMs, 500)
            if (!stopped) killGroup(child.pid, 'SIGKILL')
            liveGroups.delete(child.pid)
            await sleep(500)
            return { stoppedOnRequest: Boolean(stopped), exit }
        },
    }
}

/** The AT-SPI commands of `desktop-atspi.py`, each one a short-lived python process. */
export function createProbe(appPattern = 'canna') {
    let lastError = null
    const run = (...args) => {
        const result = spawnSync('python3', ['-I', PROBE, ...args], {
            encoding: 'utf8',
            timeout: 60_000,
        })
        try {
            return JSON.parse(result.stdout)
        } catch {
            lastError = (result.stderr || result.stdout || 'no output').slice(0, 300)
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
    return `exit ${exit ? JSON.stringify(exit) : 'none'}; accessible [${probe.apps().join(', ')}]; probe error: ${failure}; output: ${tail}`
}

/** Waits for the app's window: accessible through AT-SPI and showing some text. */
export function createWindowWaiter(probe, timeoutMs, stepMs = 2000) {
    return async (app) => {
        const up = () => app.exited() === null && probe.accessible()
        const name = await waitFor(up, timeoutMs, stepMs)
        const shown = name
            ? await waitFor(() => probe.texts().length >= 5, timeoutMs, stepMs)
            : false
        if (!shown)
            throw new Error(`the app window never became accessible (${describeApp(app, probe)})`)
    }
}

/** FUSE where the runner offers it, the AppImage's own extract-and-run where it does not. */
export const extractMode = (requested) => requested || !existsSync('/dev/fuse')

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

/** The databases of a profile as the smoke tests read them; a failed read keeps its reason. */
export function snapshotProfile(profile) {
    try {
        return { metadata: readMetadata(profile), keys: recordKeys(profile), error: null }
    } catch (error) {
        return { metadata: [], keys: [], error: error.message }
    }
}
