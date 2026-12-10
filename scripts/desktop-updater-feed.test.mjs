import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { connect } from 'node:tls'

import {
    ASSET_PREFIX,
    FEED_PATH,
    VARIANTS,
    createFeedServer,
    feedResponse,
    generateTlsMaterial,
    summarizeRequests,
} from './desktop-updater-feed.mjs'

const base = { version: '1.12.3', currentVersion: '1.12.2', origin: 'https://example.invalid' }
const platformsOf = (variant) =>
    Object.keys(JSON.parse(feedResponse({ ...base, variant }).body).platforms)

test('omit keeps non-AppImage platform entries and the DEB alias; control adds both AppImage aliases', () => {
    const omit = JSON.parse(feedResponse({ ...base, variant: 'omit' }).body)
    assert.equal(omit.version, '1.12.3')
    assert.deepEqual(
        platformsOf('omit').filter((key) => key.startsWith('linux')),
        ['linux-x86_64-deb'],
    )
    assert.ok(platformsOf('omit').some((key) => key.startsWith('windows')))
    assert.deepEqual(
        platformsOf('omit').filter((key) => key.startsWith('darwin')),
        ['darwin-x86_64', 'darwin-x86_64-app', 'darwin-aarch64', 'darwin-aarch64-app'],
    )
    assert.deepEqual(
        platformsOf('control').filter((key) => key.startsWith('linux')),
        ['linux-x86_64', 'linux-x86_64-appimage', 'linux-x86_64-deb'],
    )
})

test('older serves the installed version; the failure variants are not a feed', () => {
    assert.equal(JSON.parse(feedResponse({ ...base, variant: 'older' }).body).version, '1.12.2')
    assert.equal(feedResponse({ ...base, variant: 'not-found' }).status, 404)
    const invalid = feedResponse({ ...base, variant: 'invalid-json' })
    assert.equal(invalid.status, 200)
    assert.throws(() => JSON.parse(invalid.body))
    assert.throws(() => feedResponse({ ...base, variant: 'nope' }), /unknown feed variant/)
    assert.equal(VARIANTS.length, 5)
})

test('every signature is bogus and every url points at this server', () => {
    const feed = JSON.parse(feedResponse({ ...base, variant: 'control' }).body)
    for (const entry of Object.values(feed.platforms)) {
        assert.ok(entry.url.startsWith(`${base.origin}${ASSET_PREFIX}`))
        assert.doesNotMatch(Buffer.from(entry.signature, 'base64').toString(), /^untrusted comment/)
    }
})

test('request accounting counts feed, asset and other requests separately', () => {
    const at = 0
    const requests = [
        { method: 'GET', path: FEED_PATH, at },
        { method: 'GET', path: `${ASSET_PREFIX}x`, at },
        { method: 'POST', path: FEED_PATH, at },
        { method: 'GET', path: `${FEED_PATH}?unexpected=1`, at },
        { method: 'GET', path: '/favicon.ico', at },
    ]
    assert.deepEqual(summarizeRequests(requests), { feed: 1, asset: 1, other: 3 })
})

const work = []
after(() => {
    for (const dir of work) rmSync(dir, { recursive: true, force: true })
})
const hasOpenssl = spawnSync('openssl', ['version']).status === 0

/** The generated CA authenticates a fixed loopback TLS socket. The HTTP request is synthetic. */
const get = (port, ca, host, path) =>
    new Promise((resolve, reject) => {
        const socket = connect({ host: '127.0.0.1', port, servername: host, ca })
        const chunks = []
        socket.setTimeout(5000, () => socket.destroy(new Error('TLS test timed out')))
        socket.once('secureConnect', () =>
            socket.write(`GET ${path} HTTP/1.0\r\nHost: github.com\r\n\r\n`),
        )
        socket.on('data', (chunk) => chunks.push(chunk))
        socket.once('error', reject)
        socket.once('end', () => {
            const response = Buffer.concat(chunks).toString()
            const end = response.indexOf('\r\n\r\n')
            resolve({ status: Number(response.split(' ')[1]), body: response.slice(end + 4) })
        })
    })

test(
    'served over HTTPS with the throwaway CA, and refused without it',
    { skip: !hasOpenssl },
    async () => {
        const host = 'github.com'
        const dir = mkdtempSync(join(tmpdir(), 'cannaguide-feed-test-'))
        work.push(dir)
        const tls = generateTlsMaterial(dir, host)
        const origin = `https://${host}`
        const { server, requests, tlsErrors } = createFeedServer({
            variant: 'control',
            version: '1.12.3',
            currentVersion: '1.12.2',
            origin,
            key: readFileSync(tls.key),
            cert: readFileSync(tls.cert),
        })
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        const { port } = server.address()
        try {
            const ca = readFileSync(tls.ca)
            const feed = await get(port, ca, host, FEED_PATH)
            assert.equal(feed.status, 200)
            assert.equal(JSON.parse(feed.body).version, '1.12.3')
            assert.equal(
                (await get(port, ca, host, `${ASSET_PREFIX}linux-x86_64-appimage-1.12.3`)).status,
                200,
            )
            assert.equal((await get(port, ca, host, '/other')).status, 404)
            assert.deepEqual(summarizeRequests(requests), { feed: 1, asset: 1, other: 1 })
            // Without the CA the certificate is not trusted: the interception works only for
            // a process that was given the CA.
            await assert.rejects(
                () => get(port, undefined, host, FEED_PATH),
                /certificate|self.signed|unable to verify/i,
            )
            // A name the leaf does not cover is refused even with the CA.
            await assert.rejects(
                () => get(port, ca, 'example.org', FEED_PATH),
                /altnames|hostname|does not match/i,
            )
            assert.equal(requests.length, 3)
            assert.ok(tlsErrors.length >= 1)
        } finally {
            await new Promise((resolve) => server.close(resolve))
        }
    },
)
