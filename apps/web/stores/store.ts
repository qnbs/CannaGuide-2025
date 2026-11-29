import { configureStore, combineReducers } from '@reduxjs/toolkit'
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux'
import type { ForkedTask } from '@reduxjs/toolkit'

import simulationReducer from './slices/simulationSlice'
import settingsReducer from './slices/settingsSlice'
import userStrainsReducer from './slices/userStrainsSlice'
import favoritesReducer from './slices/favoritesSlice'
import notesReducer from './slices/notesSlice'
import archivesReducer from './slices/archivesSlice'
import savedItemsReducer from './slices/savedItemsSlice'
import knowledgeReducer from './slices/knowledgeSlice'
import breedingReducer from './slices/breedingSlice'
import sandboxReducer from './slices/sandboxSlice'
import genealogyReducer from './slices/genealogySlice'
import nutrientPlannerReducer from './slices/nutrientPlannerSlice'
import workerMetricsReducer from './slices/workerMetricsSlice'
import hydroReducer from './slices/hydroSlice'
import growsReducer from './slices/growsSlice'
import metricsReducer from './slices/metricsSlice'
import growPlannerReducer from './slices/growPlannerSlice'
import diagnosisHistoryReducer from './slices/diagnosisHistorySlice'
import problemTrackerReducer from './slices/problemTrackerSlice'
import { geminiApi } from './api'
import {
    listenerMiddleware,
    initFilterUrlSync,
    initOnboardingSubscription,
} from './listenerMiddleware'
import { voiceOrchestratorService } from '@/services/voiceOrchestratorService'
import { indexedDBStorage } from './indexedDBStorage'
import {
    getRememberedSnapshotRevision,
    isSnapshotRevisionFromWriter,
    rememberStoredRevision,
    setItemIfSnapshotUnchanged,
} from './snapshotRevision'
import { parseAndMigratePersistedSnapshot } from '@/services/migration/persistedSnapshot'
import {
    clearPendingAiHistoryClear,
    clearArchivedAiResponsesFromSnapshot,
    getAiHistoryClearMarker,
    getAiHistoryClearPhaseForMarker,
    getAiHistoryClearRequestRevision,
    getAiHistoryClearWriterId,
    isAiHistoryClearOptOutForCurrentRequest,
    markAiHistoryRecoveryPending,
    hasNoArchivedAiResponses,
} from '@/services/aiHistoryRetention'
import type { AiHistoryClearPhase } from '@/services/aiHistoryRetention'
import {
    isNewerSnapshotError,
    isNewerThanThisBuild,
    isSnapshotNewerThan,
} from '@/services/migration/newerSnapshot'
import { REDUX_STATE_BACKUP_KEY, REDUX_STATE_KEY, REDUX_STATE_REVISION_KEY } from '@/constants'
import { getUISnapshot, initialUIState } from './useUIStore'
import { initUIStateBridgeFull } from '../services/uiStateBridge'
import type { UIState } from './useUIStore'
import { tryRepairPrimaryPersistedSnapshot } from '@/services/persistedStateService'
import {
    discardUnreadablePrimarySnapshot,
    quarantineUnreadableSnapshot,
} from '@/services/snapshotQuarantine'

const rootReducer = combineReducers({
    simulation: simulationReducer,
    settings: settingsReducer,
    userStrains: userStrainsReducer,
    favorites: favoritesReducer,
    notes: notesReducer,
    archives: archivesReducer,
    savedItems: savedItemsReducer,
    knowledge: knowledgeReducer,
    breeding: breedingReducer,
    sandbox: sandboxReducer,
    genealogy: genealogyReducer,
    nutrientPlanner: nutrientPlannerReducer,
    hydro: hydroReducer,
    grows: growsReducer,
    metrics: metricsReducer, // Persisted -- plant metrics readings (all kept, GH #814)
    growPlanner: growPlannerReducer, // Persisted -- planner tasks (FIFO 500)
    diagnosisHistory: diagnosisHistoryReducer, // Persisted -- diagnosis records (FIFO 100/plant)
    problemTracker: problemTrackerReducer, // Persisted -- plant issues (FIFO 200)
    // Runtime-only -- excluded from stateToSave in indexedDBStorage
    workerMetrics: workerMetricsReducer,
    [geminiApi.reducerPath]: geminiApi.reducer,
})

// RTK's GetDefaultMiddleware callback has optional properties incompatible
// with exactOptionalPropertyTypes (TS2719). This is a known upstream RTK issue.
const makeStore = (preloadedState?: Partial<RootState>) =>
    configureStore({
        reducer: rootReducer,
        ...(preloadedState !== undefined && { preloadedState }),
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                serializableCheck: {
                    ignoredPaths: ['geminiApi', 'workerMetrics'],
                },
            })
                .concat(geminiApi.middleware)
                .prepend(listenerMiddleware.middleware),
    })

