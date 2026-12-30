import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit'
import { AppSettings, View } from '@/types'
import { indexedDBStorage } from '../indexedDBStorage'
import { RootState } from '../store'
import {
    APP_VERSION,
    GEMINI_API_KEY_STORAGE_KEY,
    REDUX_STATE_BACKUP_KEY,
    REDUX_STATE_PRE_UPGRADE_KEY,
    REDUX_STATE_QUARANTINE_KEY,
    REDUX_STATE_ROLLBACK_KEY,
    VersionedSliceName,
} from '@/constants'
import {
    clearOpenRouterModelCache,
    clearOpenRouterPreferences,
} from '@/services/ai/openRouterModelsService'
import { aiProviderService } from '@/services/aiProviderService'
import { cloudTtsKeyService } from '@/services/cloudTtsKeyService'
import { porcupineKeyService } from '@/services/porcupineKeyService'
import { stopPersistenceForOwnershipLoss } from '@/bootstrap/persistenceCoordinator'
import {
    removePrimaryPersistedSnapshot,
    updatePrimaryPersistedSnapshot,
} from '@/services/persistedStateService'
import { clearAllSnapshotSaveFailures } from '@/services/persistenceFailureMarker'
import { removeAiHistoryFromPreUpgradeCopy } from '@/services/migration/preUpgradeCopy'

export const simulationProfilePresets: Record<
    AppSettings['simulation']['simulationProfile'],
    Pick<
        AppSettings['simulation'],
        | 'pestPressure'
        | 'nutrientSensitivity'
        | 'environmentalStability'
        | 'leafTemperatureOffset'
        | 'lightExtinctionCoefficient'
        | 'nutrientConversionEfficiency'
        | 'stomataSensitivity'
    >
> = {
    beginner: {
        pestPressure: 0.04,
        nutrientSensitivity: 0.85,
        environmentalStability: 0.97,
        leafTemperatureOffset: -2.5,
        lightExtinctionCoefficient: 0.58,
        nutrientConversionEfficiency: 0.62,
        stomataSensitivity: 0.82,
    },
    intermediate: {
        pestPressure: 0.1,
        nutrientSensitivity: 1.0,
        environmentalStability: 0.9,
        leafTemperatureOffset: -2,
        lightExtinctionCoefficient: 0.7,
        nutrientConversionEfficiency: 0.5,
        stomataSensitivity: 1.0,
    },
    expert: {
        pestPressure: 0.18,
        nutrientSensitivity: 1.15,
        environmentalStability: 0.82,
        leafTemperatureOffset: -1.5,
        lightExtinctionCoefficient: 0.78,
        nutrientConversionEfficiency: 0.44,
        stomataSensitivity: 1.16,
    },
}

