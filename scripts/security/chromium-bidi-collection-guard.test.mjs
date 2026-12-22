import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import https from 'node:https'
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const bidiVersion = '157.0.8090-0'
const originalTarballUrl =
    'https://registry.npmjs.org/chromium-bidi/-/chromium-bidi-157.0.8090-0.tgz'
const originalTarballIntegrity =
    'sha512-KJw7IQgqXwxpJgJlEIPg5mr2ZoqA+jkTRtc5EABI7sUJ3bu3cpI7NuEBoj4Gn1AsF78CaT9So5WQWspK3/wYag=='
const originalMapperSha256 = '2b56251fca2dd6c724c21ad1074fab2eef7a054b11988e7b048876142c51cd6a'
const patchedMapperSha256 = '9ebd8c6b80a8b88cbf98fbfaf0cb76b7807060fa3d9b9abea8db44a7727b92c7'

function readManifest(manifestPath) {
    return JSON.parse(readFileSync(manifestPath, 'utf8'))
}

function findPackageRoot(entry) {
    let directory = dirname(entry)
    while (true) {
        const manifestPath = join(directory, 'package.json')
        if (existsSync(manifestPath)) {
            const manifest = readManifest(manifestPath)
            if (manifest.name && manifest.version) {
                return { directory, manifestPath, manifest }
            }
        }
        const parent = dirname(directory)
        assert.notEqual(parent, directory, `Could not find package root for ${entry}`)
        directory = parent
    }
}

function resolveInstalledGraph() {
    const candidateRoot = process.env.CANNAGUIDE_BIDI_PACKAGE_ROOT
    if (candidateRoot) {
        const bidi = findPackageRoot(join(resolve(candidateRoot), 'package.json'))
        const zod = findPackageRoot(createRequire(bidi.manifestPath).resolve('zod'))
        return { bidi, zod }
    }

    const lhciManifestPath = join(repositoryRoot, 'node_modules/@lhci/cli/package.json')
    assert.ok(existsSync(lhciManifestPath), 'Expected the installed LHCI package link')
    const lhci = readManifest(lhciManifestPath)
    const lighthouse = findPackageRoot(createRequire(lhciManifestPath).resolve('lighthouse'))
    const puppeteer = findPackageRoot(
        createRequire(lighthouse.manifestPath).resolve('puppeteer-core'),
    )
    const browsers = findPackageRoot(
        createRequire(puppeteer.manifestPath).resolve('@puppeteer/browsers'),
    )
    const bidi = findPackageRoot(createRequire(puppeteer.manifestPath).resolve('chromium-bidi'))
    const zod = findPackageRoot(createRequire(bidi.manifestPath).resolve('zod'))
    return { lhci, lighthouse, puppeteer, browsers, bidi, zod }
}

function sha256(bytes) {
    return createHash('sha256').update(bytes).digest('hex')
}

function downloadOriginalTarball() {
    return new Promise((resolvePromise, rejectPromise) => {
        const request = https.get(originalTarballUrl, (response) => {
            if (response.statusCode !== 200) {
                response.resume()
                rejectPromise(new Error(`npm registry returned HTTP ${response.statusCode}`))
                return
            }
            const chunks = []
            let byteLength = 0
            response.on('data', (chunk) => {
                byteLength += chunk.length
                if (byteLength > 8_000_000) {
                    request.destroy(
                        new Error('Original BiDi tarball exceeded the 8 MB fixture limit'),
                    )
                    return
                }
                chunks.push(chunk)
            })
            response.on('end', () => resolvePromise(Buffer.concat(chunks, byteLength)))
            response.on('error', rejectPromise)
        })
        request.setTimeout(15_000, () =>
            request.destroy(new Error('npm registry request timed out')),
        )
        request.on('error', rejectPromise)
    })
}

function extractTarMember(tarball, requestedPath) {
    const archive = gunzipSync(tarball, { maxOutputLength: 80_000_000 })
    let offset = 0
    while (offset + 512 <= archive.length) {
        const header = archive.subarray(offset, offset + 512)
        const field = (start, end) => header.subarray(start, end).toString('utf8').split('\0', 1)[0]
        const name = field(0, 100)
        if (!name) {
            break
        }
        const prefix = field(345, 500)
        const entryPath = prefix ? `${prefix}/${name}` : name
        const size = Number.parseInt(field(124, 136).trim(), 8)
        assert.ok(Number.isSafeInteger(size) && size >= 0, `Invalid tar size for ${entryPath}`)
        const contentStart = offset + 512
        const contentEnd = contentStart + size
        assert.ok(contentEnd <= archive.length, `Truncated tar member ${entryPath}`)
        if (entryPath === requestedPath) {
            return archive.subarray(contentStart, contentEnd)
        }
        offset = contentStart + Math.ceil(size / 512) * 512
    }
    assert.fail(`Could not find ${requestedPath} in the pinned BiDi tarball`)
}

