// OpenRouter live model catalog (/api/v1/models), 1 h local cache, favorites,
// and per-task model selection. Blocked before any network call in Local-Only Mode.

import { OPENROUTER_MODEL_CATALOG_KEY } from '@/constants'
import { PROVIDER_CONFIGS, getCloudModelPrice, type CloudModelPrice } from '@cannaguide/ai-core'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { isRecord } from '@/services/ai/openAiAnswer'
import { readOpenRouterFailure } from '@/services/ai/openRouterErrors'
import {
    OPENROUTER_TASK_SLOTS,
    parseOpenRouterModel,
    type OpenRouterCatalogModel,
    type OpenRouterTaskSlot,
} from '@/services/ai/openRouterModelParser'
import { startRequestTimeLimit } from '@/services/ai/requestTimeLimit'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { egressFetch } from '@/services/net/egress'
import { indexedDBStorage } from '@/stores/indexedDBStorage'

export const OPENROUTER_MODELS_ENDPOINT = 'https://openrouter.ai/api/v1/models'
export const OPENROUTER_CATALOG_TTL_MS = 60 * 60 * 1000
export const OPENROUTER_CATALOG_TIMEOUT_MS = 15_000
export const OPENROUTER_DEFAULT_MODEL = PROVIDER_CONFIGS.openrouter.models.text.model
export const OPENROUTER_AUTO_FREE_MODEL = 'openrouter/free'

const OPENROUTER_TASK_MODELS_KEY = 'cg.ai.provider.openrouter.taskModels.v1'
const OPENROUTER_FAVORITES_KEY = 'cg.ai.provider.openrouter.favorites.v1'

interface CatalogCacheEntry {
    fetchedAt: number
    models: OpenRouterCatalogModel[]
}

let catalogGeneration = 0
/** The catalog in memory, so that model and price lookups stay synchronous. */
let catalog: CatalogCacheEntry | null = null
let storedCatalogRead: Promise<void> | null = null

const parseStoredJson = (raw: string | null): unknown => {
    if (!raw) return null
    try {
        return JSON.parse(raw) as unknown
    } catch {
        return null
    }
}

const parseCatalogCacheEntry = (raw: string): CatalogCacheEntry | null => {
    const parsed = parseStoredJson(raw)
    if (!isRecord(parsed)) return null
    if (typeof parsed['fetchedAt'] !== 'number' || !Array.isArray(parsed['models'])) {
        return null
    }
    const models = parsed['models']
        .map(parseOpenRouterModel)
        .filter((item): item is OpenRouterCatalogModel => item !== null)
    return { fetchedAt: parsed['fetchedAt'], models }
}

const readStoredCatalog = async (): Promise<void> => {
    const generation = catalogGeneration
    try {
        const raw = await indexedDBStorage.getItem(OPENROUTER_MODEL_CATALOG_KEY)
        if (generation !== catalogGeneration) return
        // A catalog that was loaded meanwhile is newer than the stored one.
        if (raw) catalog ??= parseCatalogCacheEntry(raw)
    } catch {
        // Read again at the next use.
        storedCatalogRead = null
    }
}

/** Reads the stored catalog into memory, once per page unless that fails. */
export const loadOpenRouterCatalog = (): Promise<void> => {
    storedCatalogRead ??= readStoredCatalog()
    return storedCatalogRead
}

const storeCatalog = async (entry: CatalogCacheEntry): Promise<void> => {
    try {
        await indexedDBStorage.setItem(OPENROUTER_MODEL_CATALOG_KEY, JSON.stringify(entry))
    } catch {
        // Cache persistence is best-effort only.
    }
}

/** A stamp in the future (clock change, edited storage) would never expire: it is stale. */
const isCacheFresh = (entry: CatalogCacheEntry | null): entry is CatalogCacheEntry => {
    if (entry === null) return false
    const age = Date.now() - entry.fetchedAt
    return age >= 0 && age <= OPENROUTER_CATALOG_TTL_MS
}

export const isOpenRouterCatalogCacheFresh = (): boolean => isCacheFresh(catalog)

export const getCachedOpenRouterModels = (): OpenRouterCatalogModel[] => catalog?.models ?? []

export const getCachedOpenRouterModel = (modelId: string): OpenRouterCatalogModel | undefined =>
    getCachedOpenRouterModels().find((model) => model.id === modelId)

export const clearOpenRouterModelCache = async (): Promise<void> => {
    catalogGeneration += 1
    catalog = null
    storedCatalogRead = null
    await indexedDBStorage.removeItem(OPENROUTER_MODEL_CATALOG_KEY)
}

const parseModelsPayload = (body: unknown): OpenRouterCatalogModel[] => {
    if (!isRecord(body) || !Array.isArray(body['data'])) {
        throw new Error('settingsView.openRouter.catalogError')
    }
    const models = body['data']
        .map(parseOpenRouterModel)
        .filter((item): item is OpenRouterCatalogModel => item !== null)
    // An empty list is a fault on the way, and must not replace a good catalog for an hour.
    if (models.length === 0) throw new Error('settingsView.openRouter.catalogError')
    return models
}

const fetchRemoteCatalog = async (
    signal: AbortSignal | undefined,
): Promise<OpenRouterCatalogModel[]> => {
    const limit = startRequestTimeLimit(OPENROUTER_CATALOG_TIMEOUT_MS, signal)
    try {
        const response = await egressFetch(OPENROUTER_MODELS_ENDPOINT, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: limit.signal,
        })
        if (!response.ok) {
            throw await readOpenRouterFailure(response, 'openrouter/models', limit.signal)
        }
        const body: unknown = await response.json().catch(() => null)
        limit.signal.throwIfAborted()
        return parseModelsPayload(body)
    } catch (error) {
        if (limit.expired()) {
            throw new CloudProviderError('timeout', 'openrouter', 'openrouter/models')
        }
        throw error
    } finally {
        limit.stop()
    }
}

