import assert from 'node:assert/strict'
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { after, test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'

import {
    SMOKE_PROFILE_PREFIX,
    assertSmokeProfile,
    backupProfile,
    convertToNewerFormat,
    convertToOlderFormat,
    findIndexedDbFiles,
    infoDigest,
    readMetadata,
    recordKeys,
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
    valueAsText = false,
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
    // A number is bound as an integer, the class WebKit writes; a JS number would be REAL.
    info.run('MetadataVersion', typeof version === 'number' ? BigInt(version) : version)
    const insert = db.prepare('INSERT INTO Records VALUES (?, ?, ?)')
    for (const [store, key, value] of rows) {
        insert.run(
            Number(store),
            new Uint8Array(Buffer.from(key)),
            valueAsText ? value : new Uint8Array(Buffer.from(value)),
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

const FORM_ROUND_TRIPS = [
    {
        title: 'rewrites the name as a UTF-16LE blob and the version as 2, rows untouched',
        prepare: () => undefined,
        convert: convertToNewerFormat,
        expected: { nameStorage: 'blob', metadataVersion: '2' },
    },
    {
        title: 'the older form comes back: name as TEXT, version 1, rows untouched',
        prepare: convertToNewerFormat,
        convert: convertToOlderFormat,
        expected: { nameStorage: 'text', metadataVersion: '1' },
    },
]

for (const { title, prepare, convert, expected } of FORM_ROUND_TRIPS) {
    test(title, () => {
        const { root } = syntheticProfile()
        const before = recordsDigest(root)
        prepare(root)
        assert.equal(convert(root), 1)
        assert.deepEqual(readMetadata(root), [{ name: 'cannaguide-db', ...expected }])
        assert.deepEqual(recordsDigest(root), before)
        // Already in that form: a second rewrite changes nothing.
        assert.equal(convert(root), 1)
        assert.equal(readMetadata(root)[0].nameStorage, expected.nameStorage)
        assert.deepEqual(recordsDigest(root), before)
    })
}

/** The SQLite storage class of the MetadataVersion row of the first database file. */
const versionClass = (root) => {
    const db = new DatabaseSync(findIndexedDbFiles(root)[0], { readOnly: true })
    try {
        return db
            .prepare("SELECT typeof(value) AS t FROM IDBDatabaseInfo WHERE key = 'MetadataVersion'")
            .get().t
    } finally {
        db.close()
    }
}

test('keeps the storage class the version already has, an integer included', () => {
    const integer = syntheticProfile({ version: 1 }).root
    assert.equal(versionClass(integer), 'integer')
    assert.equal(readMetadata(integer)[0].metadataVersion, '1')
    convertToNewerFormat(integer)
    assert.equal(readMetadata(integer)[0].metadataVersion, '2')
    // A JS number would bind as REAL 2.0, which WebKitGTK never writes.
    assert.equal(versionClass(integer), 'integer')
    convertToOlderFormat(integer)
    assert.equal(readMetadata(integer)[0].metadataVersion, '1')
    assert.equal(versionClass(integer), 'integer')
    const text = syntheticProfile({ version: '1' }).root
    convertToNewerFormat(text)
    assert.equal(versionClass(text), 'text')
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
        assert.ok(existsSync(`${findIndexedDbFiles(root)[0]}-wal`), 'the fixture is in WAL mode')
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

test('the records digest tells a TEXT value from a BLOB value with the same bytes', () => {
    const asBlob = recordsDigest(syntheticProfile().root)
    const asText = recordsDigest(syntheticProfile({ valueAsText: true }).root)
    assert.equal(asBlob[0].rows, asText[0].rows)
    assert.notEqual(asBlob[0].digest, asText[0].digest)
})

test('the metadata digest sees every row, its value and its storage class', () => {
    const base = infoDigest(syntheticProfile().root)
    assert.equal(base[0].rows, 2)
    const changed = (sql) => {
        const { root } = syntheticProfile()
        const db = new DatabaseSync(findIndexedDbFiles(root)[0])
        db.exec(sql)
        db.close()
        return infoDigest(root)[0]
    }
    const sameValueOtherClass = `UPDATE IDBDatabaseInfo SET value = x'31' WHERE key = 'MetadataVersion'`
    const extraRow = `INSERT INTO IDBDatabaseInfo VALUES ('Extra', 'x')`
    const otherValue = `UPDATE IDBDatabaseInfo SET value = 'other' WHERE key = 'DatabaseName'`
    // The version keeps its decoded value '1' but changes its storage class.
    assert.notEqual(changed(sameValueOtherClass).digest, base[0].digest)
    assert.notEqual(changed(extraRow).digest, base[0].digest)
    assert.equal(changed(extraRow).rows, 3)
    assert.notEqual(changed(otherValue).digest, base[0].digest)
    assert.deepEqual(infoDigest(syntheticProfile().root), base)
})

test('the record keys ignore values and order, and see a key in another storage class', () => {
    const keysOf = (root) => recordKeys(root)[0].keys
    const base = keysOf(syntheticProfile().root)
    assert.equal(base.length, 3)
    const rewritten = syntheticProfile({ rows: ROWS.map(([store, key]) => [store, key, 'other']) })
    assert.deepEqual(keysOf(rewritten.root), base)
    assert.deepEqual(keysOf(syntheticProfile({ rows: [...ROWS].reverse() }).root), base)
    const { root } = syntheticProfile()
    const db = new DatabaseSync(findIndexedDbFiles(root)[0])
    db.exec(`UPDATE Records SET key = CAST(key AS TEXT) WHERE key = CAST('beta' AS BLOB)`)
    db.close()
    const changed = keysOf(root)
    assert.equal(changed.length, 3)
    assert.notDeepEqual(changed, base)
    assert.equal(changed.filter((key) => base.includes(key)).length, 2)
})

test('two databases of one name keep their own file and keys', () => {
    const { root } = syntheticProfile()
    const origin = join(root, 'data', 'IndexedDB', 'v1', 'origin')
    cpSync(origin, join(root, 'data', 'IndexedDB', 'v1', 'second-origin'), { recursive: true })
    const before = recordKeys(root)
    assert.equal(before.length, 2)
    assert.equal(before[0].name, before[1].name)
    assert.notEqual(before[0].file, before[1].file)
    assert.deepEqual(before[0].keys, before[1].keys)
    // A record deleted from only one of them shows in that file's keys alone.
    const second = findIndexedDbFiles(root).find((file) => file.includes('second-origin'))
    const db = new DatabaseSync(second)
    db.exec(`DELETE FROM Records WHERE key = CAST('beta' AS BLOB)`)
    db.close()
    const after = recordKeys(root)
    const byFile = (entries, part) => entries.find((entry) => entry.file.includes(part))
    assert.equal(byFile(after, 'second-origin').keys.length, 2)
    assert.equal(byFile(after, `${sep}origin${sep}`).keys.length, 3)
})