function loadMapperProbe(mapperSource) {
    const initialization = mapperSource.lastIndexOf('    generatePage();')
    assert.ok(initialization >= 0, 'Unexpected BiDi mapper wrapper')
    const instrumented = `${mapperSource.slice(0, initialization)}    globalThis.__cannaGuideProbe = {
        Session,
        array,
        any,
        string,
        Map,
        Set,
        $ZodMap,
        $ZodSet,
        safeParse,
    };
    throw new Error('cannaguide-probe-stop');
${mapperSource.slice(initialization)}`
    const context = {
        console: { log() {}, error() {} },
        window: {},
        document: {},
        navigator: {},
    }
    vm.createContext(context)
    try {
        vm.runInContext(instrumented, context, { timeout: 7_000 })
    } catch (error) {
        if (error.message !== 'cannaguide-probe-stop') throw error
    }
    assert.ok(context.__cannaGuideProbe?.Session, 'BiDi mapper probe did not initialize')
    return context.__cannaGuideProbe
}

function captureSubscribeError(session, events) {
    let message
    assert.throws(
        () => session.parseSubscribeParams({ events }),
        (error) => {
            message = String(error.message)
            return true
        },
    )
    return message
}

let installedGraph
function installed() {
    installedGraph ??= resolveInstalledGraph()
    return installedGraph
}

function installedBidiPath(relativePath) {
    return join(installed().bidi.directory, relativePath)
}

async function buildMappers() {
    const originalTarball = await downloadOriginalTarball()
    assert.equal(
        `sha512-${createHash('sha512').update(originalTarball).digest('base64')}`,
        originalTarballIntegrity,
    )
    const originalMapper = extractTarMember(
        originalTarball,
        'package/out/Default/gen/src/mapperTab.js',
    )
    assert.equal(sha256(originalMapper), originalMapperSha256)
    const installedMapper = readFileSync(
        installedBidiPath('out/Default/gen/src/mapperTab.js'),
        'utf8',
    )
    assert.equal(sha256(Buffer.from(installedMapper)), patchedMapperSha256)
    return {
        original: loadMapperProbe(originalMapper.toString('utf8')),
        patched: loadMapperProbe(installedMapper),
    }
}

let mapperPromise
function loadMappers() {
    mapperPromise ??= buildMappers()
    return mapperPromise
}

const malformedEvents = Array(256).fill(null)

function numbered(prefix, length) {
    return Array.from({ length }, (_, index) => `${prefix}.${index}`)
}

// A member schema that counts its visits and rejects null members.
function countingMember(api, visits) {
    return api.any().superRefine((value, context) => {
        visits.count++
        if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
    })
}

function parseNullArray(lib, maximum) {
    const visits = { count: 0 }
    const unbounded = lib.array(countingMember(lib, visits))
    const schema = maximum === undefined ? unbounded : unbounded.max(maximum)
    return { result: lib.safeParse(schema, Array(256).fill(null)), visits: visits.count }
}

function parseNullKeyMap(lib) {
    const keys = { count: 0 }
    const values = { count: 0 }
    const schema = new lib.$ZodMap({
        type: 'map',
        keyType: countingMember(lib, keys),
        valueType: countingMember(lib, values),
        checks: [],
    })
    const entries = new lib.Map([
        [null, 'value'],
        ...Array.from({ length: 255 }, (_, index) => [`key.${index}`, `value.${index}`]),
    ])
    return { result: lib.safeParse(schema, entries), keys: keys.count, values: values.count }
}

function parseNullMemberSet(lib) {
    const visits = { count: 0 }
    const schema = new lib.$ZodSet({
        type: 'set',
        valueType: countingMember(lib, visits),
        checks: [],
    })
    const items = new lib.Set([null, ...numbered('item', 255)])
    return { result: lib.safeParse(schema, items), visits: visits.count }
}

function loadExternalGuard() {
    const zodApi = createRequire(installedBidiPath('package.json'))('zod')
    const guardPath = installedBidiPath('out/Default/gen/src/common/collection-guard.cjs')
    return { zodApi, collectionGuard: createRequire(guardPath)(guardPath) }
}

