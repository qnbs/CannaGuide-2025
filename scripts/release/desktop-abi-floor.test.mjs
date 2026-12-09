import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
    chmodSync,
    copyFileSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
    buildIdOfListed,
    compareVersions,
    describe,
    exceededCeilings,
    findingsOf,
    main,
    measureBundle,
    parseBuildId,
    parseVersionReferences,
    scanTree,
    summarizeFeatures,
    summarizeFloor,
    unclassifiedFeatures,
    webkitEvidence,
    webkitFindings,
} from './desktop-abi-floor.mjs'

const SAMPLE = `
Dynamic Section:
  NEEDED               libc.so.6

Version References:
  required from libz.so.1:
    0x0827e5c0 0x00 28 ZLIB_1.2.0
  required from libm.so.6:
    0x069691b8 0x00 26 GLIBC_2.38
    0x09691a75 0x00 03 GLIBC_2.2.5
  required from libstdc++.so.6:
    0x08922974 0x00 03 GLIBCXX_3.4.30
    0x056bafd3 0x00 02 CXXABI_1.3
`

test('version references are read from the Version References part only', () => {
    assert.deepEqual(parseVersionReferences(SAMPLE), [
        'ZLIB_1.2.0',
        'GLIBC_2.38',
        'GLIBC_2.2.5',
        'GLIBCXX_3.4.30',
        'CXXABI_1.3',
    ])
    assert.deepEqual(parseVersionReferences('no version section here'), [])
})

test('versions compare segment by segment, not as text', () => {
    assert.ok(compareVersions('2.10', '2.9') > 0)
    assert.ok(compareVersions('3.4.30', '3.4.9') > 0)
    assert.equal(compareVersions('2.38', '2.38.0'), 0)
    assert.ok(compareVersions('2.2.5', '2.34') < 0)
})

test('the floor is the newest version per family, with the file that asks for it', () => {
    const entries = [
        { file: 'a.so', name: 'GLIBC_2.34' },
        { file: 'b.so', name: 'GLIBC_2.38' },
        { file: 'c.so', name: 'GLIBC_2.9' },
        { file: 'c.so', name: 'GLIBCXX_3.4.30' },
        { file: 'a.so', name: 'ZLIB_1.2.0' },
    ]
    assert.deepEqual(summarizeFloor(entries), {
        GLIBC: { version: '2.38', file: 'b.so' },
        GLIBCXX: { version: '3.4.30', file: 'c.so' },
    })
    assert.deepEqual(summarizeFloor([]), {})
})

test('GLIBCXX is never mistaken for GLIBC', () => {
    assert.deepEqual(summarizeFloor([{ file: 'x', name: 'GLIBCXX_3.4.1' }]), {
        GLIBCXX: { version: '3.4.1', file: 'x' },
    })
})

test('only a version above its ceiling is reported', () => {
    const floor = {
        GLIBC: { version: '2.38', file: 'b.so' },
        CXXABI: { version: '1.3.13', file: 'c.so' },
    }
    assert.deepEqual(exceededCeilings(floor, { GLIBC: '2.38', CXXABI: '1.3.13' }), [])
    const hits = exceededCeilings(floor, { GLIBC: '2.35', GLIBCXX: '3.4.1' })
    assert.equal(hits.length, 1)
    assert.equal(hits[0].family, 'GLIBC')
    assert.equal(hits[0].found.file, 'b.so')
})

const objdumpExists = spawnSync('objdump', ['--version']).status === 0
const trueBinary = '/usr/bin/true'
const canScanElf = process.platform === 'linux' && objdumpExists

// The measurement tests below skip without objdump. On Linux that must not pass silently: a
// runner image without binutils would otherwise lose the core coverage unnoticed.
test(
    'binutils (objdump) is installed where the measurement runs',
    {
        skip: process.platform !== 'linux',
    },
    () => {
        assert.ok(objdumpExists, 'objdump is missing: the ELF measurement tests would be skipped')
    },
)

