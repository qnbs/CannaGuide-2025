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
import { basename, dirname, join, relative } from 'node:path'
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

/** The length-prefixed hash of one row: each cell as its storage class, then its bytes. */
function rowHash(cells) {
    const hash = createHash('sha256')
    for (const [storage, value] of cells) {
        for (const part of [Buffer.from(storage), bytesOf(value)]) {
            const length = Buffer.alloc(8)
            length.writeBigUInt64BE(BigInt(part.length))
            hash.update(length).update(part)
        }
    }
    return hash.digest()
}

/** The cells of a row selected as c0/v0, c1/v1, ...: `typeof(x) AS c0, x AS v0`. */
function cellsOf(row) {
    const cells = []
    for (let index = 0; `c${index}` in row; index += 1) {
        cells.push([row[`c${index}`], row[`v${index}`]])
    }
    return cells
}

/** What `read` makes of each database, labelled with its name and file; `tie` orders equal names. */
function perDatabase(root, read) {
    return findIndexedDbFiles(root)
        .map((file) =>
            onCopy(file, (db) => {
                const name = metadataRow(db, 'DatabaseName')
                const { tie, ...rest } = read(db)
                return {
                    tie,
                    entry: {
                        name: name === undefined ? '?' : textOf(name.value),
                        file: relative(root, file),
                        ...rest,
                    },
                }
            }),
        )
        .sort(
            (a, b) =>
                a.entry.name.localeCompare(b.entry.name) ||
                a.tie.localeCompare(b.tie) ||
                a.entry.file.localeCompare(b.entry.file),
        )
        .map(({ entry }) => entry)
}

/** The sorted row hashes of a query, as hex. */
const rowHashes = (db, query) =>
    db
        .prepare(query)
        .all()
        .map((row) => rowHash(cellsOf(row)).toString('hex'))
        .sort()

/** One summary per database: its name, row count and an order-independent digest of the rows. */
function tableDigest(root, query) {
    return perDatabase(root, (db) => {
        const rows = rowHashes(db, query)
        const digest = createHash('sha256').update(rows.join('')).digest('hex')
        return { tie: digest, rows: rows.length, digest }
    })
}

const RECORDS_QUERY = `SELECT typeof(objectStoreID) AS c0, objectStoreID AS v0,
    typeof(key) AS c1, CAST(key AS BLOB) AS v1, typeof(value) AS c2, CAST(value AS BLOB) AS v2 FROM Records`
const INFO_QUERY = `SELECT typeof(key) AS c0, key AS v0, typeof(value) AS c1, value AS v1
    FROM IDBDatabaseInfo`

/** Every record, with the storage class of each cell (a TEXT value is not a BLOB with the same bytes). */
export const recordsDigest = (root) => tableDigest(root, RECORDS_QUERY)

/** Every IDBDatabaseInfo row (name, version, anything else), exact value and storage class. */
export const infoDigest = (root) => tableDigest(root, INFO_QUERY)

/** The metadata version, written in the storage class the database already uses for it. */
const versionValue = (storage, version) => {
    // A JS number binds as REAL 2.0; a BigInt binds as an INTEGER, the class WebKitGTK writes.
    if (storage === 'integer') return BigInt(version)
    if (storage === 'blob') return new Uint8Array(Buffer.from(String(version)))
    return String(version)
}

// WebKit stores serialized string keys as SQLite TEXT with embedded NULs.
// Match the actual bytes, including the key type and UTF-16 code unit count.
function requireRecoveryEntries(db) {
    const lookup = db.prepare(`SELECT objectStoreID FROM Records NOT INDEXED
        WHERE CAST(key AS BLOB) COLLATE BINARY = ? AND length(CAST(value AS BLOB)) > 0`)
    const stores = new Set()
    for (const suffix of ['', '-backup', '-revision']) {
        const name = 'cannaguide-redux-storage' + suffix
        const key = Buffer.alloc(6 + name.length * 2)
        key[1] = 0x60
        key.writeUInt32LE(name.length, 2)
        key.write(name, 6, 'utf16le')
        const rows = lookup.all(key)
        if (rows.length !== 1 || rows[0].objectStoreID == null) {
            throw new Error('D08 requires a snapshot, backup and revision')
        }
        stores.add(rows[0].objectStoreID)
    }
    if (stores.size !== 1) throw new Error('D08 recovery entries must share one store')
}

/**
 * Rewrite metadata without changing Records. With only, restrict the operation
 * to the named database. Return the number of matching databases rewritten.
 */
function rewriteMetadata(root, { nameAs, version, only, validate }) {
    assertSmokeProfile(root)
    let converted = 0
    for (const file of findIndexedDbFiles(root)) {
        const db = new DatabaseSync(file)
        try {
            const name = metadataRow(db, 'DatabaseName')
            const current = metadataRow(db, 'MetadataVersion')
            if (name === undefined || current === undefined) continue
            const text = textOf(name.value)
            if (only !== undefined && text !== only) continue
            validate?.(db)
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

// D08 fault injection on a disposable smoke profile. No claim about a future WebKit format.
export const injectUnsupportedVersion = (root, only) =>
    rewriteMetadata(root, { nameAs: 'blob', version: 3, only, validate: requireRecoveryEntries })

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

const KEYS_QUERY = `SELECT typeof(objectStoreID) AS c0, objectStoreID AS v0,
    typeof(key) AS c1, CAST(key AS BLOB) AS v1 FROM Records`

/** Per database, a hash of every record's store and key (with the key's storage class), not its value. */
export const recordKeys = (root) =>
    perDatabase(root, (db) => {
        const keys = rowHashes(db, KEYS_QUERY)
        return { tie: keys[0] ?? '', keys }
    })
