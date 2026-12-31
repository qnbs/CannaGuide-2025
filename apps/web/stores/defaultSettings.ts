/**
 * The settings of a new installation, as data only.
 *
 * The migrations need them to fill gaps in stored settings, and the settings slice needs the
 * migrations to read what is stored. While the defaults lived in the slice, both sides imported
 * each other, so which of them was ready first depended on who was loaded first.
 */
import { type AppSettings, View } from '@/types'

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
