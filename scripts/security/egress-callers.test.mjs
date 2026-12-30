/**
 * Local-Only Mode holds only when every request passes `services/net/egress.ts`
 * (GH #683, #1081). This gate parses the web app and lists the files that open a
 * connection themselves. Send a new request through `egressFetch` instead of
 * adding a file to REVIEWED.
 *
 * It prevents accidents in code written in good faith. It does not follow an alias
 * (`const send = fetch`) or a name built at run time; `installNetworkGuard` and the
 * browser test `local-only-network.e2e.ts` cover what really happens.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '../../apps/web')

const REVIEWED = {
    'services/net/egress.ts': ['fetch'],
    // Checks each request itself, and ends those under way when the mode is switched on.
    'services/net/networkGuard.ts': ['fetch'],
    // Both call assertEgressAllowed or isEgressAllowed before they connect.
    'services/mqttClientService.ts': ['mqtt.connect'],
    'services/mqttSensorService.ts': ['mqtt.connect'],
}

const SKIPPED_FOLDERS = new Set(['node_modules', 'dist', 'coverage', 'tests', 'public', 'e2e'])
const isSource = (file) =>
    /\.tsx?$/u.test(file) && !/\.(test|spec|stories|config)\.|\.d\.ts$/u.test(file)

const GLOBAL_OBJECT = '((window|globalThis|self)\\.)?'
const CONNECTING_CALLS = [
    [new RegExp(`^${GLOBAL_OBJECT}fetch$`, 'u'), 'fetch'],
    [/\.sendBeacon$/u, 'sendBeacon'],
    [/^mqtt\.connect(Async)?$/u, 'mqtt.connect'],
]
const CONNECTING_CLASS = new RegExp(
    `^${GLOBAL_OBJECT}(WebSocket|EventSource|XMLHttpRequest|WebTransport|RTCPeerConnection)$`,
    'u',
)
/** Cheap filter, so that only files that may contain a call are parsed. */
const CANDIDATE =
    /\bfetch\b|\bmqtt\b|sendBeacon|WebSocket|EventSource|XMLHttpRequest|WebTransport|RTCPeerConnection/u

/** The callee as `a.b`, whether it was written `a.b`, `(a.b)`, `a?.b` or `a['b']`. */
const nameOf = (callee) =>
    callee
        .getText()
        .replace(/\?\./gu, '.')
        .replace(/\.?\[\s*['"`](\w+)['"`]\s*\]/gu, '.$1')
        .replace(/[()\s!]/gu, '')

const callName = (node) => {
    if (!ts.isCallExpression(node)) return undefined
    const name = nameOf(node.expression)
    return CONNECTING_CALLS.find(([pattern]) => pattern.test(name))?.[1]
}

const className = (node) =>
    ts.isNewExpression(node) ? CONNECTING_CLASS.exec(nameOf(node.expression))?.[3] : undefined

const findConnections = (source, fileName = 'sample.tsx') => {
    const found = []
    const visit = (node) => {
        found.push(callName(node), className(node))
        ts.forEachChild(node, visit)
    }
    visit(ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true))
    return found.filter(Boolean)
}

const sourceFiles = () =>
    readdirSync(WEB, { withFileTypes: true }).flatMap((entry) => {
        if (entry.isFile()) return isSource(entry.name) ? [entry.name] : []
        if (!entry.isDirectory() || SKIPPED_FOLDERS.has(entry.name)) return []
        return readdirSync(join(WEB, entry.name), { recursive: true, encoding: 'utf8' })
            .filter(isSource)
            .map((file) => `${entry.name}/${file.split(sep).join('/')}`)
    })

const FORMS = [
    ['fetch("https://example.org")', ['fetch']],
    ['await globalThis.fetch(url)', ['fetch']],
    ["window['fetch'](url)", ['fetch']],
    ['window?.fetch?.(url)', ['fetch']],
    ['new WebSocket(url)', ['WebSocket']],
    ['new (window.WebSocket)(url)', ['WebSocket']],
    ["new globalThis['WebSocket'](url)", ['WebSocket']],
    ['new window.EventSource(url)', ['EventSource']],
    ['navigator.sendBeacon(url)', ['sendBeacon']],
    ['mqtt.connect(url)', ['mqtt.connect']],
    ['egressFetch(url); cache.fetch(key); // fetch(url)', []],
]

for (const [source, expected] of FORMS) {
    test(`egress gate recognises: ${source}`, () => {
        assert.deepEqual(findConnections(source), expected)
    })
}

test('no file outside the reviewed list opens a connection itself', () => {
    const files = sourceFiles()
    assert.ok(files.length > 500, `only ${files.length} files were scanned`)
    const actual = {}
    for (const file of files) {
        const source = readFileSync(join(WEB, file), 'utf8')
        const connections = CANDIDATE.test(source) ? findConnections(source, file) : []
        if (connections.length > 0) actual[file] = connections
    }
    assert.deepEqual(actual, REVIEWED)
})
