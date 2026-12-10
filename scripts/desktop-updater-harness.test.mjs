import assert from 'node:assert/strict'
import {
    chmodSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { connect as tlsConnect } from 'node:tls'

import { FEED_PATH } from './desktop-updater-feed.mjs'
import {
    appEnvironment,
    createProfile,
    createWindowWaiter,
    describeApp,
    emergencyCleanup,
    exactly,
    launchApp,
    onboard,
    snapshotProfile,
    startInterception,
    trackDir,
    waitFor,
} from './desktop-updater-harness.mjs'

import {
    requireBaselineOnboarding,
    startupCardTexts,
    waitForBaselineState,
} from './desktop-updater-phases.mjs'
import { STATE_DATABASE } from './desktop-updater-qualify-lib.mjs'

const cleanup = []
after(() => {
    for (const dir of cleanup) rmSync(dir, { recursive: true, force: true })
})

const PROXY_TIMEOUT_MS = 5000

/** Sends one request line to the proxy; resolves with its first answer line and the open socket. */
function askProxy(proxyUrl, line) {
    const { port } = new URL(proxyUrl)
    return new Promise((resolveAnswer, reject) => {
        const socket = connect(Number(port), '127.0.0.1', () => socket.write(`${line}\r\n\r\n`))
        socket.setTimeout(PROXY_TIMEOUT_MS, () =>
            socket.destroy(new Error('the proxy did not answer')),
        )
        socket.once('close', () => reject(new Error('the proxy closed without an answer')))
        socket.once('error', reject)
        socket.once('data', (chunk) => {
            socket.removeAllListeners('close')
            resolveAnswer({ status: chunk.toString('latin1').split('\r\n')[0], socket })
        })
    })
}

async function statusVia(proxyUrl, line) {
    const { status, socket } = await askProxy(proxyUrl, line)
    socket.destroy()
    return status
}

/** A GET to the feed through an open CONNECT tunnel: TLS to the throwaway CA, then HTTP. */
function getThroughTunnel(socket, ca, path) {
    return new Promise((resolveBody, reject) => {
        const tls = tlsConnect({ socket, servername: 'github.com', ca })
        const chunks = []
        tls.setTimeout(PROXY_TIMEOUT_MS, () => tls.destroy(new Error('the tunnel did not answer')))
        tls.once('secureConnect', () =>
            tls.write(`GET ${path} HTTP/1.1\r\nHost: github.com\r\nConnection: close\r\n\r\n`),
        )
        tls.on('data', (chunk) => chunks.push(chunk))
        tls.once('error', reject)
        tls.once('end', () => resolveBody(Buffer.concat(chunks).toString()))
    })
}

async function interception() {
    const workDir = mkdtempSync(join(tmpdir(), 'cannaguide-harness-test-'))
    cleanup.push(workDir)
    const running = await startInterception({
        feedVariant: 'omit',
        version: '1.12.3',
        currentVersion: '1.12.2',
        workDir,
    })
    after(() => running.close())
    return running
}

test('the proxy tunnels the updater endpoint and refuses every other target', async () => {
    const running = await interception()
    assert.match(await statusVia(running.proxyUrl, 'CONNECT github.com:443 HTTP/1.1'), /200/)
    assert.match(await statusVia(running.proxyUrl, 'CONNECT example.org:443 HTTP/1.1'), /403/)
    assert.match(await statusVia(running.proxyUrl, 'CONNECT github.com:80 HTTP/1.1'), /403/)
    assert.match(await statusVia(running.proxyUrl, 'GET http://github.com/ HTTP/1.1'), /403/)
    assert.deepEqual(
        running.proxied.map((entry) => [entry.target, entry.allowed]),
        [
            ['github.com:443', true],
            ['example.org:443', false],
            ['github.com:80', false],
            ['not a CONNECT request', false],
        ],
    )
})

test('what goes through the tunnel reaches the feed server, which answers with the feed', async () => {
    const running = await interception()
    const { status, socket } = await askProxy(running.proxyUrl, 'CONNECT github.com:443 HTTP/1.1')
    assert.match(status, /200/)
    const answer = await getThroughTunnel(socket, readFileSync(running.ca), FEED_PATH)
    assert.match(answer, /^HTTP\/1\.1 200/)
    assert.match(answer, /"version":"1\.12\.3"/)
    assert.deepEqual(
        running.requests.map((entry) => entry.path),
        [FEED_PATH],
    )
})

test('reset empties what the earlier start caused', async () => {
    const running = await interception()
    await statusVia(running.proxyUrl, 'CONNECT example.org:443 HTTP/1.1')
    assert.equal(running.proxied.length, 1)
    running.reset()
    assert.deepEqual([running.proxied.length, running.requests.length], [0, 0])
})

const INHERITED = {
    HTTPS_PROXY: 'http://elsewhere:1',
    https_proxy: 'http://elsewhere:2',
    HTTP_PROXY: 'http://elsewhere:3',
    http_proxy: 'http://elsewhere:4',
    ALL_PROXY: 'http://elsewhere:5',
    all_proxy: 'http://elsewhere:6',
    NO_PROXY: '*',
    no_proxy: '*',
    SSL_CERT_DIR: '/etc/ssl/certs',
    SSL_CERT_FILE: '/etc/ssl/other.pem',
    APPIMAGE_EXTRACT_AND_RUN: '1',
    GH_TOKEN: 'synthetic',
    GITHUB_TOKEN: 'synthetic',
    ACTIONS_ID_TOKEN_REQUEST_URL: 'synthetic',
    ACTIONS_RUNTIME_TOKEN: 'synthetic',
    RUNNER_TEMP: '/unrelated',
    SSH_AUTH_SOCK: '/unrelated',
    LD_PRELOAD: '/unrelated',
    CREDENTIAL: 'synthetic',
}

test('the environment sets its own proxy and trust, whatever the runner had set', () => {
    const profile = createProfile()
    cleanup.push(profile)
    const saved = Object.fromEntries(
        Object.keys(INHERITED).map((name) => [name, process.env[name]]),
    )
    Object.assign(process.env, INHERITED)
    try {
        const trusted = appEnvironment({
            profile,
            proxyUrl: 'http://127.0.0.1:9',
            ca: '/x/ca.pem',
            trustCa: true,
            extractAndRun: false,
        })
        assert.equal(trusted.SSL_CERT_FILE, '/x/ca.pem')
        assert.equal(trusted.HTTPS_PROXY, 'http://127.0.0.1:9')
        assert.equal(trusted.https_proxy, 'http://127.0.0.1:9')
        assert.equal(trusted.APPIMAGE_EXTRACT_AND_RUN, undefined)
        for (const [name, value] of Object.entries(INHERITED)) {
            assert.notEqual(trusted[name], value, name)
        }
        const untrusted = appEnvironment({
            profile,
            proxyUrl: 'http://127.0.0.1:9',
            ca: '/x/ca.pem',
            trustCa: false,
            extractAndRun: true,
        })
        assert.equal(untrusted.SSL_CERT_FILE, undefined)
        assert.equal(untrusted.APPIMAGE_EXTRACT_AND_RUN, '1')
        assert.ok(untrusted.HOME.startsWith(profile) && untrusted.XDG_DATA_HOME.startsWith(profile))
    } finally {
        for (const [name, value] of Object.entries(saved)) {
            if (value === undefined) delete process.env[name]
            else process.env[name] = value
        }
    }
})

test('waitFor returns a value that turns up in time and the last value when it does not', async () => {
    let calls = 0
    assert.equal(await waitFor(() => (++calls >= 3 ? 'yes' : false), 2000, 10), 'yes')
    assert.equal(await waitFor(() => false, 60, 10), false)
})

test('exactly anchors a name and escapes what a pattern would read as syntax', () => {
    assert.equal(exactly('Perfect (1+1)?'), '^Perfect \\(1\\+1\\)\\?$')
    assert.ok(new RegExp(exactly('a.b')).test('a.b'))
    assert.ok(!new RegExp(exactly('a.b')).test('axb'))
})

const fakeApp = (exit, output) => ({ exited: () => exit, output: () => Buffer.from(output) })
const fakeProbe = (apps, texts = [], error = null) => ({
    apps: () => apps,
    lastError: () => error,
    accessible: () => apps[0] ?? null,
    texts: () => texts,
})

test('a process exit ends window polling immediately and preserves the loader error', async () => {
    const app = fakeApp(
        { code: 1, signal: null },
        'fuse: failed to open /dev/fuse\nPermission denied',
    )
    const description = describeApp(app, fakeProbe(['other'], [], 'no gi module'))
    assert.match(description, /exit \{"code":1,"signal":null\}/)
    assert.match(description, /probe error: no gi module/)
    assert.match(description, /fuse: failed to open \/dev\/fuse Permission denied/)
    const probe = fakeProbe([])
    let queries = 0
    probe.accessible = () => ++queries === 1 && 'canna'
    const exiting = { ...app, exited: () => (queries ? app.exited() : null) }
    await assert.rejects(createWindowWaiter(probe, 3000, 5)(exiting), /app exited early.*"code":1/)
    assert.equal(queries, 1)
})

test('a window that is accessible and shows enough text passes the wait', async () => {
    const texts = ['a', 'b', 'c', 'd', 'e']
    await createWindowWaiter(fakeProbe(['cannaguide-desktop'], texts), 200, 5)(fakeApp(null, ''))
    const sparse = createWindowWaiter(fakeProbe(['cannaguide-desktop'], ['a']), 30, 5)
    await assert.rejects(sparse(fakeApp(null, '')), /never became accessible/)
})

test('a file that cannot be started is a controlled end of the app, not a crash of the harness', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-launch-test-'))
    cleanup.push(dir)
    const notProgram = join(dir, 'App.AppImage')
    writeFileSync(notProgram, 'not a program')
    for (const file of [join(dir, 'missing.AppImage'), notProgram]) {
        const app = launchApp(file, {})
        assert.ok(await waitFor(() => app.exited() !== null, 3000, 20), file)
        assert.match(String(app.exited().error), /ENOENT|EACCES/)
        assert.equal((await app.stop()).stoppedOnRequest, false)
    }
})