test('a tree scan reads ELF files, skips other files and symlinks', { skip: !canScanElf }, () => {
    const root = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
    try {
        mkdirSync(join(root, 'usr', 'bin'), { recursive: true })
        copyFileSync(trueBinary, join(root, 'usr', 'bin', 'tool'))
        writeFileSync(join(root, 'usr', 'bin', 'script.sh'), '#!/bin/sh\necho hi\n')
        writeFileSync(join(root, 'empty'), '')
        const result = scanTree(root)
        assert.equal(result.scanned, 1)
        assert.deepEqual(result.unreadable, [])
        assert.ok(result.floor.GLIBC, 'a dynamically linked binary names a glibc version')
        assert.equal(result.floor.GLIBC.file, join('usr', 'bin', 'tool'))
    } finally {
        rmSync(root, { recursive: true, force: true })
    }
})

test(
    'a ceiling below the measured floor fails the run and still writes the report',
    { skip: !canScanElf },
    () => {
        const root = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
        try {
            copyFileSync(trueBinary, join(root, 'tool'))
            const out = join(root, 'report.json')
            const originalLog = console.log
            console.log = () => {}
            try {
                assert.equal(main(['--dir', root, '--out', out, '--max-glibc', '1.0']), 1)
                assert.equal(main(['--dir', root, '--max-glibc', '99.0']), 0)
            } finally {
                console.log = originalLog
            }
            const report = JSON.parse(readFileSync(out, 'utf8'))
            assert.equal(report.schema, 1)
            assert.equal(report.bundles.length, 1)
            assert.deepEqual(report.ceilings, { GLIBC: '1.0' })
        } finally {
            rmSync(root, { recursive: true, force: true })
        }
    },
)

test('arguments are validated before anything is read', () => {
    const originalError = console.error
    console.error = () => {}
    try {
        assert.equal(main([]), 2)
        assert.equal(main(['--dir', '/nonexistent', '--max-glibc', 'abc']), 2)
        assert.equal(main(['--unknown']), 2)
    } finally {
        console.error = originalError
    }
})

test('a bundle that cannot be unpacked fails the run', () => {
    const originalLog = console.log
    console.log = () => {}
    try {
        assert.equal(main(['--deb', '/nonexistent/none.deb']), 1)
    } finally {
        console.log = originalLog
    }
})

test('the build ID is read from the ELF notes, and absent notes give null', () => {
    const notes = `
Displaying notes found in: .note.gnu.build-id
  Owner                Data size \tDescription
  GNU                  0x00000014\tNT_GNU_BUILD_ID (unique build ID bitstring)
    Build ID: 6c0b9d1f3a5e7f2c4b8a0d6e1f3a5c7b9d2e4f60
`
    assert.equal(parseBuildId(notes), '6c0b9d1f3a5e7f2c4b8a0d6e1f3a5c7b9d2e4f60')
    assert.equal(parseBuildId('no notes here'), null)
})

const names = (list) => list.map((name, index) => ({ file: `lib${index}.so`, name }))

test('a loader feature counts as the glibc that introduced it and says so', () => {
    const floor = summarizeFloor(names(['GLIBC_2.34', 'GLIBC_ABI_DT_RELR']))
    assert.deepEqual(floor.GLIBC, { version: '2.36', file: 'lib1.so', via: 'GLIBC_ABI_DT_RELR' })
    // A ceiling of 2.35 is exceeded although every numeric tag is 2.34.
    assert.equal(exceededCeilings(floor, { GLIBC: '2.35' }).length, 1)
    // A numeric tag that is newer than the feature wins and carries no `via`.
    const newer = summarizeFloor(names(['GLIBC_ABI_DT_RELR', 'GLIBC_2.39']))
    assert.deepEqual(newer.GLIBC, { version: '2.39', file: 'lib1.so' })
})

test('features are listed once, and only an unknown loader feature is unclassified', () => {
    const features = summarizeFeatures(
        names([
            'GLIBC_PRIVATE',
            'GLIBC_PRIVATE',
            'CXXABI_TM_1',
            'GLIBC_ABI_DT_RELR',
            'GLIBC_ABI_NEW_ONE',
        ]),
    )
    assert.deepEqual(
        features.map((feature) => [feature.name, feature.minimum]),
        [
            ['GLIBC_PRIVATE', null],
            ['CXXABI_TM_1', null],
            ['GLIBC_ABI_DT_RELR', '2.36'],
            ['GLIBC_ABI_NEW_ONE', null],
        ],
    )
    assert.deepEqual(
        unclassifiedFeatures(features).map((feature) => feature.name),
        ['GLIBC_ABI_NEW_ONE'],
    )
    // Version tags are not features.
    assert.deepEqual(summarizeFeatures(names(['GLIBC_2.34', 'GLIBCXX_3.4.30'])), [])
})

