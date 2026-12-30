import { PlantStage, AdvancedFilterState } from '@/types'

// --- APP ---
export const APP_VERSION = 6
export const CURRENT_STRAIN_DATA_VERSION = 9

// --- FEATURE AVAILABILITY ---
/**
 * GitHub Gist cloud sync is disabled: `syncService`'s push/pull never send an
 * Authorization header (unauthenticated create/update calls fail), and the
 * production CSP does not allow `api.github.com`, so every push/pull fails
 * immediately in every environment. Flip back to `false` only once both are
 * fixed -- see docs/AUDIT_REMEDIATION_PLAN.md for the tracked redesign.
 */
export const CLOUD_SYNC_DISABLED = true

/**
 * Anonymous Gist share calls `api.github.com`, which production `connect-src`
 * does not allow. The panel stays visible and disabled. Do not widen CSP to
 * turn this back on.
 */
export const COMMUNITY_SHARE_DISABLED = true

/**
 * Otreeba, Cannlytics, The Cannabis API, and the other enrichment hosts in
 * the provider registry are not in production `connect-src`. Local catalog
 * lookup and the allowlisted AI fallback stay on. Do not widen CSP to turn
 * this back on.
 */
export const EXTERNAL_STRAIN_LOOKUPS_DISABLED = true

/**
 * Cansativa's Azure gateway is not in production `connect-src`. Inventory,
 * menu, partner, and postal-code calls stay off. Do not widen CSP to turn
 * this back on.
 */
export const CANSATIVA_LOOKUP_DISABLED = true

/**
 * Per-slice schema versions. Bump a slice version whenever its persisted shape
 * changes so the migration system can detect stale data and auto-reset that
 * specific slice without nuking the entire store.
 */
// --- MULTI-GROW ---
/** Legal limit: max 3 concurrent grows (CanG -- German Cannabis Act) */
export const MAX_GROWS = 3
/**
 * Legal limit: max 3 simultaneous living plants across ALL grows.
 * KCanG Section 9 (1) Nr. 1 -- NEVER increase without legal review.
 */
export const MAX_PLANTS_CANG = 3
export const DEFAULT_GROW_ID = 'default-grow'
export const DEFAULT_GROW_NAME = 'Mein Grow'

export const GROW_COLORS = [
    '#22c55e', // green
    '#a855f7', // purple
    '#3b82f6', // blue
    '#f97316', // orange
    '#ef4444', // red
    '#14b8a6', // teal
] as const

export const SLICE_SCHEMA_VERSIONS = {
    settings: 2,
    simulation: 3,
    grows: 1,
    genealogy: 3, // kept in sync with GENEALOGY_STATE_VERSION
    sandbox: 1,
    userStrains: 1,
    favorites: 1,
    notes: 1,
    archives: 1,
    savedItems: 1,
    knowledge: 1,
    breeding: 1,
    ui: 1,
} as const

export type VersionedSliceName = keyof typeof SLICE_SCHEMA_VERSIONS
export const APP_METADATA = {
    name: 'CannaGuide 2025 - Cannabis Grow Guide with Gemini',
    description:
        'Your AI-powered digital companion for the entire cannabis cultivation cycle. Track plants, explore 776+ strains, get AI equipment advice, and master your grow with an interactive guide.',
    prompt: '',
    requestFramePermissions: ['camera', 'microphone'],
}

// --- STORAGE KEYS ---
export const STORAGE_PREFIX = 'cannaguide-2025-'
export const PWA_INSTALLED_KEY = 'cannaGuidePwaInstalled'
/** OpenRouter's public model catalog, kept for an hour (services/ai/openRouterModelsService.ts). */
export const OPENROUTER_MODEL_CATALOG_KEY = 'cannaguide-openrouter-model-catalog'
export const REDUX_STATE_KEY = 'cannaguide-redux-storage'
/** Copy of the stored snapshot taken at every start, before migration (stores/store.ts). */
export const REDUX_STATE_BACKUP_KEY = `${REDUX_STATE_KEY}-backup`
/**
 * First snapshot that could not be hydrated, kept before the primary is removed
 * and never replaced by a later one (services/snapshotQuarantine.ts, #666).
 */
export const REDUX_STATE_QUARANTINE_KEY = `${REDUX_STATE_KEY}-quarantine`
/**
 * The snapshot as it was before the last schema upgrade, without credentials. Stored
 * together with the first save after the upgrade and replaced only by the next one
 * (services/migration/preUpgradeCopy.ts, #1073).
 */
export const REDUX_STATE_PRE_UPGRADE_KEY = `${REDUX_STATE_KEY}-pre-upgrade`
/**
 * Token that changes with every saved snapshot. A tab saves only while the stored
 * token is still the one it loaded or wrote last (stores/snapshotRevision.ts, #669).
 */