test('onboarding records only actions that the accessibility probe performed', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const nodes = [{ role: 'dialog' }, { role: 'push button', name: 'English' }]
    for (const acted of [false, true]) {
        const probe = { showing: () => nodes, act: () => ({ found: 1, acted }) }
        const result = onboard(probe, () => {}, 1)
        t.mock.timers.tick(2500)
        assert.deepEqual(await result, acted ? ['English'] : [])
    }
})

test('the baseline requires both the age and language actions', () => {
    const ageConsent = 'I am 18+ years old'
    assert.doesNotThrow(() => requireBaselineOnboarding([ageConsent, 'English']))
    for (const actions of [[ageConsent], ['English']]) {
        assert.throws(
            () => requireBaselineOnboarding(actions),
            /age consent and the English preference/,
        )
    }
})

const baselineContext = { profile: 'synthetic', startWaitMs: 0, log: () => {} }

test('the baseline retries transient reads until the required state database has records', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const observations = [
        Object.assign(new Error('database disappeared'), { code: 'ENOENT' }),
        Object.assign(new Error('database is busy'), { errcode: 5 | (2 << 8) }),
        Object.assign(new Error('database is locked'), { errcode: 6 }),
        [
            { name: STATE_DATABASE, keys: [] },
            { name: 'other-db', keys: [1] },
        ],
        [{ name: STATE_DATABASE, keys: [1] }],
    ]
    const ctx = { ...baselineContext, startWaitMs: 30_000 }
    const saved = waitForBaselineState(ctx, fakeApp(null, ''), () => {
        assert.ok(observations.length, 'unexpected extra read')
        const observation = observations.shift()
        if (observation instanceof Error) throw observation
        return observation
    })
    for (let attempt = 0; attempt < 4; attempt += 1) {
        await new Promise(setImmediate)
        t.mock.timers.tick(1500)
    }
    await saved
    assert.equal(observations.length, 0)
})

