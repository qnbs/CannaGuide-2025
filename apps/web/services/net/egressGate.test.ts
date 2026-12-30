// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/**
 * Local-Only Mode holds only when every request passes `services/net/egress.ts`
 * (GH #683, #1081). This gate lists the calls that open a connection themselves.
 * Send a new request through `egressFetch` instead of adding a file here.
 */
const REVIEWED: Readonly<Record<string, readonly string[]>> = {
    'services/net/egress.ts': ['fetch'],
    // Checks each request itself, and ends those under way when the mode is switched on.
    'services/net/networkGuard.ts': ['fetch'],
    // Both call assertEgressAllowed or isEgressAllowed before they connect.
    'services/mqttClientService.ts': ['mqtt.connect'],
    'services/mqttSensorService.ts': ['mqtt.connect'],
}

const WEB_ROOT = path.resolve(import.meta.dirname, '../..')
const SOURCE_FOLDERS = [
    'bootstrap',
    'components',
    'constants',
    'data',
    'hooks',
    'lib',
    'services',
    'stores',
    'types',
    'useCases',
    'utils',
    'workers',
]
const CONNECTING_CLASSES = new Set([
    'WebSocket',
    'EventSource',
    'XMLHttpRequest',
    'WebTransport',
    'RTCPeerConnection',
])
/** Cheap filter, so that only files that may contain a call are parsed. */
const CANDIDATE =
    /\bfetch\b|\bmqtt\b|sendBeacon|WebSocket|EventSource|XMLHttpRequest|WebTransport|RTCPeerConnection/u

/** The call as written, and the name it is listed under. */
const CONNECTING_CALLS: readonly (readonly [RegExp, string])[] = [
    [/^((window|globalThis|self)\.)?fetch$/u, 'fetch'],
    [/\.sendBeacon$/u, 'sendBeacon'],
    [/^mqtt\.connect(Async)?$/u, 'mqtt.connect'],
]

const callName = (callee: ts.Expression): string | null => {
    const written = callee.getText()
    return CONNECTING_CALLS.find(([pattern]) => pattern.test(written))?.[1] ?? null
}

const className = (callee: ts.Expression): string | null => {
    const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : callee.getText()
    return CONNECTING_CLASSES.has(name) ? name : null
}

export const findConnections = (source: string, fileName = 'sample.tsx'): string[] => {
    const found: string[] = []
    const visit = (node: ts.Node): void => {
        if (ts.isCallExpression(node)) found.push(callName(node.expression) ?? '')
        if (ts.isNewExpression(node)) found.push(className(node.expression) ?? '')
        ts.forEachChild(node, visit)
    }
    visit(ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true))
    return found.filter(Boolean)
}

const isSource = (file: string): boolean =>
    /\.tsx?$/u.test(file) && !/\.(test|spec|stories)\.|\.d\.ts$|\.config\.ts$/u.test(file)

/** The files next to `index.tsx` and everything below the source folders. */
const sourceFiles = (): string[] => [
    ...readdirSync(WEB_ROOT).filter(isSource),
    ...SOURCE_FOLDERS.flatMap((folder) =>
        readdirSync(path.join(WEB_ROOT, folder), { recursive: true, encoding: 'utf8' })
            .filter(isSource)
            .map((file) => path.posix.join(folder, file.split(path.sep).join('/'))),
    ),
]

describe('Local-Only egress gate', () => {
    it.each([
        ['fetch("https://example.org")', ['fetch']],
        ['await globalThis.fetch(url)', ['fetch']],
        ['window.fetch(url)', ['fetch']],
        ['new WebSocket(url)', ['WebSocket']],
        ['new window.EventSource(url)', ['EventSource']],
        ['navigator.sendBeacon(url)', ['sendBeacon']],
        ['mqtt.connect(url)', ['mqtt.connect']],
        ['egressFetch(url); cache.fetch(key); // fetch(url)', []],
    ])('recognises %s', (source, expected) => {
        expect(findConnections(source)).toEqual(expected)
    })

    it('finds no connection outside the gate and the reviewed callers', () => {
        const files = sourceFiles()
        const actual: Record<string, string[]> = {}
        for (const file of files) {
            const source = readFileSync(path.join(WEB_ROOT, file), 'utf8')
            if (!CANDIDATE.test(source)) continue
            const connections = findConnections(source, file)
            if (connections.length > 0) actual[file] = connections
        }
        expect(files.length).toBeGreaterThan(500)
        expect(actual).toEqual(REVIEWED)
    })
})
