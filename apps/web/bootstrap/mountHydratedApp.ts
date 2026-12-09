import type { AppStore } from '@/stores/store'
import {
    isRevisionChecked,
    setStaleSnapshotHandler,
    setUncheckedWritePermit,
    UnverifiedSnapshotError,
} from '@/stores/snapshotRevision'
import { i18nPromise } from '@/i18n'
import { registerRecoveryListeners } from './recovery'
import { isNewerSnapshotError } from '@/services/migration/newerSnapshot'
import { takeSetAsideNotice } from '@/services/snapshotQuarantine'
import { isUnreadableStorageError } from '@/services/unreadableStorage'
import {
    renderError,
    renderNewerSnapshotNotice,
    renderOtherTabNotice,
    renderStaleTabNotice,
    renderUnreadableStorageNotice,
    renderUnverifiedTabNotice,
} from './render'
import { stopPersistenceForOwnershipLoss } from './persistenceCoordinator'
import {
    activatePersistenceFailureTab,
    getPendingSnapshotSaveFailureMarkers,
    getPersistenceFailureMarkerTabId,
    markSnapshotSaveFailurePresented,
} from '@/services/persistenceFailureMarker'
import {
    claimWriterRole,
    holdsWriterRole,
    releaseWriterRole,
    waitForWriterRole,
    watchForCacheRestore,
} from './writerOwnership'
import { hydrateApplicationStores } from './store'
import { setupPersistedStateSync, type FlushPersistedState } from './persistence'
import { initializeCrdtLayer } from './crdt'
import { applyLocalOnlyPrivacy } from './localOnlyPrivacy'
import { runPostHydrationServices } from './postHydration'
import { migrateLegacySecrets, replaceBackupWithSavedSnapshot } from './secrets'
import { reportDesktopStartup } from '@/services/desktopStartupReport'

/**
 * A reader tab never starts the store, so nothing in it can save: it shows why
 * and reloads itself once the writer tab has closed.
 */
const showOtherTabNotice = (): void => {
    const reload = () => globalThis.location.reload()
    renderOtherTabNotice(reload)
    waitForWriterRole(reload)
}

let stopWatchingCacheRestore: (() => void) | undefined

/** A page restored from the back/forward cache may have lost the writer lock: start over. */
const leaveRestoredPage = (): void => {
    // Stopping is synchronous; the promise only reports that a started write is done.
    stopPersistenceForOwnershipLoss().catch(() => undefined)
    // The browser may already have dropped the lock; drop the hold too, so the
    // page no longer counts as the writer (holdsWriterRole) until the reload.
    releaseWriterRole()
    globalThis.location.reload()
}

/** @returns whether this tab may go on to start the app. */
const takeWriterRole = async (): Promise<boolean> => {
    const role = await claimWriterRole()
    if (role === 'reader') {
        await i18nPromise
        showOtherTabNotice()
        return false
    }
    if (role === 'writer') stopWatchingCacheRestore = watchForCacheRestore(leaveRestoredPage)
    return true
}

let staleSnapshotHandled = false
/** Why a save was refused, for the desktop startup report: the notice shown says the same. */
let refusalOutcome: 'stale' | 'unverified' | undefined

/**
 * Stop saving, give the role up so the next page can take it, and show
 * `renderNotice` with a reload instead of data that may not be the saved one.
 */
const stopAsStale = (renderNotice: (reload: () => void) => void): void => {
    if (staleSnapshotHandled) return
    staleSnapshotHandled = true
    stopWatchingCacheRestore?.()
    stopPersistenceForOwnershipLoss().catch(() => undefined)
    releaseWriterRole()
    renderNotice(() => globalThis.location.reload())
}

/**
 * The start ends here, by design, for saved data it must not touch: nothing in this page may
 * save over it. A newer build's snapshot (#666) and a store this runtime cannot open (GH #987,
 * not a first run) each get their notice and their own report outcome; the second one's report
 * carries the store's error class name, never a message. False for any other error.
 */
const stopForSavedDataError = (error: unknown): boolean => {
    if (isNewerSnapshotError(error)) {
        stopAsStale(renderNewerSnapshotNotice)
        void reportDesktopStartup('newer-snapshot')
        return true
    }
    if (isUnreadableStorageError(error)) {
        stopAsStale(renderUnreadableStorageNotice)
        void reportDesktopStartup('storage-unreadable', error.storeError)
        return true
    }
    return false
}

/** A save was refused because another tab saved newer data: this page is out of date. */
const handleStaleSnapshot = (): void => {
    refusalOutcome ??= 'stale'
    stopAsStale(renderStaleTabNotice)
}

/** A save was refused, or would be, because this page cannot check for other tabs' saves. */
const handleUnverifiedSnapshot = (): void => {
    refusalOutcome ??= 'unverified'
    stopAsStale(renderUnverifiedTabNotice)
}

/** A save failed (storage full, IndexedDB error): say so, the changes are only in memory. */
const notifySaveFailure = (): void => {
    void Promise.all([import('@/i18n'), import('@/stores/useUIStore')]).then(
        ([{ getT }, { getUISnapshot }]) => {
            getUISnapshot().addNotification({ message: getT()('common.saveFailed'), type: 'error' })
        },
    )
}

/** This start put saved data aside that it could not load (#666): say where it is. */
const notifySetAside = async (): Promise<void> => {
    try {
        const [{ getT }, { getUISnapshot }] = await Promise.all([
            import('@/i18n'),
            import('@/stores/useUIStore'),
        ])
        getUISnapshot().addNotification({ message: getT()('common.dataSetAside'), type: 'error' })
    } catch (error) {
        console.error('[Persistence] Could not show the set-aside notice:', error)
    }
}

