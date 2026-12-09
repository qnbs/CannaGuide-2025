/**
 * The saved-data store cannot be opened or read at all (GH #987).
 *
 * WebKitGTK 2.52 stores an IndexedDB database name as a BLOB; the 2.50 runtime that the
 * AppImage bundles reads the name as text, does not recognise the file and fails the open
 * with `UnknownError`. The start used to read that as "no saved data": a first-run
 * screen, with the data still on disk and unread. A start that cannot open the store
 * proves nothing about what the store holds, so it must not look like a first run and must
 * not save: the page stops, says so, and leaves every stored byte as it is.
 *
 * This is the same stop as a snapshot from a newer build (`NewerSnapshotError`), for a
 * store that cannot be read rather than a snapshot that cannot be understood.
 */
export class UnreadableStorageError extends Error {
    override readonly name = 'UnreadableStorageError'

    constructor(
        /** The error the store raised, for the diagnostic class name only. */
        readonly storeError: unknown,
    ) {
        super('The saved data store could not be opened by this runtime. It is left unchanged.')
    }
}

/** Also matches an error from another copy of this module (code splitting, test resets). */
export const isUnreadableStorageError = (error: unknown): error is UnreadableStorageError =>
    error instanceof UnreadableStorageError ||
    (error instanceof Error && error.name === 'UnreadableStorageError')

/**
 * Error classes that mean "the store exists but this runtime cannot read it": WebKit's
 * `UnknownError` ("Unable to establish IDB database file") and the standard
 * `NotReadableError`. Others keep the existing handling: `SecurityError` (storage turned
 * off), `QuotaExceededError`, `InvalidStateError` and a plain read failure start without
 * saved data as before.
 */
const UNREADABLE_STORE_ERROR_NAMES: ReadonlySet<string> = new Set([
    'UnknownError',
    'NotReadableError',
])

/** True when `error` is one of the classes above (compared by name, never by message). */
export const isUnreadableStoreFailure = (error: unknown): boolean => {
    if (typeof error !== 'object' || error === null || !('name' in error)) return false
    return typeof error.name === 'string' && UNREADABLE_STORE_ERROR_NAMES.has(error.name)
}

/**
 * Stops the start when a failed read of the saved data store means the store cannot be
 * read, instead of letting the start continue as a first run (GH #987). Nothing happens
 * unless the caller opted in, the read itself failed (`snapshot` is undefined: no string
 * came back; a snapshot that is present but fails to parse is not this case) and the error
 * class says "cannot read the store".
 */
export const stopIfStoreUnreadable = (
    enabled: boolean | undefined,
    snapshot: string | null | undefined,
    error: unknown,
): void => {
    if (enabled === true && snapshot === undefined && isUnreadableStoreFailure(error)) {
        throw new UnreadableStorageError(error)
    }
}