export const defaultSettings: AppSettings = {
    version: 5,
    onboardingCompleted: false,
    onboardingCompletedAt: null,
    aiMode: 'hybrid',

    general: {
        language: 'en',
        theme: 'midnight',
        fontSize: 'base',
        defaultView: View.Plants,
        uiDensity: 'comfortable',
        dyslexiaFont: false,
        reducedMotion: false,
        highContrastMode: false,
        colorblindMode: 'none',
        growGoal: null,
        defaultSpaceSize: null,
        defaultBudget: null,
    },

    voiceControl: {
        enabled: true,
        hotwordEnabled: false,
        confirmationSound: true,
        continuousListening: false,
        wakeWordEngine: 'regex',
        porcupineAccessKey: null,
        porcupineKeyword: 'COMPUTER',
        voiceWorkerEnabled: false,
        voiceAnalyticsEnabled: false,
    },

    tts: {
        enabled: false,
        voiceName: null,
        rate: 1,
        pitch: 1,
        volume: 1,
        highlightSpeakingText: true,
        cloudTtsEnabled: false,
        cloudTtsProvider: 'elevenlabs',
        cloudTtsApiKey: null,
    },

    strainsView: {
        defaultSortKey: 'name',
        defaultSortDirection: 'asc',
        defaultViewMode: 'list',
        strainsPerPage: 25,
        visibleColumns: ['type', 'thc', 'cbd', 'floweringTime'],
        prioritizeUserStrains: true,
        genealogyDefaultDepth: 2,
        genealogyDefaultLayout: 'horizontal',
        aiTipsDefaultFocus: 'overall',
        aiTipsDefaultExperience: 'advanced',
    },

    plantsView: {
        showArchived: true,
        autoGenerateTasks: true,
    },

    simulation: {
        autoJournaling: {
            logStageChanges: true,
            logProblems: true,
            logTasks: true,
        },
        simulationProfile: 'intermediate',
        // General behavior
        pestPressure: 0.1,
        nutrientSensitivity: 1.0,
        environmentalStability: 0.9,
        // Expert physics
        leafTemperatureOffset: -2,
        lightExtinctionCoefficient: 0.7,
        nutrientConversionEfficiency: 0.5,
        stomataSensitivity: 1.0,
        altitudeM: 0,
    },

    notifications: {
        enabled: false,
        userOptedIn: false,
        stageChange: true,
        problemDetected: true,
        harvestReady: true,
        newTask: true,
        lowWaterWarning: true,
        phDriftWarning: true,
        quietHours: {
            enabled: false,
            start: '22:00',
            end: '08:00',
        },
    },

    defaults: {
        growSetup: {
            lightType: 'LED',
            lightWattage: 150,
            lightHours: 18,
            dynamicLighting: false,
            ventilation: 'medium',
            hasCirculationFan: true,
            potSize: 15,
            potType: 'Fabric',
            medium: 'Soil',
        },
        journalNotes: {
            watering: '',
            feeding: '',
        },
    },

    localAi: {
        forceWasm: false,
        enableWebGpu: true,
        preferredTextModel: 'auto',
        selectedLlmModelId: 'auto',
        enableSemanticRag: true,
        enableSentimentAnalysis: true,
        enableSummarization: true,
        enableQueryClassification: true,
        enablePersistentCache: true,
        enableTelemetry: true,
        maxInferenceCacheSize: 256,
        inferenceTimeoutMs: 60000,
        quantizationLevel: 'auto',
        ecoMode: false,
        ecoModeForced: false,
        // Opt-in: see the doc comment on AppSettings.localAi.autoPreloadOnStartup.
        autoPreloadOnStartup: false,
    },

    data: {
        autoBackup: 'weekly',
        persistenceIntervalMs: 1500,
        cloudSync: {
            enabled: false,
            provider: 'none',
            gistId: null,
            lastSyncAt: null,
            encryptionKeyBase64: null,
        },
    },

    privacy: {
        requirePinOnLaunch: false,
        pin: null,
        clearAiHistoryOnExit: false,
        localOnlyMode: false,
        webSpeechConsentVersion: null,
    },
}

export interface SettingsState {
    settings: AppSettings
    version: number
}

const initialState: SettingsState = {
    settings: defaultSettings,
    version: APP_VERSION,
}

// Async thunks for data management
export const exportAllData = createAsyncThunk<void, void, { state: RootState }>(
    'settings/exportAllData',
    async (_, { getState }) => {
        const state = getState()
        // The persisted snapshot format, so the file can be imported again (the
        // whole Redux state has no top-level version and was always refused).
        // Read-only: no journal is trimmed and no archive is written, unlike a
        // save. Credentials, the app PIN and the sync key stay out of the file.
        const [{ buildPersistedSnapshot, redactForExport }, { stripSimulationDerivedData }] =
            await Promise.all([
                import('@/services/persistedSnapshotFormat'),
                import('@/services/db/types'),
            ])
        const snapshot = buildPersistedSnapshot(state, stripSimulationDerivedData(state.simulation))
        const stateToSave = JSON.stringify(redactForExport(snapshot), null, 2)
        const blob = new Blob([stateToSave], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `cannaguide_backup_${new Date().toISOString().slice(0, 10)}.json`
        document.body.appendChild(a)
        a.click()

        // Cleanup
        setTimeout(() => {
            a.remove()
            URL.revokeObjectURL(url)
        }, 100)
    },
)

export const resetAllData = createAsyncThunk<void>('settings/resetAllData', async () => {
    const stateRemoved = await removePrimaryPersistedSnapshot()
    if (!stateRemoved) throw new Error('State reset was blocked by safe recovery.')
    // The startup and recovery copies hold the same data -- including a legacy
    // plaintext key still waiting to migrate -- so they go too (#711 review).
    // So does the quarantined copy of a snapshot that could not be hydrated (#666):
    // "reset all data" must not leave the user's old data behind.
    await indexedDBStorage.removeItem(REDUX_STATE_BACKUP_KEY)
    await indexedDBStorage.removeItem(REDUX_STATE_ROLLBACK_KEY)
    await indexedDBStorage.removeItem(REDUX_STATE_QUARANTINE_KEY)
    await indexedDBStorage.removeItem(REDUX_STATE_PRE_UPGRADE_KEY)
    await indexedDBStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY)
    // Also drops a catalog that is still loading: it would be stored after the reset.
    await clearOpenRouterModelCache()
    clearOpenRouterPreferences()
    await aiProviderService.clearAllProviderApiKeys()
    await cloudTtsKeyService.clearApiKey()
    await porcupineKeyService.clearApiKey()
    // Without this the pagehide save of the reload could write the old state back.
    await stopPersistenceForOwnershipLoss()
    clearAllSnapshotSaveFailures()
    // The page reload will effectively reset the store to its initial state
    window.location.reload()
})