/** A prior session ended after an observed save failure; the loaded snapshot is older. */
const notifyPreviousSaveFailure = async (): Promise<boolean> => {
    try {
        const [{ getT }, { getUISnapshot }] = await Promise.all([
            import('@/i18n'),
            import('@/stores/useUIStore'),
        ])
        getUISnapshot().addNotification({
            message: getT()('common.previousSaveFailed'),
            type: 'error',
        })
        return true
    } catch (error) {
        console.error('[Persistence] Could not show the previous-save warning:', error)
        return false
    }
}

const handleRefusedSave = (refusal: Error): void => {
    if (refusal instanceof UnverifiedSnapshotError) handleUnverifiedSnapshot()
    else handleStaleSnapshot()
}

/**
 * A page that could not read or store the revision has no check against other
 * tabs' saves; only the writer lock can stand in for it. Without that lock (no
 * Web Locks, or the request failed) the page stops here, before the first edit,
 * rather than at its first save, which would lose that edit. (GH #669)
 * @returns whether the page may go on.
 */
const mayStartSaving = (): boolean => {
    if (isRevisionChecked() || holdsWriterRole()) return true
    handleUnverifiedSnapshot()
    return false
}

// A page that was refused as stale is only a notice now: no service starts on it,
// but the saved Local-Only setting still applies to the code already loaded.
const runServicesUnlessStale = async (
    store: AppStore,
    flushPersistedState: FlushPersistedState,
    onLocaleReady?: () => void | Promise<void>,
): Promise<void> => {
    if (staleSnapshotHandled) {
        await applyLocalOnlyPrivacy(store)
        return
    }
    await runPostHydrationServices(store, flushPersistedState, onLocaleReady)
}

const moveLegacySecrets = async (store: AppStore): Promise<boolean> => {
    try {
        return await migrateLegacySecrets(store)
    } catch (migrationError) {
        console.error('[Secrets] Legacy key migration failed, retrying next start:', migrationError)
        return false
    }
}

const startCrdtLayer = async (store: AppStore): Promise<void> => {
    try {
        await initializeCrdtLayer(store)
    } catch (crdtError) {
        console.error('[CRDT] Initialization failed, continuing without sync:', crdtError)
    }
}

// A moved key is gone from Redux but still in the stored snapshot and its
// startup backup: rewrite both now rather than at the next state change or
// start (#711 review).
const saveAfterSecretsMoved = async (flushPersistedState: FlushPersistedState): Promise<void> => {
    if (!(await flushPersistedState())) return
    try {
        await replaceBackupWithSavedSnapshot()
    } catch (backupError) {
        console.error('[Secrets] Could not refresh the startup backup:', backupError)
    }
}

// Stop saving before the role is handed on: a failure after the save was set up
// leaves its subscription and timers running, and they would overwrite the next
// writer's edits with this tab's stale state.
const showStartupError = async (error: unknown): Promise<void> => {
    console.error('Failed to initialize the application:', error)
    // The error page keeps its safe-recovery button if it comes back from the cache.
    stopWatchingCacheRestore?.()
    await stopPersistenceForOwnershipLoss()
    releaseWriterRole()
    renderError(
        error instanceof Error ? error : new Error('An unknown error occurred during startup.'),
    )
}

export const mountHydratedApp = async (): Promise<void> => {
    staleSnapshotHandled = false
    refusalOutcome = undefined
    setStaleSnapshotHandler(handleStaleSnapshot)
    setUncheckedWritePermit(holdsWriterRole)
    try {
        if (!(await takeWriterRole())) {
            void reportDesktopStartup('reader')
            return
        }
        activatePersistenceFailureTab(getPersistenceFailureMarkerTabId())

        registerRecoveryListeners()

        await i18nPromise

        const { hydratedStore } = await hydrateApplicationStores()
        if (!mayStartSaving()) {
            void reportDesktopStartup('unverified')
            return
        }
        const previousSaveFailures = getPendingSnapshotSaveFailureMarkers()
        const unpresentedSaveFailures = previousSaveFailures.filter(
            ({ warningState }) => warningState === 'unpresented',
        )
        const secretsMoved = await moveLegacySecrets(hydratedStore)
        await startCrdtLayer(hydratedStore)

        const flushPersistedState = setupPersistedStateSync(
            hydratedStore,
            handleRefusedSave,
            notifySaveFailure,
            previousSaveFailures,
        )
        if (secretsMoved) await saveAfterSecretsMoved(flushPersistedState)
        await runServicesUnlessStale(hydratedStore, flushPersistedState, async () => {
            // Post-hydration restores the saved language before translating this warning.
            if (staleSnapshotHandled) return
            if (takeSetAsideNotice()) await notifySetAside()
            if (unpresentedSaveFailures.length === 0) return

            const currentMarkers = getPendingSnapshotSaveFailureMarkers()
            const stillUnpresented = unpresentedSaveFailures.filter((observed) =>
                currentMarkers.some(
                    (current) =>
                        current.tabId === observed.tabId &&
                        current.token === observed.token &&
                        current.warningState === 'unpresented',
                ),
            )
            if (stillUnpresented.length === 0) return

            if (await notifyPreviousSaveFailure()) {
                stillUnpresented.forEach((marker) => markSnapshotSaveFailurePresented(marker))
            }
        })
        // Read once the start's own writes have settled: a refused one makes it stale.
        void reportDesktopStartup(
            () => refusalOutcome ?? (staleSnapshotHandled ? 'stale' : 'started'),
        )
    } catch (error) {
        if (stopForSavedDataError(error)) return
        await showStartupError(error)
        void reportDesktopStartup('error', error)
    }
}
