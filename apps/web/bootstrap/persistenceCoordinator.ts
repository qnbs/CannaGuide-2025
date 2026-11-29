type ResumePersistence = () => void

const PERSISTENCE_LOCK_NAME = 'cannaguide.persisted-state'
const RECOVERY_EPOCH_KEY = 'cannaguide.recoveryEpoch'

let persistenceSuspended = false
// Set for good when this page no longer owns the saved data (GH #669). Unlike
// the recovery suspension it is never resumed.
let persistenceStopped = false
let lastWriteFence: { deadlineAt: number } | undefined
let activeWrite: Promise<void> = Promise.resolve()

type RecoveryEpoch = { available: true; value: string | null } | { available: false }

const readRecoveryEpoch = (): RecoveryEpoch => {
    try {
        if (typeof localStorage === 'undefined') return { available: false }
        return { available: true, value: localStorage.getItem(RECOVERY_EPOCH_KEY) }
    } catch {
        return { available: false }
    }
}

const bootRecoveryEpoch = readRecoveryEpoch()

const recoveryEpochChanged = (): boolean => {
    const currentEpoch = readRecoveryEpoch()
    return (
        bootRecoveryEpoch.available &&
        currentEpoch.available &&
        currentEpoch.value !== bootRecoveryEpoch.value
    )
}

const runWithSharedPersistenceLock = async (write: () => Promise<void>): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.locks) {
        await write()
        return
    }

    await navigator.locks.request(PERSISTENCE_LOCK_NAME, { mode: 'shared' }, write)
}

/**
 * Serialize recovery against writes in every tab. Recovery is unavailable
 * when Web Locks or the epoch fence are unavailable; silently falling back
 * would permit an in-flight write from another tab to overwrite the restore.
 */
export const runWithExclusiveRecoveryLock = async <T>(
    operation: () => Promise<T>,
): Promise<T | null> => {
    if (typeof navigator === 'undefined' || !navigator.locks || !bootRecoveryEpoch.available)
        return null

    return navigator.locks.request(PERSISTENCE_LOCK_NAME, { mode: 'exclusive' }, async (lock) =>
        lock && !recoveryEpochChanged() ? operation() : null,
    )
}

/** Fence every already-open tab from persisting stale state after recovery. */
export const commitRecoveryEpoch = (): boolean => {
    const current = readRecoveryEpoch()
    if (!current.available) return false

    try {
        const numericEpoch = Number.parseInt(current.value ?? '0', 10)
        localStorage.setItem(
            RECOVERY_EPOCH_KEY,
            Number.isSafeInteger(numericEpoch) ? String(numericEpoch + 1) : '1',
        )
        return true
    } catch {
        return false
    }
}

/** Reload an old tab as soon as another tab commits a recovered snapshot. */
export const handleRecoveryEpochStorageEvent = (
    event: Pick<StorageEvent, 'key' | 'newValue'>,
    reload: () => void = () => globalThis.location.reload(),
): boolean => {
    if (
        event.key !== RECOVERY_EPOCH_KEY ||
        !bootRecoveryEpoch.available ||
        event.newValue === bootRecoveryEpoch.value
    ) {
        return false
    }

    persistenceSuspended = true
    reload()
    return true
}

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        void handleRecoveryEpochStorageEvent(event)
    })
}

const lastWriteDeadlinePassed = (): boolean =>
    lastWriteFence !== undefined && performance.now() >= lastWriteFence.deadlineAt

const persistenceBlocked = (): boolean =>
    persistenceSuspended ||
    persistenceStopped ||
    recoveryEpochChanged() ||
    lastWriteDeadlinePassed()

/**
 * A write gets `isBlocked` for a re-check right before its commit, because its
 * preparation can outlast a fence set meanwhile. Resolving to `false` reports that
 * nothing was written.
 */
export type PersistenceWrite = (isBlocked: () => boolean) => Promise<unknown>

/** Serialize writes and skip any write that has not started when recovery begins. */
export const schedulePersistenceWrite = async (write: PersistenceWrite): Promise<boolean> => {
    if (persistenceBlocked()) return false

    let completed = false
    const scheduledWrite = activeWrite.then(async () => {
        if (persistenceBlocked()) return
        await runWithSharedPersistenceLock(async () => {
            // Re-check after acquiring the cross-tab lock. Recovery may have
            // committed a new epoch while this write was queued.
            if (persistenceBlocked()) return
            completed = (await write(persistenceBlocked)) !== false
        })
    })
    activeWrite = scheduledWrite.catch(() => {})
    await scheduledWrite
    return completed
}

/**
 * Resolves once every write scheduled so far has settled, without scheduling one.
 * The desktop startup report waits for it, so a start is reported from the state its
 * startup saves left behind (a refused save makes the page stale first).
 */
export const whenPersistenceIdle = (): Promise<void> => activeWrite

/**
 * Stop new persistence writes and wait for the current one to finish. The caller
 * must resume after a failed recovery; successful recovery stays suspended until reload.
 */
export const suspendPersistenceForRecovery = async (): Promise<ResumePersistence | null> => {
    if (persistenceSuspended) return null

    persistenceSuspended = true
    await activeWrite

    let resumed = false
    return () => {
        if (resumed) return
        resumed = true
        persistenceSuspended = false
    }
}

/**
 * No write may start once `delayMs` have passed. The native side stops waiting for a
 * slow last save at a fixed time and releases the profile lock, so the save itself
 * has to end by then (GH #883). It reads a monotonic clock when a write starts, so
 * neither delayed page timers nor a system clock change can move the deadline. The
 * returned function lifts this fence and leaves a newer one in place.
 */
export const fencePersistenceWritesAfter = (delayMs: number): (() => void) => {
    const fence = { deadlineAt: performance.now() + delayMs }
    lastWriteFence = fence
    return () => {
        if (lastWriteFence === fence) lastWriteFence = undefined
    }
}

/**
 * After the last save before a desktop quit or update restart: the native side then
 * releases the profile lock and closes or hides the window, whose `visibilitychange`
 * handler would save again -- possibly after a new instance has taken the profile.
 * Starts no write from now on and waits for a running one. This is a fence and not the
 * recovery suspension, so a newer quit or restart that replaces this hold can still
 * save: its own fence takes over, and resuming this one leaves that fence in place.
 */
export const suspendPersistenceForQuit = async (): Promise<ResumePersistence> => {
    const lift = fencePersistenceWritesAfter(0)
    await activeWrite
    return lift
}

/**
 * This page must not save any more because another tab may own the data now
 * (the writer role was given up after a failed start, or the page came back
 * from the back/forward cache without the lock). New and queued writes are
 * skipped at once; the returned promise settles when a write that had already
 * started is done. Safe recovery stays available.
 */
export const stopPersistenceForOwnershipLoss = async (): Promise<void> => {
    persistenceStopped = true
    await activeWrite
}

/** Shared exit listeners must not mutate state after this page loses the writer role. */
export const isPersistenceStopped = (): boolean => persistenceStopped

/** True while lifecycle fencing prevents this page from making persistence changes. */
export const isPersistenceUnavailable = (): boolean =>
    persistenceSuspended || persistenceStopped || recoveryEpochChanged()
