/**
 * Synthetic IndexedDB profile fixtures for the packaged desktop smoke test (GH #987).
 *
 * WebKitGTK 2.52 and newer store an IndexedDB database's name as a UTF-16LE BLOB and
 * write MetadataVersion 2; 2.50 and older store it as TEXT and cannot open the BLOB form
 * ("Unable to establish IDB database file"). The smoke test starts a packaged build on a
 * profile its own first start created, rewrites that profile into the newer form, and
 * checks what the runtime does -- without ever touching a real profile.
 *
 * Nothing here opens the original of a database except to rewrite it, and a rewrite is
 * refused unless the profile root is one the smoke test created in the temp directory.
 * Reads work on copies of the database and its WAL. Nothing prints keys or values.
 */
import { createHash } from 'node:crypto'
import {
    cpSync,
    copyFileSync,
    existsSync,
    mkdtempSync,
    readdirSync,
    realpathSync,
    rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const INDEXEDDB_FILE = 'IndexedDB.sqlite3'
/** The folder name prefix of every profile the smoke test creates. */
export const SMOKE_PROFILE_PREFIX = 'cannaguide-smoke-profile-'

/** Every IndexedDB.sqlite3 below `root`, sorted, without following symbolic links. */
export function findIndexedDbFiles(root) {
    const found = []
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, entry.name)
            if (entry.isDirectory()) walk(path)
            else if (entry.isFile() && entry.name === INDEXEDDB_FILE) found.push(path)
        }
    }
    walk(root)
    return found.sort()
}

/** A rewrite is only allowed on a profile this test created under the temp directory. */
export function assertSmokeProfile(root) {
    const real = realpathSync(root)
    const temp = realpathSync(tmpdir())
    if (dirname(real) !== temp || !basename(real).startsWith(SMOKE_PROFILE_PREFIX)) {
        throw new Error(`refusing to rewrite ${root}: not a profile created by the smoke test`)
    }
}

/** Runs `fn` on an open copy of one database (WAL included); the original is untouched. */
function onCopy(file, fn) {
    const scratch = mkdtempSync(join(tmpdir(), 'cannaguide-idb-copy-'))
    const copy = join(scratch, INDEXEDDB_FILE)
    let db
    try {
        copyFileSync(file, copy)
        for (const suffix of ['-wal', '-shm']) {
            if (existsSync(file + suffix)) copyFileSync(file + suffix, copy + suffix)
        }
        db = new DatabaseSync(copy)
        return fn(db)
    } finally {
        db?.close()
        rmSync(scratch, { recursive: true, force: true })
    }
}

const textOf = (value) => {
    if (value instanceof Uint8Array) return Buffer.from(value).toString('utf16le')
    return String(value)
}

const versionText = (value) =>
    value instanceof Uint8Array ? Buffer.from(value).toString('utf8') : String(value)

const bytesOf = (value) => {
    if (value instanceof Uint8Array) return Buffer.from(value)
    return Buffer.from(String(value), 'utf8')
}

const metadataRow = (db, key) =>
    db.prepare('SELECT value, typeof(value) AS storage FROM IDBDatabaseInfo WHERE key = ?').get(key)

/** The storage class of the name and the metadata version of each database. */
export function readMetadata(root) {
    return findIndexedDbFiles(root).map((file) =>
        onCopy(file, (db) => {
            const name = metadataRow(db, 'DatabaseName')
            const version = metadataRow(db, 'MetadataVersion')
            return {
                name: name === undefined ? undefined : textOf(name.value),
                nameStorage: name?.storage,
                metadataVersion: version === undefined ? undefined : versionText(version.value),
            }
        }),
    )
}

/**
 * One digest per database over every row of its Records table, independent of row order:
 * Records.key uses a private collation, so no ORDER BY, and a hash of each row is sorted.
 */
export function recordsDigest(root) {
    return findIndexedDbFiles(root)
        .map((file) =>
            onCopy(file, (db) => {
                const name = metadataRow(db, 'DatabaseName')
                const rows = db
                    .prepare(
                        'SELECT objectStoreID, key, typeof(key) AS keyClass, value, typeof(value) AS valueClass FROM Records',
                    )
                    .all()
                    .map((row) => {
                        const hash = createHash('sha256')
                        for (const part of [
                            Buffer.from(String(row.objectStoreID)),
                            Buffer.from(row.keyClass),
                            bytesOf(row.key),
                            Buffer.from(row.valueClass),
                            bytesOf(row.value),
                        ]) {
                            const length = Buffer.alloc(8)
                            length.writeBigUInt64BE(BigInt(part.length))
                            hash.update(length).update(part)
                        }
                        return hash.digest()
                    })
                    .sort(Buffer.compare)
                const digest = createHash('sha256')
                for (const row of rows) digest.update(row)
                return {
                    name: name === undefined ? '?' : textOf(name.value),
                    rows: rows.length,
                    digest: digest.digest('hex'),
                }
            }),
        )
        .sort((a, b) => a.name.localeCompare(b.name) || a.digest.localeCompare(b.digest))
}

/** The metadata version, written in the storage class the database already uses for it. */
const versionValue = (storage, version) => {
    if (storage === 'integer') return version
    if (storage === 'blob') return new Uint8Array(Buffer.from(String(version)))
    return String(version)
}

/**
 * Rewrites the name and the version of every database of a smoke profile; the Records
 * rows are not touched. Returns how many databases were rewritten.
 */
function rewriteMetadata(root, { nameAs, version }) {
    assertSmokeProfile(root)
    let converted = 0
    for (const file of findIndexedDbFiles(root)) {
        const db = new DatabaseSync(file)
        try {
            const name = metadataRow(db, 'DatabaseName')
            const current = metadataRow(db, 'MetadataVersion')
            if (name === undefined || current === undefined) continue
            const text = textOf(name.value)
            const write = db.prepare('UPDATE IDBDatabaseInfo SET value = ? WHERE key = ?')
            write.run(
                nameAs === 'blob' ? new Uint8Array(Buffer.from(text, 'utf16le')) : text,
                'DatabaseName',
            )
            write.run(versionValue(current.storage, version), 'MetadataVersion')
            db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
            converted += 1
        } finally {
            db.close()
        }
    }
    return converted
}

/** The form WebKitGTK 2.52 stores: the name as a UTF-16LE BLOB, MetadataVersion 2. */
export const convertToNewerFormat = (root) => rewriteMetadata(root, { nameAs: 'blob', version: 2 })

/** The form WebKitGTK 2.50 stores (name as TEXT, version 1). */
export const convertToOlderFormat = (root) => rewriteMetadata(root, { nameAs: 'text', version: 1 })

/** A copy of the whole profile, to put back for a control run. Returns its folder. */
export function backupProfile(root) {
    assertSmokeProfile(root)
    const folder = mkdtempSync(join(tmpdir(), 'cannaguide-smoke-backup-'))
    cpSync(root, join(folder, 'profile'), { recursive: true, verbatimSymlinks: true })
    return folder
}

/** Replaces the profile with its backup, and removes the backup. */
export function restoreProfile(root, backupFolder) {
    assertSmokeProfile(root)
    rmSync(root, { recursive: true, force: true })
    cpSync(join(backupFolder, 'profile'), root, { recursive: true, verbatimSymlinks: true })
    rmSync(backupFolder, { recursive: true, force: true })
}
