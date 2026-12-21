import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import https from 'node:https'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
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

test('Chromium BiDi 157 bundled mapper bounds malformed collection validation', async () => {
    const graph = resolveInstalledGraph()
    const packageRoot = graph.bidi.directory
    const manifest = readManifest(join(packageRoot, 'package.json'))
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

    const workspace = readFileSync(join(repositoryRoot, 'pnpm-workspace.yaml'), 'utf8')
    const lockfile = readFileSync(join(repositoryRoot, 'pnpm-lock.yaml'), 'utf8')
    const patchPath = join(repositoryRoot, 'patches/chromium-bidi@157.0.8090-0.patch')
    const patchHash = sha256(readFileSync(patchPath))
    assert.match(
        workspace,
        /chromium-bidi@157\.0\.8090-0: patches\/chromium-bidi@157\.0\.8090-0\.patch/u,
    )
    assert.match(
        lockfile,
        new RegExp(`chromium-bidi@157\\.0\\.8090-0\\(patch_hash=${patchHash}\\)`, 'u'),
    )
    assert.match(lockfile, /@lhci\/cli@0\.18\.0/u)
    assert.match(lockfile, /lighthouse@13\.9\.0/u)
    assert.match(lockfile, /puppeteer-core@26\.3\.0/u)
    assert.match(lockfile, /@puppeteer\/browsers@3\.3\.3/u)
    assert.match(lockfile, /zod@4\.6\.7/u)
    assert.doesNotMatch(lockfile, /extract-zip@2\.0\.1/u)
    assert.equal(
        readdirSync(join(repositoryRoot, 'node_modules/.pnpm')).some((name) =>
            name.startsWith('extract-zip@2.0.1'),
        ),
        false,
        'the installed dependency store must not contain vulnerable extract-zip 2.0.1',
    )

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

    const original = loadMapperProbe(originalMapper.toString('utf8'))
    const installedMapper = readFileSync(
        join(packageRoot, 'out/Default/gen/src/mapperTab.js'),
        'utf8',
    )
    assert.equal(sha256(Buffer.from(installedMapper)), patchedMapperSha256)
    const patched = loadMapperProbe(installedMapper)
    const malformedEvents = Array(256).fill(null)

    assert.ok(
        captureSubscribeError(original.Session, malformedEvents).length > 10_000,
        'the pinned upstream mapper should reproduce the oversized error fan-out',
    )
    assert.ok(
        captureSubscribeError(patched.Session, malformedEvents).length < 100,
        `the installed mapper should reject malformed events with bounded error output (got ${captureSubscribeError(patched.Session, malformedEvents).length} characters)`,
    )
    assert.equal(
        patched.Session.parseSubscribeParams({
            events: Array.from({ length: 2048 }, (_, index) => `event.${index}`),
        }).events.length,
        2048,
        'valid large subscription lists must remain accepted',
    )

    const originalBoundedArrayVisits = { count: 0 }
    const originalBoundedArray = original
        .array(original.any().superRefine(() => originalBoundedArrayVisits.count++))
        .max(8)
    original.safeParse(originalBoundedArray, Array(256).fill(null))
    assert.equal(originalBoundedArrayVisits.count, 256)

    const patchedBoundedArrayVisits = { count: 0 }
    const patchedBoundedArray = patched
        .array(patched.any().superRefine(() => patchedBoundedArrayVisits.count++))
        .max(8)
    assert.equal(patched.safeParse(patchedBoundedArray, Array(256).fill(null)).success, false)
    assert.equal(
        patchedBoundedArrayVisits.count,
        0,
        'the upstream Zod upper-bound guard must run before parsing array members',
    )

    const originalArrayVisits = { count: 0 }
    const originalArray = original.array(
        original.any().superRefine((value, context) => {
            originalArrayVisits.count++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
        }),
    )
    const originalArrayResult = original.safeParse(originalArray, Array(256).fill(null))
    assert.equal(originalArrayVisits.count, 256)
    assert.equal(originalArrayResult.error.issues.length, 256)

    const patchedArrayVisits = { count: 0 }
    const patchedArray = patched.array(
        patched.any().superRefine((value, context) => {
            patchedArrayVisits.count++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
        }),
    )
    const patchedArrayResult = patched.safeParse(patchedArray, Array(256).fill(null))
    assert.equal(patchedArrayVisits.count, 1)
    assert.equal(patchedArrayResult.error.issues.length, 1)

    const originalMapVisits = { keys: 0, values: 0 }
    const originalMapSchema = new original.$ZodMap({
        type: 'map',
        keyType: original.any().superRefine((value, context) => {
            originalMapVisits.keys++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid key' })
        }),
        valueType: original.any().superRefine(() => originalMapVisits.values++),
        checks: [],
    })
    const mapEntries = new original.Map([
        [null, 'value'],
        ...Array.from({ length: 255 }, (_, index) => [`key.${index}`, `value.${index}`]),
    ])
    assert.equal(original.safeParse(originalMapSchema, mapEntries).success, false)
    assert.equal(originalMapVisits.keys, 256)
    assert.equal(originalMapVisits.values, 256)

    const patchedMapVisits = { keys: 0, values: 0 }
    const patchedMapSchema = new patched.$ZodMap({
        type: 'map',
        keyType: patched.any().superRefine((value, context) => {
            patchedMapVisits.keys++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid key' })
        }),
        valueType: patched.any().superRefine(() => patchedMapVisits.values++),
        checks: [],
    })
    const patchedMapEntries = new patched.Map([
        [null, 'value'],
        ...Array.from({ length: 255 }, (_, index) => [`key.${index}`, `value.${index}`]),
    ])
    assert.equal(patched.safeParse(patchedMapSchema, patchedMapEntries).success, false)
    assert.equal(patchedMapVisits.keys, 1)
    assert.equal(patchedMapVisits.values, 1)

    const originalSetVisits = { count: 0 }
    const originalSetSchema = new original.$ZodSet({
        type: 'set',
        valueType: original.any().superRefine((value, context) => {
            originalSetVisits.count++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
        }),
        checks: [],
    })
    const setItems = new original.Set([
        null,
        ...Array.from({ length: 255 }, (_, index) => `item.${index}`),
    ])
    assert.equal(original.safeParse(originalSetSchema, setItems).success, false)
    assert.equal(originalSetVisits.count, 256)

    const patchedSetVisits = { count: 0 }
    const patchedSetSchema = new patched.$ZodSet({
        type: 'set',
        valueType: patched.any().superRefine((value, context) => {
            patchedSetVisits.count++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
        }),
        checks: [],
    })
    const patchedSetItems = new patched.Set([
        null,
        ...Array.from({ length: 255 }, (_, index) => `item.${index}`),
    ])
    assert.equal(patched.safeParse(patchedSetSchema, patchedSetItems).success, false)
    assert.equal(patchedSetVisits.count, 1)

    assert.equal(
        existsSync(join(packageRoot, 'lib/cjs/protocol-parser/protocol-parser.js')),
        false,
        'this version does not publish the prior CommonJS protocol-parser entry point',
    )
    const esmParser = await import(
        pathToFileURL(join(packageRoot, 'out/Default/gen/src/protocol-parser/protocol-parser.js'))
            .href
    )
    assert.equal(
        esmParser.Session.parseSubscribeParams({
            events: Array.from({ length: 2048 }, (_, index) => `event.${index}`),
        }).events.length,
        2048,
    )
    assert.ok(captureSubscribeError(esmParser.Session, malformedEvents).length < 100)

    const zodApi = createRequire(join(packageRoot, 'package.json'))('zod')
    const collectionGuardPath = join(packageRoot, 'out/Default/gen/src/common/collection-guard.cjs')
    const collectionGuard = createRequire(collectionGuardPath)(collectionGuardPath)
    let directVisits = 0
    const directArray = zodApi.array(
        zodApi.any().superRefine((value, context) => {
            directVisits++
            if (value === null) context.addIssue({ code: 'custom', message: 'invalid item' })
        }),
    )
    const directResult = directArray.safeParse(malformedEvents)
    assert.equal(directVisits, 256, 'the published Zod path reproduces unbounded error fan-out')
    assert.equal(directResult.error.issues.length, 256)

    directVisits = 0
    const guardedResult = collectionGuard.safeParse(directArray, malformedEvents)
    assert.equal(directVisits, 1, 'the ESM parser guard stops after the first invalid array item')
    assert.equal(guardedResult.error.issues.length, 1)

    const boundedArray = zodApi.array(zodApi.string()).max(8)
    const oversizedArray = Array.from({ length: 256 }, (_, index) => `event.${index}`)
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

    // Valid values at and above the reproduction size stay accepted.
    const twoItems = patched.array(patched.string()).max(2)
    assert.equal(patched.safeParse(twoItems, ['a', 'b']).success, true)
    assert.equal(
        collectionGuard.safeParse(
            zodApi.array(zodApi.string()),
            Array.from({ length: 2048 }, (_, index) => `event.${index}`),
        ).success,
        true,
    )
    for (const [schema, value] of [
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

    // Check order: an overwrite before a size check must still run first.
    for (const schema of [
        zodApi
            .array(zodApi.string())
            .overwrite(() => ['x'])
            .min(1),
        zodApi
            .array(zodApi.string())
            .overwrite(() => [])
            .min(1),
        zodApi
            .array(zodApi.string())
            .min(1)
            .overwrite(() => ['x']),
    ]) {
        const native = schema.safeParse([])
        const guarded = collectionGuard.safeParse(schema, [])
        assert.equal(guarded.success, native.success)
        if (!native.success) {
            assert.equal(guarded.error.issues[0].message, native.error.issues[0].message)
        }
    }

    const defaulted = zodApi.array(zodApi.string()).min(1).default([])
    assert.deepEqual(collectionGuard.safeParse(defaulted, undefined).data, [])

    const prefaulted = zodApi.array(zodApi.string()).min(1).prefault([])
    const nativePrefault = prefaulted.safeParse(undefined)
    const guardedPrefault = collectionGuard.safeParse(prefaulted, undefined)
    assert.equal(nativePrefault.success, false)
    assert.equal(guardedPrefault.success, false)
    assert.equal(guardedPrefault.error.issues[0].message, nativePrefault.error.issues[0].message)
})