export type RootState = ReturnType<typeof rootReducer>
export type AppStore = ReturnType<typeof makeStore>
export type AppDispatch = AppStore['dispatch']
export type { ForkedTask }

export const useAppDispatch: () => AppDispatch = useDispatch
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

/**
 * Create a store synchronously with default (empty) state.
 * Used to render the app shell immediately while IndexedDB hydration runs.
 */
export const createAppStoreSync = (): AppStore => makeStore()

/** The parsed snapshot, or null when it is not JSON. */
const parseOrNull = (snapshot: string): unknown => {
    try {
        return JSON.parse(snapshot) as unknown
    } catch {
        return null
    }
}

/**
 * Keeps the pre-migration bytes of a primary that has migrated as the backup (#666).
 * Copying them before the migration replaced the last good backup with a corrupt or
 * newer primary before anything read it. A backup newer than the primary is the
 * original that an older release without this guard relabelled and saved over: it goes
 * to the quarantine before it is replaced, and stays the backup if that fails.
 */
const refreshStartupBackup = async (snapshot: string): Promise<void> => {
    try {
        const previous = await indexedDBStorage.getItem(REDUX_STATE_BACKUP_KEY)
        const previousState = previous ? parseOrNull(previous) : null
        // Newer than the primary, or newer than this build (CodeRabbit on #871): a
        // primary without `_sliceVersions` cannot show that a backup slice is newer.
        if (
            previous &&
            (isNewerThanThisBuild(previousState) ||
                isSnapshotNewerThan(previousState, parseOrNull(snapshot)))
        ) {
            if ((await quarantineUnreadableSnapshot(previous)) !== 'stored') return
        }
        // Only while the primary is still the one this page read: without Web Locks a
        // second tab may have saved, and its newer data must not lose its backup.
        if (!(await setItemIfSnapshotUnchanged(REDUX_STATE_BACKUP_KEY, snapshot))) {
            console.debug(
                '[Store] Backup not refreshed: the saved data changed since this page read it.',
            )
        }
    } catch (backupErr) {
        console.debug('[Store] Could not save pre-migration backup:', backupErr)
    }
}

type StartupSnapshotSource = 'primary' | 'backup'

const shouldClearArchivesForStartup = (
    phase: AiHistoryClearPhase,
    source: StartupSnapshotSource,
): boolean => phase === 'active' || (phase === 'recovery' && source === 'backup')

const clearActiveArchivesForStartup = (
    state: Partial<RootState>,
    phase: AiHistoryClearPhase,
    source: StartupSnapshotSource,
): Partial<RootState> => {
    if (!shouldClearArchivesForStartup(phase, source)) return state
    state.archives = {
        archivedMentorResponses: [],
        archivedAdvisorResponses: {},
    }
    return state
}

const refreshStartupBackupAfterAiHistoryClear = async (
    persistedString: string,
    phase: AiHistoryClearPhase,
): Promise<void> => {
    if (phase !== 'active') {
        await refreshStartupBackup(persistedString)
        return
    }

    const backupCopy = clearArchivedAiResponsesFromSnapshot(persistedString)
    if (backupCopy.status === 'unrecognized') {
        console.debug(
            '[Store] Startup backup retained because its archive shape could not be verified.',
        )
        return
    }
    await refreshStartupBackup(backupCopy.serialized)
}

/**
 * Where the last `createAppStore()` took its state from: the saved snapshot, the
 * startup backup, or nothing (a first start, or data that could not be read). The
 * desktop startup report sends it, so the runtime smoke test can tell a restart that
 * loaded the first run's data from one that only found it on disk.
 */
export type StartupHydration = 'snapshot' | 'backup' | 'fresh'

let startupHydration: StartupHydration = 'fresh'

export const getStartupHydration = (): StartupHydration => startupHydration

const resolveInitialView = (
    preloadedState: Partial<RootState> | undefined,
    persistedUiState: Partial<UIState> | undefined,
) => preloadedState?.settings?.settings?.general?.defaultView ?? persistedUiState?.lastActiveView

type HydratedStartupSnapshot = {
    state: Partial<RootState>
    uiState: Partial<UIState> | undefined
    phase: AiHistoryClearPhase
}

type AiHistoryClearRequest = {
    phase: AiHistoryClearPhase
    marker: string | null
}

const hasPersistedOptOut = (state: Partial<RootState>): boolean =>
    state.settings?.settings?.privacy?.clearAiHistoryOnExit === false

