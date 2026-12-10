import assert from 'node:assert/strict'
import { rmSync, mkdtempSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import {
    appEnvironment,
    createProfile,
    exactly,
    startInterception,
    waitFor,
} from './desktop-updater-harness.mjs'

const cleanup = []
after(() => {
    for (const dir of cleanup) rmSync(dir, { recursive: true, force: true })
})

/** What the proxy answers to one CONNECT line. */
function connectVia(proxyUrl, line) {
    const { port } = new URL(proxyUrl)
    return new Promise((resolveAnswer, reject) => {
        const socket = connect(Number(port), '127.0.0.1', () => socket.write(`${line}\r\n\r\n`))
        socket.once('data', (chunk) => {
            socket.destroy()
            resolveAnswer(chunk.toString('latin1').split('\r\n')[0])
        })
        socket.once('error', reject)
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
    assert.match(await connectVia(running.proxyUrl, 'CONNECT github.com:443 HTTP/1.1'), /200/)
    assert.match(await connectVia(running.proxyUrl, 'CONNECT example.org:443 HTTP/1.1'), /403/)
    assert.match(await connectVia(running.proxyUrl, 'CONNECT github.com:80 HTTP/1.1'), /403/)
    assert.match(await connectVia(running.proxyUrl, 'GET http://github.com/ HTTP/1.1'), /403/)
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

test('reset empties what the earlier start caused', async () => {
    const running = await interception()
    await connectVia(running.proxyUrl, 'CONNECT example.org:443 HTTP/1.1')
    assert.equal(running.proxied.length, 1)
    running.reset()
    assert.deepEqual([running.proxied.length, running.requests.length], [0, 0])
})

test('the environment trusts the CA only when asked, and drops inherited proxy settings', () => {
    const profile = createProfile()
    cleanup.push(profile)
    const inherited = { ...process.env }
    Object.assign(process.env, {
        NO_PROXY: '*',
        SSL_CERT_DIR: '/etc/ssl/certs',
        HTTP_PROXY: 'http://elsewhere:1',
    })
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
        assert.equal(trusted.APPIMAGE_EXTRACT_AND_RUN, undefined)
        for (const name of ['NO_PROXY', 'SSL_CERT_DIR', 'HTTP_PROXY'])
            assert.equal(trusted[name], undefined, name)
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
        for (const name of ['NO_PROXY', 'SSL_CERT_DIR', 'HTTP_PROXY']) {
            if (inherited[name] === undefined) delete process.env[name]
            else process.env[name] = inherited[name]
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
