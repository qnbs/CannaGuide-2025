export interface StateStorage {
    getItem: (name: string) => string | null | Promise<string | null>
    setItem: (name: string, value: string) => void | Promise<void>
    removeItem: (name: string) => void | Promise<void>
}

const DB_NAME = 'CannaGuideStateDB'
const DB_VERSION = 1
const STORE_NAME = 'zustand_state'

let db: IDBDatabase | null = null
// Promise lock – prevents concurrent openDB() calls from opening duplicate connections
let dbPromise: Promise<IDBDatabase> | null = null
let dbEpoch = 0
let dbEraseHold = false

const discardStateDb = (): void => {
    dbEpoch += 1
    db?.close()
    db = null
    dbPromise = null
}

const openDB = (): Promise<IDBDatabase> => {
    if (dbEraseHold) {
        return Promise.reject(new Error('IndexedDB state connection is closed for erase.'))
    }
    if (db) return Promise.resolve(db)
    if (dbPromise) return dbPromise

    const epoch = dbEpoch
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION)

        request.onupgradeneeded = (event) => {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- IDB event target
            const dbInstance = (event.target as IDBOpenDBRequest).result
            if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
                dbInstance.createObjectStore(STORE_NAME)
            }
        }

        request.onsuccess = (event) => {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- IDB event target
            const opened = (event.target as IDBOpenDBRequest).result
            if (epoch !== dbEpoch || dbEraseHold) {
                opened.close()
                reject(new Error('IndexedDB state connection closed before open finished.'))
                return
            }
            db = opened
            // Handle connection loss (storage pressure, version upgrade from another tab)
            db.onclose = () => {
                db = null
                dbPromise = null
            }
            db.onversionchange = () => {
                db?.close()
                db = null
                dbPromise = null
            }
            resolve(db)
        }

        request.onerror = (event) => {
            dbPromise = null
            /* eslint-disable @typescript-eslint/no-unsafe-type-assertion -- IDB event target */
            console.debug('IndexedDB error:', (event.target as IDBOpenDBRequest).error)
            reject((event.target as IDBOpenDBRequest).error)
            /* eslint-enable @typescript-eslint/no-unsafe-type-assertion */
        }
    })

    return dbPromise
}

const performTx = async <T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
    const conn = await openDB()
    return new Promise<T>((resolve, reject) => {
        const transaction = conn.transaction(STORE_NAME, mode)
        const store = transaction.objectStore(STORE_NAME)
        let result: T

        const request = action(store)
        request.onsuccess = () => {
            result = request.result
        }
        request.onerror = () => reject(request.error)

        // WebKit/Safari requires waiting for transaction.oncomplete before
        // the result is safe to use. Resolving on request.onsuccess alone
        // can cause WebKit to abort the transaction silently.
        transaction.oncomplete = () => resolve(result)
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'))
    })
}

/** Close the Redux persistence connection and refuse new opens until release. */
export const closeIndexedDBStorage = (): void => {
    dbEraseHold = true
    discardStateDb()
}

/** Allow new opens after a failed erase. A successful full erase reloads instead. */
export const releaseIndexedDBStorageAfterErase = (): void => {
    dbEraseHold = false
}

/** The token in a stored value, or null when there is none. */
const revisionOf = (stored: unknown): string | null =>
    typeof stored === 'string' && stored !== '' ? stored : null

/** Puts `value` under `name`, or deletes `name` when the value is null. */
const putOrDelete = (store: IDBObjectStore, name: string, value: string | null): void => {
    if (value === null) store.delete(name)
    else store.put(value, name)
}

/**
 * Writes `value` under `name` and `next` under `revisionName`, but only while
 * the stored revision is still `expected` (null: none stored; a page
 * never expects that, see stores/snapshotRevision.ts). Reading the
 * revision and both writes are one readwrite transaction, which IndexedDB
 * serializes across tabs, so of two overlapping saves exactly one is applied.
 * `alongside` is a further value stored in the same transaction: if it cannot be
 * stored, `name` keeps its old value too. Resolves to whether it was applied.
 */