test('the baseline fails closed on empty, persistently unreadable or corrupt state', async () => {
    const app = fakeApp(null, '')
    await assert.rejects(
        waitForBaselineState(baselineContext, app, () => [{ name: STATE_DATABASE, keys: [] }]),
        /state database never contained a record/,
    )
    const busy = Object.assign(new Error('locked until timeout'), { errcode: 6 })
    const corrupt = Object.assign(new Error('malformed database'), { errcode: 11 })
    await assert.rejects(
        waitForBaselineState(baselineContext, app, () => {
            throw busy
        }),
        /did not write readable saved state: locked until timeout/,
    )
    await assert.rejects(
        waitForBaselineState(baselineContext, app, () => {
            throw corrupt
        }),
        (error) => error === corrupt,
    )
})

test('startup evidence retains hidden button names and text fallback and rejects unreadable trees', () => {
    assert.deepEqual(
        startupCardTexts({
            nodes: [
                { name: 'Retry', text: 'button', showing: false },
                { name: '', text: 'No update available', showing: true },
                { name: '', text: '', showing: true },
            ],
        }),
        ['Retry', 'No update available'],
    )
    assert.throws(
        () => startupCardTexts({ error: 'probe timed out' }),
        /startup card: probe timed out/,
    )
    assert.throws(() => startupCardTexts({ nodes: null }), /missing accessibility tree/)
})