const isPrimaryPersistedOptOut = (
    state: Partial<RootState>,
    source: StartupSnapshotSource,
): boolean => source === 'primary' && hasPersistedOptOut(state)

const isPersistedOptOutAfterActiveRequest = (
    migrated: Partial<RootState>,
    phase: AiHistoryClearPhase,
    source: StartupSnapshotSource,
    marker: string | null,
): boolean =>
    phase === 'active' &&
    isPrimaryPersistedOptOut(migrated, source) &&
    // Only an explicit opt-out action while this request was pending proves order.
    // A different IndexedDB revision may have been written before pagehide by another tab.
    isAiHistoryClearOptOutForCurrentRequest(marker)

const promoteActiveRequestToRecovery = (marker: string | null): string | null => {
    return marker === null ? null : markAiHistoryRecoveryPending(marker)
}

const hydrateStartupSnapshot = (
    persistedString: string,
    phase: AiHistoryClearPhase,
    source: StartupSnapshotSource,
    marker: string | null,
): HydratedStartupSnapshot => {
    const migrated = parseAndMigratePersistedSnapshot(persistedString) as Partial<RootState> & {
        ui?: Partial<UIState>
    }
    let effectivePhase = phase
    if (isPersistedOptOutAfterActiveRequest(migrated, effectivePhase, source, marker)) {
        if (promoteActiveRequestToRecovery(marker) !== null) effectivePhase = 'recovery'
    }
    const uiState = migrated.ui ? { ...initialUIState, ...migrated.ui } : undefined
    delete (migrated as Record<string, unknown>).ui
    return {
        state: clearActiveArchivesForStartup(migrated, effectivePhase, source),
        uiState,
        phase: effectivePhase,
    }
}

const getActiveClearRevisionState = async (
    requestRevision: string,
    writerId: string | null,
): Promise<'unchanged' | 'same-writer-advance' | 'superseded' | 'unverified'> => {
    try {
        const storedRevision = await indexedDBStorage.getItem(REDUX_STATE_REVISION_KEY)
        if (storedRevision === requestRevision) return 'unchanged'
        if (isSnapshotRevisionFromWriter(storedRevision, writerId)) {
            return 'same-writer-advance'
        }
        if (storedRevision !== getRememberedSnapshotRevision()) return 'unverified'
        return 'superseded'
    } catch {
        return 'unverified'
    }
}

/**
 * An exit marker only applies to the snapshot revision the closing tab saw.
 * Without Web Locks, a newer tab can save after that tab loaded and before its
 * pagehide event; the older tab's later save is refused, but its local marker
 * would otherwise clear the newer snapshot at the next startup.
 */
const validateActiveAiHistoryClearRequest = async (
    persistedString: string,
    request: AiHistoryClearRequest,
): Promise<AiHistoryClearRequest> => {
    let candidate = request
    while (candidate.phase === 'active' && candidate.marker !== null) {
        const { marker } = candidate
        const requestRevision = getAiHistoryClearRequestRevision(marker)
        if (requestRevision === null) return { phase: null, marker }

        const revisionState = await getActiveClearRevisionState(
            requestRevision,
            getAiHistoryClearWriterId(marker),
        )
        if (revisionState === 'unchanged' || revisionState === 'same-writer-advance') {
            return candidate
        }
        if (revisionState === 'unverified') {
            // Without a stable revision read, defer cleanup but retain its retry request.
            return { phase: null, marker }
        }

        let migrated: Partial<RootState>
        try {
            migrated = parseAndMigratePersistedSnapshot(persistedString) as Partial<RootState>
        } catch (error) {
            if (isNewerSnapshotError(error)) throw error
            // A stale marker cannot authorize cleanup when the newer snapshot is unreadable.
            return { phase: null, marker }
        }
        if (
            isPersistedOptOutAfterActiveRequest(migrated, 'active', 'primary', marker) ||
            (migrated.settings?.settings?.privacy?.clearAiHistoryOnExit === true &&
                hasNoArchivedAiResponses(migrated.archives))
        ) {
            return candidate
        }

        // Another tab owns this snapshot. Retire only this stale request, then
        // validate any remaining request before allowing archives to hydrate.
        clearPendingAiHistoryClear(marker)
        const nextMarker = getAiHistoryClearMarker()
        if (nextMarker === marker) return { phase: null, marker }
        candidate = {
            phase: getAiHistoryClearPhaseForMarker(nextMarker),
            marker: nextMarker,
        }
    }
    return candidate
}

type StartupLoadResult = {
    preloadedState: Partial<RootState> | undefined
    persistedUiState: Partial<UIState> | undefined
}