const putIfRevision = async (
    name: string,
    value: string,
    revisionName: string,
    expected: string | null,
    next: string,
    alongside: { readonly name: string; readonly value: string } | null = null,
): Promise<boolean> => {
    const conn = await openDB()
    return new Promise<boolean>((resolve, reject) => {
        const transaction = conn.transaction(STORE_NAME, 'readwrite')
        const store = transaction.objectStore(STORE_NAME)
        let applied = false

        const read = store.get(revisionName)
        read.onsuccess = () => {
            if (revisionOf(read.result) !== expected) return
            if (alongside) store.put(alongside.value, alongside.name)
            store.put(value, name)
            store.put(next, revisionName)
            applied = true
        }
        read.onerror = () => reject(read.error)

        transaction.oncomplete = () => resolve(applied)
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'))
    })
}

/**
 * Replaces `name` with `value` (null: removes it) and stores `next` as the new
 * revision, in one transaction, whatever the stored revision is. For deliberate
 * replacements (import, restore, repair, reset): a tab that still holds the
 * old revision is then refused at its next save instead of overwriting them.
 * Resolves to whether the stored revision was `expected` before the replacement,
 * so a caller can tell whether its page was up to date. With `onlyIfExpected`, a
 * stored revision other than `expected` leaves everything untouched.
 */
const replaceRotatingRevision = async (
    name: string,
    value: string | null,
    revisionName: string,
    next: string,
    expected: string | null,
    onlyIfExpected = false,
): Promise<boolean> => {
    const conn = await openDB()
    return new Promise<boolean>((resolve, reject) => {
        const transaction = conn.transaction(STORE_NAME, 'readwrite')
        const store = transaction.objectStore(STORE_NAME)
        let wasCurrent = false

        const read = store.get(revisionName)
        read.onsuccess = () => {
            wasCurrent = revisionOf(read.result) === expected
            if (onlyIfExpected && !wasCurrent) return
            putOrDelete(store, name, value)
            store.put(next, revisionName)
        }
        read.onerror = () => reject(read.error)

        transaction.oncomplete = () => resolve(wasCurrent)
        transaction.onerror = () => reject(transaction.error)
        transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'))
    })
}

/**
 * Replaces a stored value with `update(value)` in one transaction, so a value that is
 * stored meanwhile is never overwritten with an older one. Nothing stored: nothing to do.
 */
const updateStoredItem = async (
    name: string,
    update: (stored: string) => string,
): Promise<void> => {
    const conn = await openDB()
    return new Promise<void>((resolve, reject) => {
        const transaction = conn.transaction(STORE_NAME, 'readwrite')
        const store = transaction.objectStore(STORE_NAME)
        const read: IDBRequest<unknown> = store.get(name)
        read.onsuccess = () => {
            if (typeof read.result === 'string') store.put(update(read.result), name)
        }
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted'))
    })
}

/** Whether `name` is stored, without reading its value (the snapshot can be megabytes). */
export const hasStoredItem = async (name: string): Promise<boolean> =>
    (await performTx('readonly', (store) => store.count(name))) > 0

export type RevisionedStateStorage = StateStorage & {
    setItemIfRevision: typeof putIfRevision
    replaceItemRotatingRevision: typeof replaceRotatingRevision
    updateItem: typeof updateStoredItem
}

export const indexedDBStorage: RevisionedStateStorage = {
    setItemIfRevision: putIfRevision,
    replaceItemRotatingRevision: replaceRotatingRevision,
    updateItem: updateStoredItem,
    getItem: async (name: string): Promise<string | null> => {
        const result = await performTx('readonly', (store) => store.get(name))
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- IDB returns unknown
        return (result as string) || null
    },
    setItem: async (name: string, value: string): Promise<void> => {
        await performTx('readwrite', (store) => store.put(value, name))
    },
    removeItem: async (name: string): Promise<void> => {
        await performTx('readwrite', (store) => store.delete(name))
    },
}
