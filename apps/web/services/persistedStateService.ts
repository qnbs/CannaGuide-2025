import {
    commitRecoveryEpoch,
    runWithExclusiveRecoveryLock,
    schedulePersistenceWrite,
    suspendPersistenceForRecovery,
} from '@/bootstrap/persistenceCoordinator'
import { migratePersistedSnapshot } from '@/services/migration/persistedSnapshot'
import { isNewerSnapshotError } from '@/services/migration/newerSnapshot'
import { repairSnapshot, replaceSnapshot, updateSnapshot } from '@/stores/snapshotRevision'
import {
    REDUX_STATE_BACKUP_KEY,
    REDUX_STATE_QUARANTINE_KEY,
    REDUX_STATE_ROLLBACK_KEY,
} from '@/constants'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import { clearAllSnapshotSaveFailures } from './persistenceFailureMarker'

export interface RecoverySnapshotReplacementResult {
    success: boolean
    reloadRequired: boolean
    error?: unknown
}

export interface SafePersistedResetResult {
    success: boolean
    reloadRequired: boolean
    error?: unknown
}

/**
 * Data in another store that the restored snapshot depends on (backup images).
 *
 * The two IndexedDB databases cannot share a transaction, so the order is the
 * protocol: `apply` commits first, and the primary snapshot is replaced only
 * after it succeeded. A failed `apply` therefore leaves the current snapshot
 * untouched. If the primary write then fails, `revert` undoes `apply`; if even
 * that fails, the dependent data is unreferenced but nothing current is lost.
 */
export interface DependentStoreWrite {
    apply: () => Promise<void>
    revert: () => Promise<void>
}