test('a cancelled run stops the app it started and removes the folders it tracked', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-cancel-test-'))
    cleanup.push(dir)
    const script = join(dir, 'App.AppImage')
    writeFileSync(script, '#!/bin/sh\nsleep 60 &\nprintf "%s\\n" "$!"\nwait\n')
    chmodSync(script, 0o755)
    const app = launchApp(script, { PATH: process.env.PATH })
    const tracked = trackDir(mkdtempSync(join(tmpdir(), 'cannaguide-tracked-test-')))
    const profile = createProfile()
    const grandchild = await waitFor(() => Number(app.output().toString().trim()), 2000, 20)
    assert.ok(grandchild > 1)
    assert.equal(app.exited(), null)
    await emergencyCleanup()
    assert.deepEqual(app.exited(), { code: null, signal: 'SIGKILL' })
    assert.ok(
        await waitFor(
            () => {
                const stat = `/proc/${grandchild}/stat`
                try {
                    return /\) Z /.test(readFileSync(stat, 'utf8'))
                } catch (error) {
                    if (error.code === 'ENOENT') return true
                    throw error
                }
            },
            2000,
            50,
        ),
    )
    assert.equal(existsSync(tracked), false)
    assert.equal(existsSync(profile), false)
})

test('only an exit after a successful stop request counts as stopped on request', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-stop-test-'))
    cleanup.push(dir)
    const script = join(dir, 'App.AppImage')
    for (const code of [0, 7]) {
        writeFileSync(script, `#!/bin/sh\nexit ${code}\n`, { mode: 0o755 })
        const app = launchApp(script, {})
        assert.deepEqual(await waitFor(app.exited, 2000, 20), { code, signal: null })
        assert.equal((await app.stop()).stoppedOnRequest, false)
    }

    for (const [command, signal] of [
        ['printf ready; exec sleep 60', 'SIGTERM'],
        ["trap '' TERM; printf ready; exec sleep 60", 'SIGKILL'],
    ]) {
        writeFileSync(script, `#!/bin/sh\n${command}\n`)
        const app = launchApp(script, { PATH: '/usr/bin:/bin' })
        assert.ok(await waitFor(() => app.output().includes('ready'), 2000, 20))
        assert.deepEqual(await app.stop(300), {
            stoppedOnRequest: signal === 'SIGTERM',
            exit: { code: null, signal },
        })
    }
})

test('a profile read that fails keeps its reason instead of looking like an empty profile', () => {
    const empty = createProfile()
    cleanup.push(empty)
    assert.deepEqual(snapshotProfile(empty), {
        metadata: [],
        info: [],
        records: [],
        keys: [],
        error: null,
    })
    const broken = createProfile()
    cleanup.push(broken)
    const folder = join(broken, 'data', 'IndexedDB', 'v1', 'origin', 'hash')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'IndexedDB.sqlite3'), 'this is not a database')
    const snapshot = snapshotProfile(broken)
    assert.deepEqual([snapshot.metadata, snapshot.keys], [[], []])
    assert.match(snapshot.error, /./)
})

/** Writes the pieces with a pause between them, as a slow or splitting TCP sender would. */
function askProxyInPieces(proxyUrl, pieces) {
    const { port } = new URL(proxyUrl)
    return new Promise((resolveAnswer, reject) => {
        const socket = connect(Number(port), '127.0.0.1', async () => {
            for (const piece of pieces) {
                socket.write(piece)
                await new Promise((pause) => setTimeout(pause, 40))
            }
        })
        socket.setTimeout(PROXY_TIMEOUT_MS, () =>
            socket.destroy(new Error('the proxy did not answer')),
        )
        socket.once('error', reject)
        socket.once('data', (chunk) => {
            socket.destroy()
            resolveAnswer(chunk.toString('latin1').split('\r\n')[0])
        })
    })
}

test('a CONNECT head that arrives in pieces is read whole', async () => {
    const running = await interception()
    const answer = await askProxyInPieces(running.proxyUrl, [
        'CONNECT git',
        'hub.com:4',
        '43 HTTP/1.1\r\nHost: github.com',
        '\r\n\r\n',
    ])
    assert.match(answer, /200/)
    assert.deepEqual(
        running.proxied.map((entry) => [entry.target, entry.allowed]),
        [['github.com:443', true]],
    )
})

test('a head that never ends is refused once it is too long, and recorded as no CONNECT', async () => {
    const running = await interception()
    const answer = await askProxyInPieces(running.proxyUrl, [
        'CONNECT github.com:443 HTTP/1.1\r\n',
        'X'.repeat(9000),
    ])
    assert.match(answer, /403/)
    assert.deepEqual(
        running.proxied.map((entry) => [entry.target, entry.allowed]),
        [['not a CONNECT request', false]],
    )
})

test('the header limit also applies when the terminator is present', async () => {
    const running = await interception()
    const answer = await statusVia(
        running.proxyUrl,
        `CONNECT github.com:443 HTTP/1.1\r\nX: ${'x'.repeat(9000)}`,
    )
    assert.match(answer, /403/)
    assert.equal(running.proxied[0].allowed, false)
})