export const REDUX_STATE_REVISION_KEY = `${REDUX_STATE_KEY}-revision`
/** Snapshot kept while safe recovery restores the backup (bootstrap/recovery.ts). */
export const REDUX_STATE_ROLLBACK_KEY = `${REDUX_STATE_KEY}-recovery-rollback`
export const STRAIN_DATA_VERSION_KEY = 'strainDataVersion'
export const GEMINI_API_KEY_STORAGE_KEY = 'geminiApiKey'
/** Encrypted ElevenLabs key; never part of the Redux settings snapshot (#654). */
export const CLOUD_TTS_API_KEY_STORAGE_KEY = 'cloudTtsApiKey'
/** Encrypted Picovoice access key; never part of the Redux settings snapshot (#709). */
export const PORCUPINE_ACCESS_KEY_STORAGE_KEY = 'porcupineAccessKey'

// --- DATABASE ---
export const DB_NAME = 'CannaGuideDB'
export const DB_VERSION = 5

// DB Store Names
export const STRAINS_STORE = 'strains'
export const IMAGES_STORE = 'images'
export const METADATA_STORE = 'metadata'
export const STRAIN_SEARCH_INDEX_STORE = 'strain_search_index'
export const OFFLINE_ACTIONS_STORE = 'offline_actions'
export const CALCULATOR_HISTORY_STORE = 'calculator_history'

// DB Index Names for STRAINS_STORE
export const STRAIN_INDEX_TYPE = 'by_type'
export const STRAIN_INDEX_THC = 'by_thc'
export const STRAIN_INDEX_CBD = 'by_cbd'
export const STRAIN_INDEX_FLOWERING = 'by_floweringTime'

// --- UI ---
export const ITEMS_PER_PAGE = 25
export const MOBILE_BOTTOM_NAV_SAFE_OFFSET = 112

// --- GENEALOGY ---
/** Bump whenever GenealogyState shape changes. Shared by slice + migrationLogic. */
export const GENEALOGY_STATE_VERSION = 3
export const GENEALOGY_NODE_SIZE = { width: 220, height: 100 }
export const GENEALOGY_NODE_SEPARATION = { x: 40, y: 20 }

// --- IMAGES ---
export const IMAGE_MAX_WIDTH = 1280
export const IMAGE_MAX_HEIGHT = 1280
export const IMAGE_JPEG_QUALITY = 0.8

// --- VOICE (v1.8 CannaVoice Pro) ---
/** Safe built-in Porcupine wake-word keywords (no brand names). */
export const PORCUPINE_BUILTIN_KEYWORDS = [
    'ALEXA',
    'AMERICANO',
    'BLUEBERRY',
    'BUMBLEBEE',
    'COMPUTER',
    'GRAPEFRUIT',
    'GRASSHOPPER',
    'JARVIS',
    'PICOVOICE',
    'PORCUPINE',
    'TERMINATOR',
] as const

/** Max voice analytics events in ring buffer. */
export const VOICE_ANALYTICS_MAX_EVENTS = 500
/** Auto-prune voice analytics events older than N days. */
export const VOICE_ANALYTICS_RETENTION_DAYS = 30
/** Max characters per Cloud TTS request. */
export const CLOUD_TTS_MAX_CHARS = 5000
/** Cloud TTS fetch timeout (ms). */
export const CLOUD_TTS_TIMEOUT_MS = 10000
/** Cloud TTS rate limit (requests per minute). */
export const CLOUD_TTS_RATE_LIMIT = 5
/** speakNatural pause insertion hints (ms). */
export const SPEAK_NATURAL_PAUSE_MS = {
    sentence: 400,
    comma: 200,
    list: 150,
} as const

// --- FILTERS ---
export const INITIAL_ADVANCED_FILTERS: AdvancedFilterState = {
    thcRange: [0, 35],
    cbdRange: [0, 20],
    floweringRange: [4, 20],
    selectedDifficulties: [],
    selectedYields: [],
    selectedHeights: [],
    selectedAromas: [],
    selectedTerpenes: [],
}

// --- SIMULATION ---
export const SIM_PAR_PER_WATT_LED = 2.5 // µmol/s/W (Photosynthetically Active Radiation)
export const SIM_LIGHT_EXTINCTION_COEFFICIENT_K = 0.7 // For Beer-Lambert law
export const SIM_BIOMASS_CONVERSION_EFFICIENCY = 0.5 // g biomass per g nutrients (abstract)
export const SIM_SECONDS_PER_DAY = 86400

export const STAGES_ORDER: PlantStage[] = [
    PlantStage.Seed,
    PlantStage.Germination,
    PlantStage.Seedling,
    PlantStage.Vegetative,
    PlantStage.Flowering,
    PlantStage.Harvest,
    PlantStage.Drying,
    PlantStage.Curing,
    PlantStage.Finished,
]
