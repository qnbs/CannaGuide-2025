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
    extractMode,
    launchApp,
    scrubbedEnvironment,
    snapshotProfile,
    startInterception,
    trackDir,
    waitFor,
} from './desktop-updater-harness.mjs'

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
        for (const name of [
            'HTTP_PROXY',
            'http_proxy',
            'ALL_PROXY',
            'all_proxy',
            'NO_PROXY',
            'no_proxy',
            'SSL_CERT_DIR',
        ]) {
            assert.equal(trusted[name], undefined, name)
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

test('the app does not inherit the job credentials', () => {
    const scrubbed = scrubbedEnvironment({
        GH_TOKEN: 'a',
        GITHUB_TOKEN: 'b',
        GITHUB_REPOSITORY: 'c',
        ACTIONS_RUNTIME_TOKEN: 'd',
        ACTIONS_ID_TOKEN_REQUEST_URL: 'e',
        RUNNER_TEMP: 'f',
        MY_SECRET: 'g',
        DB_PASSWORD: 'h',
        PATH: '/usr/bin',
        DISPLAY: ':99',
        DBUS_SESSION_BUS_ADDRESS: 'unix:path=/x',
    })
    assert.deepEqual(Object.keys(scrubbed).sort(), ['DBUS_SESSION_BUS_ADDRESS', 'DISPLAY', 'PATH'])
    const profile = createProfile()
    cleanup.push(profile)
    process.env.GH_TOKEN = 'must-not-reach-the-app'
    try {
        const env = appEnvironment({
            profile,
            proxyUrl: 'http://127.0.0.1:9',
            ca: '/x/ca.pem',
            trustCa: true,
            extractAndRun: false,
        })
        assert.equal(env.GH_TOKEN, undefined)
    } finally {
        delete process.env.GH_TOKEN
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

test('a window that never shows is reported with how the app ended, what it printed and why the probe failed', async () => {
    const app = fakeApp(
        { code: 1, signal: null },
        'fuse: failed to open /dev/fuse\nPermission denied',
    )
    const description = describeApp(app, fakeProbe(['other'], [], 'no gi module'))
    assert.match(description, /exit \{"code":1,"signal":null\}/)
    assert.match(description, /accessible \[other\]/)
    assert.match(description, /probe error: no gi module/)
    assert.match(description, /fuse: failed to open \/dev\/fuse Permission denied/)
    await assert.rejects(
        createWindowWaiter(fakeProbe([]), 30, 5)(app),
        /never became accessible \(exit \{"code":1/,
    )
})

test('a window that is accessible and shows enough text passes the wait', async () => {
    const texts = ['a', 'b', 'c', 'd', 'e']
    await createWindowWaiter(fakeProbe(['cannaguide-desktop'], texts), 200, 5)(fakeApp(null, ''))
    const sparse = createWindowWaiter(fakeProbe(['cannaguide-desktop'], ['a']), 30, 5)
    await assert.rejects(sparse(fakeApp(null, '')), /never became accessible/)
})

test('extract mode is on when asked and whenever the runner has no /dev/fuse', () => {
    assert.equal(extractMode(true), true)
    assert.equal(extractMode(false), !existsSync('/dev/fuse'))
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

test('a cancelled run stops the app it started and removes the folders it tracked', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'cannaguide-cancel-test-'))
    cleanup.push(dir)
    const script = join(dir, 'App.AppImage')
    writeFileSync(script, '#!/bin/sh\nexec sleep 60\n')
    chmodSync(script, 0o755)
    const app = launchApp(script, { PATH: process.env.PATH })
    const tracked = trackDir(mkdtempSync(join(tmpdir(), 'cannaguide-tracked-test-')))
    const profile = createProfile()
    await waitFor(() => false, 200, 50)
    assert.equal(app.exited(), null)
    emergencyCleanup()
    assert.ok(await waitFor(() => app.exited() !== null, 5000, 50))
    assert.equal(existsSync(tracked), false)
    assert.equal(existsSync(profile), false)
})

test('a profile read that fails keeps its reason instead of looking like an empty profile', () => {
    const empty = createProfile()
    cleanup.push(empty)
    assert.deepEqual(snapshotProfile(empty), { metadata: [], keys: [], error: null })
    const broken = createProfile()
    cleanup.push(broken)
    const folder = join(broken, 'data', 'IndexedDB', 'v1', 'origin', 'hash')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'IndexedDB.sqlite3'), 'this is not a database')
    const snapshot = snapshotProfile(broken)
    assert.deepEqual([snapshot.metadata, snapshot.keys], [[], []])
    assert.match(snapshot.error, /./)
})