interface RecoveryOperationState {
    dependentApplied: boolean
    primaryReplaced: boolean
    recoveryEpochCommitted: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Validate, migrate, and atomically replace the primary Redux snapshot. Callers
 * reload afterwards, except the repair at start (`continueSaving`).
 */
export const replacePrimaryPersistedSnapshot = async (
    snapshot: string,
    continueSaving = false,
): Promise<boolean> => {
    const migratedSnapshot = migratePersistedSnapshot(snapshot)
    const replaced = await schedulePersistenceWrite(async () => {
        // The repair at start keeps this page running and must not replace a save another
        // tab made since the page read the revision; the other callers reload.
        if (continueSaving) await repairSnapshot(migratedSnapshot)
        else await replaceSnapshot(migratedSnapshot)
        if (!continueSaving) clearAllSnapshotSaveFailures()
    })
    return replaced
}

/** Replace a snapshot and any dependent stores while stale persistence is fenced. */
export const replacePrimaryPersistedSnapshotForRecovery = async (
    snapshot: string,
    dependentWrite?: DependentStoreWrite,
): Promise<RecoverySnapshotReplacementResult> => {
    const migratedSnapshot = migratePersistedSnapshot(snapshot)
    const resumePersistence = await suspendPersistenceForRecovery()
    if (!resumePersistence) {
        return { success: false, reloadRequired: false }
    }

    const operationState: RecoveryOperationState = {
        dependentApplied: false,
        primaryReplaced: false,
        recoveryEpochCommitted: false,
    }
    try {
        const result = await runWithExclusiveRecoveryLock(() =>
            applyRecoverySnapshotReplacement(migratedSnapshot, dependentWrite, operationState),
        )

        if (result === null) {
            resumePersistence()
            return { success: false, reloadRequired: false }
        }
        if (!result.reloadRequired) resumePersistence()
        return result
    } catch (error) {
        if (!operationState.recoveryEpochCommitted) resumePersistence()
        return {
            success: false,
            reloadRequired: operationState.recoveryEpochCommitted,
            error,
        }
    }
}

const rollbackDependentWrite = async (
    dependentApplied: boolean,
    dependentWrite: DependentStoreWrite | undefined,
): Promise<void> => {
    if (!dependentApplied || !dependentWrite) return
    try {
        await dependentWrite.revert()
    } catch (revertError) {
        console.debug('[Store] Could not revert restore data:', revertError)
    }
}

const applyRecoverySnapshotReplacement = async (
    snapshot: string,
    dependentWrite: DependentStoreWrite | undefined,
    state: RecoveryOperationState,
): Promise<RecoverySnapshotReplacementResult> => {
    try {
        if (dependentWrite) {
            await dependentWrite.apply()
            state.dependentApplied = true
        }
        await replaceSnapshot(snapshot)
        state.primaryReplaced = true
        if (!commitRecoveryEpoch()) {
            throw new Error('Could not commit the cross-tab restore fence.')
        }
        state.recoveryEpochCommitted = true
        clearAllSnapshotSaveFailures()
        return { success: true, reloadRequired: true }
    } catch (error) {
        if (state.primaryReplaced) {
            // The restored snapshot is live and references the dependent data.
            state.recoveryEpochCommitted = commitRecoveryEpoch()
        } else {
            await rollbackDependentWrite(state.dependentApplied, dependentWrite)
        }
        return {
            success: false,
            reloadRequired: state.primaryReplaced || state.recoveryEpochCommitted,
            error,
        }
    }
}

/** Repair a corrupt primary from backup without treating a fenced/failed write as success. */
export const tryRepairPrimaryPersistedSnapshot = async (snapshot: string): Promise<boolean> => {
    try {
        const repaired = await replacePrimaryPersistedSnapshot(snapshot, true)
        if (!repaired) {
            console.debug('[Store] Primary snapshot repair was fenced by recovery.')
        }
        return repaired
    } catch (repairError) {
        // A newer build's backup is not a failed repair: the caller must stop, not start
        // empty and save over it (#666).
        if (isNewerSnapshotError(repairError)) throw repairError
        console.debug('[Store] Could not repair primary snapshot from backup:', repairError)
        return false
    }
}

/** Remove the primary snapshot without racing recovery or another writer. */
export const removePrimaryPersistedSnapshot = async (): Promise<boolean> => {
    const removed = await schedulePersistenceWrite(async () => {
        await replaceSnapshot(null)
    })
    return removed
}

const removePersistedSnapshotsUnderRecoveryLock = async (): Promise<SafePersistedResetResult> => {
    if (!commitRecoveryEpoch()) return { success: false, reloadRequired: false }

    try {
        for (const key of [
            REDUX_STATE_BACKUP_KEY,
            REDUX_STATE_QUARANTINE_KEY,
            REDUX_STATE_ROLLBACK_KEY,
        ]) {
            await indexedDBStorage.removeItem(key)
        }
        // Leave the current snapshot in place if removing a recovery copy fails.
        await replaceSnapshot(null)
        return { success: true, reloadRequired: true }
    } catch (error) {
        return { success: false, reloadRequired: true, error }
    }
}

/** Remove every snapshot copy while excluding writers and archive cleanup recovery. */
export const resetPersistedStateSafely = async (): Promise<SafePersistedResetResult> => {
    const resumePersistence = await suspendPersistenceForRecovery()
    if (!resumePersistence) return { success: false, reloadRequired: false }

    try {
        const result = await runWithExclusiveRecoveryLock(removePersistedSnapshotsUnderRecoveryLock)
        if (result === null) {
            resumePersistence()
            return { success: false, reloadRequired: false }
        }
        if (!result.reloadRequired) resumePersistence()
        return result
    } catch (error) {
        resumePersistence()
        return { success: false, reloadRequired: false, error }
    }
}

/**
 * Read-modify-write the primary snapshot while holding the shared persistence lock.
 * A save by another tab between the read and the write makes it throw
 * StaleSnapshotError instead of overwriting that save.
 */
export const updatePrimaryPersistedSnapshot = async (
    update: (state: Record<string, unknown>) => void,
): Promise<boolean> => {
    const updated = await schedulePersistenceWrite(async () => {
        await updateSnapshot((snapshot) => updateSnapshotState(snapshot, update))
    })
    return updated
}

const updateSnapshotState = (
    snapshot: string | null,
    update: (state: Record<string, unknown>) => void,
): string | null => {
    if (!snapshot) return null

    const state: unknown = JSON.parse(snapshot)
    if (!isRecord(state)) {
        throw new TypeError('Persisted state must be an object.')
    }
    // Apply the narrow repair to the raw top-level snapshot first. This lets
    // a caller remove the corrupt slice that would otherwise make canonical
    // migration fail before the repair callback could run.
    update(state)
    return migratePersistedSnapshot(JSON.stringify(state))
}
