// ---------------------------------------------------------------------------
// Bounded, observable hydration of the local Yjs IndexedDB (GH #987)
// ---------------------------------------------------------------------------
// y-indexeddb resolves `whenSynced` on success only. An open that errors, or a read whose
// result cannot be decoded (reading `request.result` throws inside the library's `onsuccess`
// handler, so its promise is never settled), leaves it pending forever with no error to
// catch. Startup awaits it before the app state can be saved and before the desktop start
// report goes out, so one unreadable store stopped the whole app on "Preparing your guide".
// Reproduced with the Linux AppImage (it bundles its own WebKitGTK) opening a profile that
// the installed package (system WebKitGTK) had already used: the system library writes
// IndexedDB metadata version 2 with a BLOB database name, and a copy converted to the form
// the bundled library writes itself starts normally. Why the bundled library then never
// answers is not known, and its IndexedDB event itself was never captured, so the cause is
// reported (see CrdtInitDiagnostic), not assumed.
//
// This module bounds that wait and says why it ended. It never touches stored data: a
// failed hydration is a degraded start (no CRDT layer this session), never a reset, and
// the caller destroys the document before anything is seeded or written.
// ---------------------------------------------------------------------------
import type { IndexeddbPersistence } from 'y-indexeddb'

/**
 * How long startup waits for the local Yjs IndexedDB to load into the Y.Doc. A healthy read
 * takes tens of milliseconds, a cold engine start a second or two.
 */
export const CRDT_HYDRATION_TIMEOUT_MS = 8_000

/** `timeout`: nothing settled in time. `rejected`: the open or the synchronisation failed. */
export type CrdtInitFailureKind = 'timeout' | 'rejected'

/** `open`: the database never opened. `read`: it opened but its updates never loaded. */
export type CrdtInitPhase = 'open' | 'read'

/** Why the CRDT layer is off for this session. Holds no user data. */
export interface CrdtInitDiagnostic {
    kind: CrdtInitFailureKind
    phase: CrdtInitPhase
    /** A known IndexedDB error class name, or null. Never a message: it can carry user text. */
    errorName: string | null
    /**
     * An IndexedDB error class that surfaced as an uncaught error while this start was
     * waiting. A hint, not a cause: nothing ties a window-global error to this store, so it
     * stays apart from `errorName`, which only a failure of this start itself can set.
     */
    observedName: string | null
    elapsedMs: number
}

/** The class names an IndexedDB request can fail with. Nothing else is ever reported. */
const IDB_ERROR_NAMES: ReadonlySet<string> = new Set([
    'AbortError',
    'ConstraintError',
    'DataCloneError',
    'DataError',
    'InvalidStateError',
    'NotFoundError',
    'NotReadableError',
    'QuotaExceededError',
    'ReadOnlyError',
    'SecurityError',
    'TransactionInactiveError',
    'UnknownError',
    'VersionError',
])

const ERROR_NAME_TOKEN = /[A-Za-z]+Error/g

const textOf = (value: unknown): string[] => {
    if (typeof value === 'string') return [value]
    if (typeof value !== 'object' || value === null) return []
    const name: unknown = Reflect.get(value, 'name')
    const message: unknown = Reflect.get(value, 'message')
    return [name, message].filter((part): part is string => typeof part === 'string')
}

/**
 * The IndexedDB error class a failure names, or null. lib0 wraps an open failure as
 * `new Error(String(domException))`, so the class survives only in the message text; an
 * uncaught `ErrorEvent` carries it as "Uncaught DataCloneError: ...". Only a name from the
 * allow-list is returned, so no part of a message can leave this function.
 */
export const knownErrorName = (value: unknown): string | null => {
    for (const text of textOf(value)) {
        for (const token of text.match(ERROR_NAME_TOKEN) ?? []) {
            if (IDB_ERROR_NAMES.has(token)) return token
        }
    }
    return null
}

export interface UncaughtErrorWatch {
    /** Stops watching (idempotent) and returns the first known IndexedDB error name seen. */
    stop: () => string | null
}

/**
 * A read that throws inside the library's handler surfaces only as an uncaught error, so the
 * wait listens for one. The name is a hint: it may belong to unrelated code that failed
 * during the wait, which is why it never ends the wait early and is reported as
 * `observedName`, apart from the error name of the failure itself.
 */
export const watchUncaughtErrors = (): UncaughtErrorWatch => {
    if (typeof window === 'undefined') return { stop: () => null }
    let seen: string | null = null
    const onError = (event: ErrorEvent): void => {
        seen ??= knownErrorName(event.error) ?? knownErrorName(event.message)
    }
    const onRejection = (event: PromiseRejectionEvent): void => {
        seen ??= knownErrorName(event.reason)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    let stopped = false
    return {
        stop: () => {
            if (!stopped) {
                stopped = true
                window.removeEventListener('error', onError)
                window.removeEventListener('unhandledrejection', onRejection)
            }
            return seen
        },
    }
}

/** Thrown by `awaitHydration`; carries only the kind and an allow-listed class name. */
export class CrdtHydrationFailure extends Error {
    constructor(
        public readonly kind: CrdtInitFailureKind,
        public readonly errorName: string | null,
    ) {
        super(`CRDT hydration ${kind}`)
        this.name = 'CrdtHydrationFailure'
    }
}

/**
 * What the wait needs of an `IndexeddbPersistence`. `_db` is optional so that a stand-in
 * can omit it; the real class always has it.
 */
export interface HydratingPersistence {
    whenSynced: Promise<unknown>
    _db?: Promise<unknown> | undefined
}

/**
 * Settles when the document has loaded (resolves) or the wait is over (rejects with a
 * `CrdtHydrationFailure`): on the open failing, the synchronisation rejecting, or `timeoutMs`
 * passing. A late completion after a rejection changes nothing here; the caller destroys the
 * persistence, and y-indexeddb applies no update to a destroyed instance.
 */
export const awaitHydration = (
    persistence: HydratingPersistence,
    timeoutMs: number = CRDT_HYDRATION_TIMEOUT_MS,
): Promise<void> =>
    new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new CrdtHydrationFailure('timeout', null)), timeoutMs)
        const fail = (error: unknown): void => {
            clearTimeout(timer)
            reject(new CrdtHydrationFailure('rejected', knownErrorName(error)))
        }
        persistence.whenSynced.then(() => {
            clearTimeout(timer)
            resolve()
        }, fail)
        // lib0's openDB rejects on a failed open, but y-indexeddb never forwards it.
        persistence._db?.then(undefined, fail)
    })

export const describeHydrationFailure = (
    error: unknown,
    persistence: Pick<IndexeddbPersistence, 'db'> | undefined,
    startedAt: number,
    uncaughtName: string | null,
    now: number = Date.now(),
): CrdtInitDiagnostic => {
    const failure = error instanceof CrdtHydrationFailure ? error : null
    return {
        kind: failure?.kind ?? 'rejected',
        phase: persistence?.db ? 'read' : 'open',
        errorName: failure?.errorName ?? knownErrorName(error),
        observedName: uncaughtName,
        elapsedMs: Math.max(0, now - startedAt),
    }
}