test('the installed graph resolves the pinned BiDi, Zod and Lighthouse versions', () => {
    const graph = installed()
    const manifest = readManifest(installedBidiPath('package.json'))
    assert.equal(manifest.name, 'chromium-bidi')
    assert.equal(manifest.version, bidiVersion)
    assert.equal(manifest.type, 'module')
    assert.equal(manifest.dependencies.zod, '^4.6.7')
    assert.equal(graph.zod.manifest.version, '4.6.7')
    if (graph.lhci) {
        assert.equal(graph.lhci.version, '0.18.0')
        assert.equal(graph.lighthouse.manifest.version, '13.9.0')
        assert.equal(graph.puppeteer.manifest.version, '26.3.0')
        assert.equal(graph.browsers.manifest.version, '3.3.3')
    }
})

test('workspace and lockfile pin the patch and no longer resolve extract-zip', () => {
    const workspace = readFileSync(join(repositoryRoot, 'pnpm-workspace.yaml'), 'utf8')
    const lockfile = readFileSync(join(repositoryRoot, 'pnpm-lock.yaml'), 'utf8')
    const patchPath = join(repositoryRoot, 'patches/chromium-bidi@157.0.8090-0.patch')
    const patchHash = sha256(readFileSync(patchPath))
    assert.match(
        workspace,
        /chromium-bidi@157\.0\.8090-0: patches\/chromium-bidi@157\.0\.8090-0\.patch/u,
    )
    for (const pinned of [
        new RegExp(`chromium-bidi@157\\.0\\.8090-0\\(patch_hash=${patchHash}\\)`, 'u'),
        /@lhci\/cli@0\.18\.0/u,
        /lighthouse@13\.9\.0/u,
        /puppeteer-core@26\.3\.0/u,
        /@puppeteer\/browsers@3\.3\.3/u,
        /zod@4\.6\.7/u,
    ]) {
        assert.match(lockfile, pinned)
    }
    // The lockfile is the resolved graph. pnpm may keep unreferenced store directories after an
    // upgrade, so directory presence under node_modules/.pnpm says nothing about reachability.
    assert.doesNotMatch(lockfile, /extract-zip@2\.0\.1/u)
})

test('the installed mapper bounds malformed subscribe requests', async () => {
    const { original, patched } = await loadMappers()
    assert.ok(
        captureSubscribeError(original.Session, malformedEvents).length > 10_000,
        'the pinned upstream mapper should reproduce the oversized error fan-out',
    )
    const { length } = captureSubscribeError(patched.Session, malformedEvents)
    assert.ok(
        length < 100,
        `the installed mapper should reject malformed events with bounded error output (got ${length} characters)`,
    )
    assert.equal(
        patched.Session.parseSubscribeParams({ events: numbered('event', 2048) }).events.length,
        2048,
        'valid large subscription lists must remain accepted',
    )
})

test('the installed mapper checks the upper array bound before the members', async () => {
    const { original, patched } = await loadMappers()
    assert.equal(parseNullArray(original, 8).visits, 256)
    const bounded = parseNullArray(patched, 8)
    assert.equal(bounded.result.success, false)
    assert.equal(
        bounded.visits,
        0,
        'the upstream Zod upper-bound guard must run before parsing array members',
    )
})

test('the installed mapper stops at the first invalid array member', async () => {
    const { original, patched } = await loadMappers()
    const upstream = parseNullArray(original)
    assert.equal(upstream.visits, 256)
    assert.equal(upstream.result.error.issues.length, 256)
    const guarded = parseNullArray(patched)
    assert.equal(guarded.visits, 1)
    assert.equal(guarded.result.error.issues.length, 1)
})

test('the installed mapper stops at the first invalid map entry', async () => {
    const { original, patched } = await loadMappers()
    const upstream = parseNullKeyMap(original)
    assert.equal(upstream.result.success, false)
    assert.equal(upstream.keys, 256)
    assert.equal(upstream.values, 256)
    const guarded = parseNullKeyMap(patched)
    assert.equal(guarded.result.success, false)
    assert.equal(guarded.keys, 1)
    assert.equal(guarded.values, 1)
})

test('the installed mapper stops at the first invalid set member', async () => {
    const { original, patched } = await loadMappers()
    const upstream = parseNullMemberSet(original)
    assert.equal(upstream.result.success, false)
    assert.equal(upstream.visits, 256)
    const guarded = parseNullMemberSet(patched)
    assert.equal(guarded.result.success, false)
    assert.equal(guarded.visits, 1)
})

