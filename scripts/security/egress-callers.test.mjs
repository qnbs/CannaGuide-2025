/**
 * Local-Only Mode holds only when every request passes `services/net/egress.ts`
 * (GH #683, #1081). This gate parses the web app and its packages and lists the files that open a
 * connection themselves. Send a new request through `egressFetch` instead of
 * adding a file to REVIEWED.
 *
 * It prevents accidents in code written in good faith. It does not follow an alias
 * (`const send = fetch`) or a name built at run time; `installNetworkGuard` and the
 * browser test `local-only-network.e2e.ts` cover what really happens.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import ts from 'typescript'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const WORKSPACES = ['apps/web', 'packages/ai-core', 'packages/ui']

const REVIEWED = {
    'apps/web/services/net/egress.ts': ['fetch'],
    // Checks each request itself, and ends those under way when the mode is switched on.
    'apps/web/services/net/networkGuard.ts': ['fetch'],
    // MQTT cannot go through egressFetch. All three ask services/mqttBrokerRules.ts, which calls
    // isEgressAllowed, before they connect, and end the connection when the mode is switched on.
    'apps/web/services/mqttClientService.ts': ['mqtt.connect'],
    'apps/web/services/mqttConnectionTest.ts': ['mqtt.connect'],
    'apps/web/services/mqttSensorService.ts': ['mqtt.connect'],
}

const SKIPPED = /(^|\/)(node_modules|dist|coverage|tests|e2e|public)\//u
const isSource = (file) =>
    /\.tsx?$/u.test(file) && !/\.(test|spec|stories|config|d)\.tsx?$/u.test(file)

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

const WRAPPERS = [
    ts.isParenthesizedExpression,
    ts.isAsExpression,
    ts.isTypeAssertionExpression,
    ts.isSatisfiesExpression,
    ts.isNonNullExpression,
]
const unwrap = (node) => (WRAPPERS.some((is) => is(node)) ? unwrap(node.expression) : node)

/** The part after the dot or inside the brackets, if it is written out. */
const memberOf = (node) => {
    if (ts.isPropertyAccessExpression(node)) return node.name.text
    if (!ts.isElementAccessExpression(node)) return undefined
    const key = unwrap(node.argumentExpression)
    return ts.isStringLiteralLike(key) ? key.text : undefined
}

/** The callee as `a.b`, whether it was written `a.b`, `(a.b)`, `a?.b`, `a['b']` or `(a.b as T)`. */
const nameOf = (callee) => {
    const node = unwrap(callee)
    if (ts.isIdentifier(node)) return node.text
    const member = memberOf(node)
    return member === undefined ? '' : `${nameOf(node.expression)}.${member}`
}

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

/** Reads folder by folder, so that node_modules is never entered. */
const filesBelow = (folder) =>
    readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
        const path = `${folder}/${entry.name}`
        if (entry.isDirectory()) return SKIPPED.test(`${path}/`) ? [] : filesBelow(path)
        return entry.isFile() && isSource(path) ? [path] : []
    })

const FORMS = [
    ['fetch("https://example.org")', ['fetch']],
    ['await globalThis.fetch(url)', ['fetch']],
    ["window['fetch'](url)", ['fetch']],
    ['window?.fetch?.(url)', ['fetch']],
    ['(window.fetch as typeof fetch)(url)', ['fetch']],
    ['(/* why */ window.fetch)(url)', ['fetch']],
    ['window!.fetch!(url)', ['fetch']],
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
    const files = WORKSPACES.flatMap(filesBelow)
    for (const workspace of WORKSPACES) {
        assert.ok(
            files.some((file) => file.startsWith(`${workspace}/`)),
            `nothing was scanned in ${workspace}`,
        )
    }
    assert.ok(files.length > 500, `only ${files.length} files were scanned`)
    const actual = {}
    for (const file of files) {
        const source = readFileSync(join(ROOT, file), 'utf8')
        const connections = CANDIDATE.test(source) ? findConnections(source, file) : []
        if (connections.length > 0) actual[file] = connections
    }
    assert.deepEqual(actual, REVIEWED)
})