test('the findings name a ceiling, an unreadable file and an unknown loader feature', () => {
    const base = { bundle: 'x.AppImage', floor: {}, features: [], unreadable: [] }
    assert.deepEqual(findingsOf(base, { GLIBC: '2.35' }), [])
    const report = {
        ...base,
        floor: { GLIBC: { version: '2.36', file: 'a', via: 'GLIBC_ABI_DT_RELR' } },
        features: [{ name: 'GLIBC_ABI_NEW_ONE', file: 'b', minimum: null }],
        unreadable: ['c'],
    }
    const found = findingsOf(report, { GLIBC: '2.35' })
    assert.equal(found.length, 3)
    assert.match(found[0], /needs GLIBC 2\.36 \(a, GLIBC_ABI_DT_RELR\), above the ceiling 2\.35/)
    assert.match(found[1], /1 ELF file\(s\) in x\.AppImage could not be read/)
    assert.match(found[2], /GLIBC_ABI_NEW_ONE, whose glibc minimum is not known/)
})

const canRunScripts = process.platform === 'linux'
const workFolders = () => readdirSync(tmpdir()).filter((name) => name.startsWith('abi-floor-'))

/** A stand-in AppImage: a script that extracts an empty tree, or fails, when run. */
const fakeAppImage = (dir, body, mode) => {
    const file = join(dir, 'fake.AppImage')
    writeFileSync(file, `#!/bin/sh\n${body}\n`)
    chmodSync(file, mode)
    return file
}

test(
    'the source AppImage keeps its mode, also when the extraction fails',
    { skip: !canRunScripts },
    () => {
        const dir = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
        try {
            const before = new Set(workFolders())
            const good = fakeAppImage(dir, 'mkdir squashfs-root', 0o640)
            const report = measureBundle('appimage', good)
            assert.equal(report?.scanned, 0)
            assert.equal(statSync(good).mode & 0o777, 0o640)
            const bad = fakeAppImage(dir, 'exit 3', 0o600)
            assert.equal(measureBundle('appimage', bad), null)
            assert.equal(statSync(bad).mode & 0o777, 0o600)
            assert.deepEqual(
                workFolders().filter((name) => !before.has(name)),
                [],
            )
        } finally {
            rmSync(dir, { recursive: true, force: true })
        }
    },
)

test(
    'a bundle that throws is reported and the others are still measured',
    { skip: !canRunScripts },
    () => {
        const dir = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
        const quiet = console.log
        const lines = []
        console.log = (line) => lines.push(String(line))
        try {
            const out = join(dir, 'report.json')
            const tree = join(dir, 'tree')
            mkdirSync(tree)
            const code = main([
                '--appimage',
                join(dir, 'missing.AppImage'),
                '--dir',
                tree,
                '--out',
                out,
            ])
            assert.equal(code, 1)
            const report = JSON.parse(readFileSync(out, 'utf8'))
            assert.equal(report.bundles.length, 1)
            assert.equal(report.failures.length, 1)
            assert.match(report.failures[0], /could not measure appimage .*missing\.AppImage/)
        } finally {
            console.log = quiet
            rmSync(dir, { recursive: true, force: true })
        }
        assert.ok(lines.some((line) => line.startsWith('[FAIL] could not measure appimage')))
    },
)

const isRoot = typeof process.getuid === 'function' && process.getuid() === 0

test(
    'a file that cannot be opened is listed as unreadable, not fatal',
    { skip: !canScanElf || isRoot },
    () => {
        const root = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
        try {
            copyFileSync(trueBinary, join(root, 'tool'))
            writeFileSync(join(root, 'locked'), 'x')
            chmodSync(join(root, 'locked'), 0o000)
            const result = scanTree(root)
            assert.deepEqual(result.unreadable, ['locked'])
            assert.equal(result.scanned, 1)
        } finally {
            rmSync(root, { recursive: true, force: true })
        }
    },
)

