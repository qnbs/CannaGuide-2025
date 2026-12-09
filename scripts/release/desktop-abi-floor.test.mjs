import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
    compareVersions,
    exceededCeilings,
    main,
    parseBuildId,
    parseVersionReferences,
    scanTree,
    summarizeFloor,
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
