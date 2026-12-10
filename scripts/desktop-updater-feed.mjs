#!/usr/bin/env node
/**
 * Synthetic updater feed for the native qualification of an already published AppImage
 * (GH #987 / #995). The published application asks the endpoint in
 * apps/desktop/src-tauri/tauri.conf.json (plugins.updater.endpoints) for latest.json; this
 * module is the answer, served over HTTPS from a throwaway CA that only the app process
 * trusts (SSL_CERT_FILE). Everything is synthetic: a signature that can never verify and an
 * "asset" that is not a program, so an update can be offered but never installed.
 *
 * Variants:
 *   omit       newer version, entries for Windows and macOS only (the `omit` updater policy)
 *   control    the same plus linux entries pointing at this server: the app must ask for the
 *              asset and reject the signature (proves the interception, installs nothing)
 *   older      the installed version, with linux entries: no update is offered
 *   not-found  404
 *   invalid-json  200 with a truncated body
 *
 * The server records every request; `evaluateRequests` judges the counts of one click.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:https'
import { join } from 'node:path'

export const FEED_PATH = '/qnbs/CannaGuide-2025/releases/latest/download/latest.json'
export const ASSET_PREFIX = '/asset/'
export const VARIANTS = ['omit', 'control', 'older', 'not-found', 'invalid-json']

const OTHER_PLATFORMS = [
    'windows-x86_64',
    'windows-x86_64-nsis',
    'windows-x86_64-msi',
    'darwin-aarch64',
    'darwin-aarch64-app',
]
const LINUX_PLATFORMS = ['linux-x86_64', 'linux-x86_64-appimage']
// Valid base64 that is not a minisign signature: verification can only fail.
const BOGUS_SIGNATURE = Buffer.from('synthetic signature, never valid').toString('base64')

const entriesFor = (platforms, origin, version) =>
    Object.fromEntries(
        platforms.map((platform) => [
            platform,
            { signature: BOGUS_SIGNATURE, url: `${origin}${ASSET_PREFIX}${platform}-${version}` },
        ]),
    )

/** The response a variant gives to the feed request: `{ status, body }`. */
export function feedResponse({ variant, version, currentVersion, origin }) {
    if (!VARIANTS.includes(variant)) throw new Error(`unknown feed variant ${variant}`)
    if (variant === 'not-found') return { status: 404, body: 'not found' }
    if (variant === 'invalid-json') return { status: 200, body: '{"version":' }
    const offered = variant === 'older' ? currentVersion : version
    const linux = variant === 'omit' ? [] : LINUX_PLATFORMS
    const platforms = entriesFor([...OTHER_PLATFORMS, ...linux], origin, offered)
    const feed = {
        version: offered,
        notes: 'synthetic',
        pub_date: '2026-01-01T00:00:00Z',
        platforms,
    }
    return { status: 200, body: JSON.stringify(feed) }
}

/** An HTTPS server for one variant; `requests` collects what the app asked for. */
export function createFeedServer({ variant, version, currentVersion, origin, key, cert }) {
    const requests = []
    const server = createServer({ key, cert }, (request, response) => {
        const path = (request.url ?? '').split('?')[0]
        requests.push({ method: request.method, path, at: Date.now() })
        if (path === FEED_PATH) {
            const { status, body } = feedResponse({ variant, version, currentVersion, origin })
            response.writeHead(status, { 'content-type': 'application/json' })
            response.end(body)
        } else if (path.startsWith(ASSET_PREFIX)) {
            response.writeHead(200, { 'content-type': 'application/octet-stream' })
            response.end('synthetic asset, not a program')
        } else {
            response.writeHead(404)
            response.end()
        }
    })
    return { server, requests }
}

/** What the app asked for: feed requests, asset downloads and anything else. */
export function summarizeRequests(requests) {
    const feed = requests.filter((entry) => entry.path === FEED_PATH).length
    const asset = requests.filter((entry) => entry.path.startsWith(ASSET_PREFIX)).length
    return { feed, asset, other: requests.length - feed - asset }
}

const check = (name, ok, detail) => ({ name, status: ok ? 'PASS' : 'FAIL', detail })

/**
 * The request counts one click on "check for updates" may cause. A feed request is bounded
 * (one retry at most); the asset is fetched only when the feed offers one (the control), and
 * once; nothing else is ever requested.
 */
export function evaluateRequests(variant, requests) {
    const { feed, asset, other } = summarizeRequests(requests)
    const wantsAsset = variant === 'control'
    return [
        check(`feed ${variant}: the app asked for the feed`, feed >= 1, `${feed} request(s)`),
        check(`feed ${variant}: no polling loop`, feed <= 2, `${feed} request(s)`),
        check(
            `feed ${variant}: asset requests`,
            wantsAsset ? asset >= 1 && asset <= 1 : asset === 0,
            `${asset} request(s), expected ${wantsAsset ? 'exactly 1' : 'none'}`,
        ),
        check(`feed ${variant}: no other request`, other === 0, `${other} request(s)`),
    ]
}

/** A throwaway CA and a leaf certificate for `host`, written to `dir` with the openssl CLI. */
export function generateTlsMaterial(dir, host) {
    mkdirSync(dir, { recursive: true })
    const at = (name) => join(dir, name)
    const run = (args) => execFileSync('openssl', args, { stdio: 'pipe' })
    run([
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-keyout',
        at('ca.key'),
        '-out',
        at('ca.pem'),
        '-subj',
        '/CN=synthetic-updater-ca',
        '-addext',
        'basicConstraints=critical,CA:TRUE',
        '-addext',
        'keyUsage=critical,keyCertSign',
    ])
    run([
        'req',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        at('leaf.key'),
        '-out',
        at('leaf.csr'),
        '-subj',
        `/CN=${host}`,
    ])
    writeFileSync(
        at('leaf.ext'),
        `subjectAltName=DNS:${host}\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n`,
    )
    run([
        'x509',
        '-req',
        '-in',
        at('leaf.csr'),
        '-CA',
        at('ca.pem'),
        '-CAkey',
        at('ca.key'),
        '-CAcreateserial',
        '-out',
        at('leaf.pem'),
        '-days',
        '1',
        '-extfile',
        at('leaf.ext'),
    ])
    return { ca: at('ca.pem'), key: at('leaf.key'), cert: at('leaf.pem') }
}