test('a listed file that is not on this machine has no build ID instead of throwing', () => {
    assert.equal(buildIdOfListed('/nonexistent/folder/libwebkit2gtk-4.1.so.0'), null)
    // A dangling link is the same case: its target is gone.
    const dir = mkdtempSync(join(tmpdir(), 'abi-floor-test-'))
    try {
        symlinkSync(join(dir, 'gone'), join(dir, 'link'))
        assert.equal(buildIdOfListed(join(dir, 'link')), null)
    } finally {
        rmSync(dir, { recursive: true, force: true })
    }
})

const withWebkit = (webkit) => ({
    bundle: 'x.AppImage',
    floor: {},
    features: [],
    unreadable: [],
    webkit,
})
const sameLibrary = { identical: true, hostVersion: '2.52.6-0ubuntu0.24.04.2' }

test('a bundle holding two WebKitGTK libraries is not proven to carry the host package', async () => {
    const fs = await import('node:fs')
    const os = await import('node:os')
    const root = fs.mkdtempSync(`${os.tmpdir()}/abi-webkit-`)
    try {
        for (const dir of ['a', 'b']) {
            fs.mkdirSync(`${root}/${dir}`)
            fs.writeFileSync(`${root}/${dir}/libwebkit2gtk-4.1.so.0`, 'x')
        }
        const evidence = webkitEvidence(root)
        assert.equal(evidence.candidates, 2)
        assert.equal(evidence.bundledFile, null)
        assert.equal(evidence.identical, false)
    } finally {
        fs.rmSync(root, { recursive: true, force: true })
    }
})

test('an explicitly empty --min-webkit is a usage error, not a measurement', () => {
    const run = (...args) =>
        spawnSync(process.execPath, [`${import.meta.dirname}/desktop-abi-floor.mjs`, ...args], {
            encoding: 'utf8',
        })
    assert.equal(run('--dir', '/nonexistent', '--min-webkit=').status, 2)
    assert.equal(run('--dir', '/nonexistent', '--min-webkit=abc').status, 2)
})

test('a GCC (libgcc_s) requirement above its ceiling fails like any other family', () => {
    const floor = { GCC: { version: '4.2.0', file: 'a' }, GLIBC: { version: '2.34', file: 'b' } }
    assert.equal(exceededCeilings(floor, { GCC: '4.2.0', GLIBC: '2.34' }).length, 0)
    assert.equal(exceededCeilings(floor, { GCC: '4.1.0' }).length, 1)
})

test('an AppImage must carry a WebKitGTK that is proven and new enough', () => {
    assert.deepEqual(webkitFindings(withWebkit(sameLibrary), '2.52'), [])
    assert.deepEqual(
        webkitFindings(withWebkit({ ...sameLibrary, hostVersion: '1:2.52.0-1' }), '2.52'),
        [],
    )
    assert.match(
        webkitFindings(
            withWebkit({ identical: true, hostVersion: '2.50.4-0ubuntu0.22.04.1' }),
            '2.52',
        )[0],
        /WebKitGTK 2\.50\.4 is older than the required 2\.52/,
    )
    // Missing evidence counts against the bundle, never for it.
    assert.match(
        webkitFindings(withWebkit({ identical: false, hostVersion: '2.52.6' }), '2.52')[0],
        /not shown to be the build host's package/,
    )
    assert.match(
        webkitFindings(withWebkit({ identical: true, hostVersion: null }), '2.52')[0],
        /package version is unknown/,
    )
    // No requirement given, or a bundle without WebKit evidence (a .deb): nothing to check.
    assert.deepEqual(webkitFindings(withWebkit({ identical: false }), undefined), [])
    assert.deepEqual(webkitFindings({ bundle: 'x.deb', floor: {} }, '2.52'), [])
    assert.equal(findingsOf(withWebkit({ identical: false }), {}, '2.52').length, 1)
})

test('the summary line shows the host version only when the bundle is proven to carry it', () => {
    const line = (webkit) => describe({ ...withWebkit(webkit), kind: 'appimage', scanned: 1 })
    assert.match(line(sameLibrary), /webkit=2\.52\.6-0ubuntu0\.24\.04\.2 identical-to-host=true/)
    assert.match(
        line({ identical: false, hostVersion: '2.52.6' }),
        /webkit=unverified identical-to-host=false/,
    )
    assert.match(
        line({ identical: true, hostVersion: null }),
        /webkit=unknown identical-to-host=true/,
    )
})