const prepareBackupForRecovery = (
    backupString: string,
    request: AiHistoryClearRequest,
): string | null => {
    if (request.phase === null || request.marker === null) return backupString
    const sanitized = clearArchivedAiResponsesFromSnapshot(backupString)
    return sanitized.status === 'unrecognized' ? null : sanitized.serialized
}

const loadBackupState = async (
    request: AiHistoryClearRequest,
): Promise<HydratedStartupSnapshot | undefined> => {
    try {
        const backupString = await indexedDBStorage.getItem(REDUX_STATE_BACKUP_KEY)
        if (!backupString) return undefined

        const backupForRecovery = prepareBackupForRecovery(backupString, request)
        if (backupForRecovery === null) return undefined

        if (backupForRecovery !== backupString) {
            await indexedDBStorage.setItem(REDUX_STATE_BACKUP_KEY, backupForRecovery)
            if ((await indexedDBStorage.getItem(REDUX_STATE_BACKUP_KEY)) !== backupForRecovery) {
                return undefined
            }
        }

        console.debug('[Store] Attempting recovery from pre-migration backup snapshot.')
        if (!(await tryRepairPrimaryPersistedSnapshot(backupForRecovery))) return undefined
        return hydrateStartupSnapshot(backupForRecovery, request.phase, 'backup', request.marker)
    } catch (backupError) {
        // Newer backups stop startup; unreadable backups leave primary quarantine next.
        if (isNewerSnapshotError(backupError)) throw backupError
        console.debug('[Store] Could not recover state from the backup:', backupError)
        return undefined
    }
}

const recoverFromUnreadablePrimary = async (
    persistedString: string | null | undefined,
    request: AiHistoryClearRequest,
): Promise<StartupLoadResult> => {
    startupHydration = 'fresh'
    if (request.marker !== null && request.phase === null) {
        throw new Error(
            'Cannot restore a backup while an AI archive cleanup request is unverified.',
        )
    }
    const recovered = await loadBackupState(request)
    if (recovered) {
        startupHydration = 'backup'
        return { preloadedState: recovered.state, persistedUiState: recovered.uiState }
    }
    if (request.phase !== null || request.marker !== null) {
        throw new Error(
            'Cannot discard the unreadable primary while saved AI archive cleanup is pending and no safe backup is available.',
        )
    }
    // Preserve the unreadable bytes in quarantine before startup can overwrite them.
    await discardUnreadablePrimarySnapshot(persistedString)
    return { preloadedState: undefined, persistedUiState: undefined }
}

const loadStartupState = async (): Promise<StartupLoadResult> => {
    const marker = getAiHistoryClearMarker()
    let request: AiHistoryClearRequest = {
        phase: getAiHistoryClearPhaseForMarker(marker),
        marker,
    }
    // Read before the snapshot so a concurrent save makes this page's first write stale.
    await rememberStoredRevision()

    let persistedString: string | null | undefined
    try {
        persistedString = await indexedDBStorage.getItem(REDUX_STATE_KEY)
        if (!persistedString) return { preloadedState: undefined, persistedUiState: undefined }

        request = await validateActiveAiHistoryClearRequest(persistedString, request)

        console.debug('[Store] Hydrating state from IndexedDB.')
        const hydrated = hydrateStartupSnapshot(
            persistedString,
            request.phase,
            'primary',
            request.marker,
        )
        request = { ...request, phase: hydrated.phase }
        startupHydration = 'snapshot'
        await refreshStartupBackupAfterAiHistoryClear(persistedString, request.phase)
        return { preloadedState: hydrated.state, persistedUiState: hydrated.uiState }
    } catch (error) {
        if (isNewerSnapshotError(error)) throw error
        console.debug(
            "Could not load or migrate state from IndexedDB, starting fresh. A backup may be available at key '" +
                REDUX_STATE_KEY +
                "-backup'.",
            error,
        )
        return recoverFromUnreadablePrimary(persistedString, request)
    }
}

export const createAppStore = async (): Promise<AppStore> => {
    startupHydration = 'fresh'
    const { preloadedState, persistedUiState } = await loadStartupState()
    const store = makeStore(preloadedState)

    // Wire up Zustand <-> Redux bridges
    initUIStateBridgeFull(() => store.getState(), store.dispatch, store.subscribe)
    initFilterUrlSync()
    voiceOrchestratorService.init(store)
    initOnboardingSubscription(() => store.getState())

    if (persistedUiState) getUISnapshot().hydrateUI(persistedUiState)
    // A user's default view takes priority over the last active view.
    const initialView = resolveInitialView(preloadedState, persistedUiState)
    if (initialView) getUISnapshot().setActiveView(initialView)

    return store
}