export interface FetchOpenRouterModelsOptions {
    forceRefresh?: boolean | undefined
    signal?: AbortSignal | undefined
}

const getFreshCachedModels = async ({
    forceRefresh,
    signal,
}: FetchOpenRouterModelsOptions): Promise<OpenRouterCatalogModel[] | null> => {
    if (forceRefresh) return null
    await loadOpenRouterCatalog()
    signal?.throwIfAborted()
    return isCacheFresh(catalog) ? catalog.models : null
}

/** Load OpenRouter's live model catalog (1 h local cache). Blocked in Local-Only Mode. */
export const fetchOpenRouterModels = async (
    options: FetchOpenRouterModelsOptions = {},
): Promise<OpenRouterCatalogModel[]> => {
    if (isLocalOnlyMode()) {
        throw new Error('settingsView.openRouter.catalogBlockedLocalOnly')
    }
    const cached = await getFreshCachedModels(options)
    if (cached) return cached

    const generation = catalogGeneration
    const models = await fetchRemoteCatalog(options.signal)
    if (generation === catalogGeneration) {
        catalog = { fetchedAt: Date.now(), models }
        void storeCatalog(catalog)
    }
    return models
}

// ---------------------------------------------------------------------------
// Per-task model selection & favorites (non-sensitive preferences)
// ---------------------------------------------------------------------------

const readStoredTaskModelsJson = (): unknown => {
    try {
        return parseStoredJson(localStorage.getItem(OPENROUTER_TASK_MODELS_KEY))
    } catch {
        return null
    }
}

export const getAllOpenRouterTaskModels = (): Partial<Record<OpenRouterTaskSlot, string>> => {
    const parsed = readStoredTaskModelsJson()
    if (!isRecord(parsed)) return {}
    const result: Partial<Record<OpenRouterTaskSlot, string>> = {}
    for (const slot of OPENROUTER_TASK_SLOTS) {
        const value = parsed[slot]
        if (typeof value === 'string' && value.trim().length > 0) {
            result[slot] = value.trim()
        }
    }
    return result
}

export const getSelectedOpenRouterModel = (task: OpenRouterTaskSlot = 'default'): string => {
    const map = getAllOpenRouterTaskModels()
    return map[task] ?? map.default ?? OPENROUTER_DEFAULT_MODEL
}

/** Persist a model selection. Returns false when localStorage write fails. */
export const setSelectedOpenRouterModel = (
    modelId: string,
    task: OpenRouterTaskSlot = 'default',
): boolean => {
    const map = getAllOpenRouterTaskModels()
    const trimmed = modelId.trim()
    if (trimmed.length === 0) {
        delete map[task]
    } else {
        map[task] = trimmed
    }
    try {
        localStorage.setItem(OPENROUTER_TASK_MODELS_KEY, JSON.stringify(map))
        return true
    } catch {
        return false
    }
}

export const getOpenRouterFavorites = (): string[] => {
    let raw: string | null = null
    try {
        raw = localStorage.getItem(OPENROUTER_FAVORITES_KEY)
    } catch {
        return []
    }
    const parsed = parseStoredJson(raw)
    if (!Array.isArray(parsed)) return []
    // Trimmed like the id that toggles it; otherwise such an entry could never be removed.
    const ids = parsed.map((item) => (typeof item === 'string' ? item.trim() : ''))
    return [...new Set(ids.filter(Boolean))]
}

export const toggleOpenRouterFavorite = (modelId: string): string[] => {
    const trimmed = modelId.trim()
    const current = getOpenRouterFavorites()
    if (!trimmed) return current
    const next = current.includes(trimmed)
        ? current.filter((id) => id !== trimmed)
        : [...current, trimmed]
    try {
        localStorage.setItem(OPENROUTER_FAVORITES_KEY, JSON.stringify(next))
        return next
    } catch {
        return current
    }
}

const PREFERENCE_KEYS: readonly string[] = [OPENROUTER_TASK_MODELS_KEY, OPENROUTER_FAVORITES_KEY]

/** For "Reset all data": forgets the chosen models and the favorites. */
export const clearOpenRouterPreferences = (): void => {
    try {
        localStorage.removeItem(OPENROUTER_TASK_MODELS_KEY)
        localStorage.removeItem(OPENROUTER_FAVORITES_KEY)
    } catch {
        // Without access to localStorage nothing was stored either.
    }
}

/** Calls `listener` when another tab changes a model choice or a favorite. */
export const onOpenRouterPreferencesChange = (listener: () => void): (() => void) => {
    const handle = ({ key }: StorageEvent): void => {
        // Null: all of localStorage was cleared.
        if (key === null || PREFERENCE_KEYS.includes(key)) listener()
    }
    window.addEventListener('storage', handle)
    return () => window.removeEventListener('storage', handle)
}

/** Resolve live catalog price first, falling back to static known prices; undefined when unknown. */
export const resolveOpenRouterModelPrice = (modelId: string): CloudModelPrice | undefined => {
    const cached = getCachedOpenRouterModel(modelId)
    if (cached?.pricing) {
        return {
            inputPer1MTokens: cached.pricing.promptPer1M,
            outputPer1MTokens: cached.pricing.completionPer1M,
        }
    }
    return getCloudModelPrice(modelId)
}
