import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'

import {
    SMOKE_PROFILE_PREFIX,
    assertSmokeProfile,
    backupProfile,
    convertToNewerFormat,
    convertToOlderFormat,
    findIndexedDbFiles,
    readMetadata,
    recordsDigest,
    restoreProfile,
} from './desktop-smoke-idb.mjs'

const created = []
after(() => {
    for (const dir of created) rmSync(dir, { recursive: true, force: true })
})

const ROWS = [
    ['1', 'alpha', 'one'],
    ['1', 'beta', 'two'],
    ['2', 'gamma', 'three'],
]

/** A synthetic profile in the shape WebKitGTK writes: one database, name as TEXT (2.50). */
function syntheticProfile({
    rows = ROWS,
    name = 'cannaguide-db',
    wal = false,
    version = '1',
} = {}) {
    const root = mkdtempSync(join(tmpdir(), SMOKE_PROFILE_PREFIX))
    created.push(root)
    const folder = join(root, 'data', 'IndexedDB', 'v1', 'origin', 'hash')
    mkdirSync(folder, { recursive: true })
    const db = new DatabaseSync(join(folder, 'IndexedDB.sqlite3'))
    if (wal) db.exec('PRAGMA journal_mode = WAL')
    db.exec(`
        CREATE TABLE IDBDatabaseInfo (key TEXT NOT NULL UNIQUE ON CONFLICT REPLACE, value);
        CREATE TABLE Records (objectStoreID INTEGER NOT NULL, key BLOB NOT NULL, value);
    `)
    const info = db.prepare('INSERT INTO IDBDatabaseInfo VALUES (?, ?)')
    info.run('DatabaseName', name)
    info.run('MetadataVersion', version)
    const insert = db.prepare('INSERT INTO Records VALUES (?, ?, ?)')
    for (const [store, key, value] of rows) {
        insert.run(
            Number(store),
            new Uint8Array(Buffer.from(key)),
            new Uint8Array(Buffer.from(value)),
        )
    }
    if (wal) return { root, db }
    db.close()
    return { root }
}

test('finds only the IndexedDB database files, however deep', () => {
    const { root } = syntheticProfile()
    writeFileSync(join(root, 'data', 'other.sqlite3'), '')
    const found = findIndexedDbFiles(root)
    assert.equal(found.length, 1)
    assert.match(found[0], /IndexedDB\.sqlite3$/)
})

test('reads the storage class of the name and the metadata version', () => {
    const { root } = syntheticProfile()
    assert.deepEqual(readMetadata(root), [
        { name: 'cannaguide-db', nameStorage: 'text', metadataVersion: '1' },
    ])
})

test('rewrites the name as a UTF-16LE blob and the version as 2, rows untouched', () => {
    const { root } = syntheticProfile()
    const before = recordsDigest(root)
    assert.equal(convertToNewerFormat(root), 1)
    assert.deepEqual(readMetadata(root), [
        { name: 'cannaguide-db', nameStorage: 'blob', metadataVersion: '2' },
    ])
    assert.deepEqual(recordsDigest(root), before)
    // Already in the newer form: a second rewrite changes nothing.
    assert.equal(convertToNewerFormat(root), 1)
    assert.deepEqual(readMetadata(root)[0].nameStorage, 'blob')
    assert.deepEqual(recordsDigest(root), before)
})

test('the older form comes back: name as TEXT, version 1, rows untouched', () => {
    const { root } = syntheticProfile()
    const before = recordsDigest(root)
    convertToNewerFormat(root)
    assert.equal(convertToOlderFormat(root), 1)
    assert.deepEqual(readMetadata(root), [
        { name: 'cannaguide-db', nameStorage: 'text', metadataVersion: '1' },
    ])
    assert.deepEqual(recordsDigest(root), before)
    // Already in the older form: a second rewrite changes nothing.
    assert.equal(convertToOlderFormat(root), 1)
    assert.equal(readMetadata(root)[0].nameStorage, 'text')
})

test('keeps the storage class the version already has', () => {
    const { root } = syntheticProfile({ version: 1 })
    assert.equal(readMetadata(root)[0].metadataVersion, '1')
    convertToNewerFormat(root)
    assert.equal(readMetadata(root)[0].metadataVersion, '2')
})

test('the records digest ignores row order and sees any change', () => {
    const a = recordsDigest(syntheticProfile().root)
    const b = recordsDigest(syntheticProfile({ rows: [...ROWS].reverse() }).root)
    assert.deepEqual(a, b)
    assert.equal(a[0].rows, 3)
    const changed = recordsDigest(
        syntheticProfile({ rows: [...ROWS.slice(0, 2), ['2', 'gamma', 'THREE']] }).root,
    )
    assert.notEqual(changed[0].digest, a[0].digest)
    const fewer = recordsDigest(syntheticProfile({ rows: ROWS.slice(0, 2) }).root)
    assert.equal(fewer[0].rows, 2)
    assert.notEqual(fewer[0].digest, a[0].digest)
})

test('reads rows that are still in the write-ahead log', () => {
    const { root, db } = syntheticProfile({ wal: true })
    try {
        assert.equal(recordsDigest(root)[0].rows, 3)
    } finally {
        db.close()
    }
})

test('refuses to rewrite anything but a profile the smoke test created', () => {
    const outside = mkdtempSync(join(tmpdir(), 'not-a-smoke-profile-'))
    created.push(outside)
    assert.throws(() => assertSmokeProfile(outside), /not a profile created by the smoke test/)
    assert.throws(() => convertToNewerFormat(outside), /refusing to rewrite/)
    // The right name is not enough outside the temp directory itself.
    const nested = join(outside, `${SMOKE_PROFILE_PREFIX}x`)
    mkdirSync(nested)
    assert.throws(() => assertSmokeProfile(nested), /refusing to rewrite/)
    assert.throws(() => backupProfile(nested), /refusing to rewrite/)
})

test('a backup puts the original profile back byte for byte', () => {
    const { root } = syntheticProfile()
    const file = findIndexedDbFiles(root)[0]
    const original = readFileSync(file)
    const folder = backupProfile(root)
    convertToNewerFormat(root)
    assert.equal(readMetadata(root)[0].nameStorage, 'blob')
    restoreProfile(root, folder)
    assert.equal(readMetadata(root)[0].nameStorage, 'text')
    assert.ok(readFileSync(findIndexedDbFiles(root)[0]).equals(original))
    cpSync(root, `${root}-unused`, { recursive: true }) // the root is still a usable folder
    rmSync(`${root}-unused`, { recursive: true, force: true })
})