test('the external ESM protocol parser stays bounded', async () => {
    assert.equal(
        existsSync(installedBidiPath('lib/cjs/protocol-parser/protocol-parser.js')),
        false,
        'this version does not publish the prior CommonJS protocol-parser entry point',
    )
    const parserPath = installedBidiPath('out/Default/gen/src/protocol-parser/protocol-parser.js')
    const esmParser = await import(pathToFileURL(parserPath).href)
    assert.equal(
        esmParser.Session.parseSubscribeParams({ events: numbered('event', 2048) }).events.length,
        2048,
    )
    assert.ok(captureSubscribeError(esmParser.Session, malformedEvents).length < 100)
})

test('the external parser guard stops at the first invalid array member', () => {
    const { zodApi, collectionGuard } = loadExternalGuard()
    const visits = { count: 0 }
    const directArray = zodApi.array(countingMember(zodApi, visits))
    const directResult = directArray.safeParse(malformedEvents)
    assert.equal(visits.count, 256, 'the published Zod path reproduces unbounded error fan-out')
    assert.equal(directResult.error.issues.length, 256)

    visits.count = 0
    const guardedResult = collectionGuard.safeParse(directArray, malformedEvents)
    assert.equal(visits.count, 1, 'the ESM parser guard stops after the first invalid array item')
    assert.equal(guardedResult.error.issues.length, 1)
})

test('the external parser guard keeps the upstream size-cap errors', () => {
    const { zodApi, collectionGuard } = loadExternalGuard()
    const boundedArray = zodApi.array(zodApi.string()).max(8)
    const oversizedArray = numbered('event', 256)
    const boundedResult = collectionGuard.safeParse(boundedArray, oversizedArray)
    assert.equal(boundedResult.success, false)
    assert.equal(
        boundedResult.error.issues[0].message,
        boundedArray.safeParse(oversizedArray).error.issues[0].message,
        'upstream size-cap error semantics remain intact',
    )

    for (const [schema, value] of [
        [
            zodApi.map(zodApi.string(), zodApi.string()).max(2),
            new Map([
                ['a', '1'],
                ['b', '2'],
                ['c', '3'],
            ]),
        ],
        [zodApi.set(zodApi.string()).max(2), new Set(['a', 'b', 'c'])],
    ]) {
        const expected = schema.safeParse(value).error.issues[0]
        const actual = collectionGuard.safeParse(schema, value).error.issues[0]
        assert.equal(actual.message, expected.message)
        assert.equal(actual.code, expected.code)
    }
})

test('valid values at and above the reproduction size stay accepted', async () => {
    const { patched } = await loadMappers()
    const { zodApi, collectionGuard } = loadExternalGuard()
    const twoItems = patched.array(patched.string()).max(2)
    assert.equal(patched.safeParse(twoItems, ['a', 'b']).success, true)
    for (const [schema, value] of [
        [zodApi.array(zodApi.string()), numbered('event', 2048)],
        [
            zodApi.map(zodApi.string(), zodApi.string()).max(2),
            new Map([
                ['a', '1'],
                ['b', '2'],
            ]),
        ],
        [zodApi.set(zodApi.string()).max(2), new Set(['a', 'b'])],
    ]) {
        assert.equal(collectionGuard.safeParse(schema, value).success, true)
    }
})

test('an overwrite before a size check still runs first', () => {
    const { zodApi, collectionGuard } = loadExternalGuard()
    const strings = () => zodApi.array(zodApi.string())
    for (const schema of [
        strings()
            .overwrite(() => ['x'])
            .min(1),
        strings()
            .overwrite(() => [])
            .min(1),
        strings()
            .min(1)
            .overwrite(() => ['x']),
    ]) {
        const native = schema.safeParse([])
        const guarded = collectionGuard.safeParse(schema, [])
        assert.equal(guarded.success, native.success)
        assert.equal(guarded.error?.issues[0].message, native.error?.issues[0].message)
    }
})

test('default and prefault keep their upstream behaviour', () => {
    const { zodApi, collectionGuard } = loadExternalGuard()
    const defaulted = zodApi.array(zodApi.string()).min(1).default([])
    assert.deepEqual(collectionGuard.safeParse(defaulted, undefined).data, [])

    const prefaulted = zodApi.array(zodApi.string()).min(1).prefault([])
    const nativePrefault = prefaulted.safeParse(undefined)
    const guardedPrefault = collectionGuard.safeParse(prefaulted, undefined)
    assert.equal(nativePrefault.success, false)
    assert.equal(guardedPrefault.success, false)
    assert.equal(guardedPrefault.error.issues[0].message, nativePrefault.error.issues[0].message)
})