/**
 * Resets a single slice to its initial state by removing the persisted key
 * from the IndexedDB snapshot and reloading. This allows users to recover
 * from corrupt slice data without losing everything.
 */
export const resetSliceData = createAsyncThunk<void, VersionedSliceName>(
    'settings/resetSliceData',
    async (sliceName) => {
        // First, so that a failure leaves the saved data as it was.
        if (sliceName === 'archives') await removeAiHistoryFromPreUpgradeCopy()
        const stateUpdated = await updatePrimaryPersistedSnapshot((state) => {
            delete state[sliceName]
        })
        if (!stateUpdated) throw new Error('Slice reset was blocked by safe recovery.')
        // Without this the pagehide save of the reload could write the slice back.
        await stopPersistenceForOwnershipLoss()
        window.location.reload()
    },
)

const settingsSlice = createSlice({
    name: 'settings',
    initialState,
    reducers: {
        setSettingsState: (_state, action: PayloadAction<SettingsState>) => {
            return action.payload
        },
        setSetting: (state, action: PayloadAction<{ path: string; value: unknown }>) => {
            const { path, value } = action.payload
            if (path === 'simulation.simulationProfile' && typeof value === 'string') {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- guarded by string check above
                const nextProfile = value as AppSettings['simulation']['simulationProfile']
                const preset = simulationProfilePresets[nextProfile]
                if (!preset) return

                state.settings.simulation.simulationProfile = nextProfile
                Object.assign(state.settings.simulation, preset)
                return
            }

            const keys = path.split('.')
            // Guard against prototype pollution via crafted paths
            if (keys.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype'))
                return
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- dynamic path traversal
            let current: Record<string, unknown> = state.settings as unknown as Record<
                string,
                unknown
            >
            for (let i = 0; i < keys.length - 1; i++) {
                const k = keys[i]
                if (!k || !Object.prototype.hasOwnProperty.call(current, k)) return
                // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- dynamic path traversal
                current = current[k] as Record<string, unknown>
            }
            const lastKey = keys[keys.length - 1]
            if (lastKey) {
                // Bounds-clamp Local AI numeric settings to prevent invalid values
                if (path === 'localAi.inferenceTimeoutMs' && typeof value === 'number') {
                    current[lastKey] = Math.max(5000, Math.min(120000, value))
                } else if (path === 'localAi.maxInferenceCacheSize' && typeof value === 'number') {
                    current[lastKey] = Math.max(16, Math.min(1024, value))
                } else {
                    current[lastKey] = value
                }
            }
        },
        toggleSetting: (state, action: PayloadAction<{ path: string }>) => {
            const { path } = action.payload
            const keys = path.split('.')
            if (keys.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype'))
                return
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- dynamic path traversal
            let current: Record<string, unknown> = state.settings as unknown as Record<
                string,
                unknown
            >
            for (let i = 0; i < keys.length - 1; i++) {
                const k = keys[i]
                if (!k || !Object.prototype.hasOwnProperty.call(current, k)) return
                // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- dynamic path traversal
                current = current[k] as Record<string, unknown>
            }
            const finalKey = keys[keys.length - 1]
            if (finalKey) current[finalKey] = !current[finalKey]
        },
        setLlmModel: (state, action: PayloadAction<string>) => {
            state.settings.localAi.selectedLlmModelId = action.payload
        },
        setLlmModelAuto: (state) => {
            state.settings.localAi.selectedLlmModelId = 'auto'
        },
    },
})

export const { setSettingsState, setSetting, toggleSetting, setLlmModel, setLlmModelAuto } =
    settingsSlice.actions

export default settingsSlice.reducer
