// OpenRouter live model catalog (/api/v1/models), 1 h local cache, favorites,
// and per-task model selection. Blocked before any network call in Local-Only Mode.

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

export const OPENROUTER_MODELS_ENDPOINT = 'https://openrouter.ai/api/v1/models'
export const OPENROUTER_CATALOG_TTL_MS = 60 * 60 * 1000
export const OPENROUTER_CATALOG_TIMEOUT_MS = 15_000
export const OPENROUTER_DEFAULT_MODEL = PROVIDER_CONFIGS.openrouter.models.text.model
export const OPENROUTER_AUTO_FREE_MODEL = 'openrouter/free'

const OPENROUTER_MODELS_CACHE_KEY = 'cg.ai.provider.openrouter.models.v1'
const OPENROUTER_TASK_MODELS_KEY = 'cg.ai.provider.openrouter.taskModels.v1'
const OPENROUTER_FAVORITES_KEY = 'cg.ai.provider.openrouter.favorites.v1'

interface CatalogCacheEntry {
    fetchedAt: number
    models: OpenRouterCatalogModel[]
}

let catalogGeneration = 0

const readStorageJson = (key: string): unknown => {
    try {
        const raw = localStorage.getItem(key)
        return raw ? (JSON.parse(raw) as unknown) : null
    } catch {
        return null
    }
}

const writeStorageJson = (key: string, value: unknown): void => {
    try {
        localStorage.setItem(key, JSON.stringify(value))
    } catch {
        // Best-effort cache/preference persistence only.
    }
}

const readCatalogCache = (): CatalogCacheEntry | null => {
    const parsed = readStorageJson(OPENROUTER_MODELS_CACHE_KEY)
    if (!isRecord(parsed)) return null
    if (typeof parsed['fetchedAt'] !== 'number' || !Array.isArray(parsed['models'])) {
        return null
    }
    const models = parsed['models']
        .map(parseOpenRouterModel)
        .filter((item): item is OpenRouterCatalogModel => item !== null)
    return { fetchedAt: parsed['fetchedAt'], models }
}

const isCacheFresh = (entry: CatalogCacheEntry | null): entry is CatalogCacheEntry =>
    entry !== null && Date.now() - entry.fetchedAt <= OPENROUTER_CATALOG_TTL_MS

export const getCachedOpenRouterModels = (): OpenRouterCatalogModel[] =>
    readCatalogCache()?.models ?? []

export const getCachedOpenRouterModel = (modelId: string): OpenRouterCatalogModel | undefined =>
    getCachedOpenRouterModels().find((model) => model.id === modelId)

export const clearOpenRouterModelCache = (): void => {
    catalogGeneration += 1
    try {
        localStorage.removeItem(OPENROUTER_MODELS_CACHE_KEY)
    } catch {
        // Best-effort cleanup.
    }
}

const parseModelsPayload = (body: unknown): OpenRouterCatalogModel[] => {
    if (!isRecord(body) || !Array.isArray(body['data'])) {
        throw new Error('settingsView.openRouter.catalogError')
    }
    return body['data']
        .map(parseOpenRouterModel)
        .filter((item): item is OpenRouterCatalogModel => item !== null)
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

const getFreshCachedModels = (forceRefresh?: boolean): OpenRouterCatalogModel[] | null => {
    if (forceRefresh) return null
    const cached = readCatalogCache()
    return isCacheFresh(cached) ? cached.models : null
}

/** Load OpenRouter's live model catalog (1 h local cache). Blocked in Local-Only Mode. */
export const fetchOpenRouterModels = async (
    options: FetchOpenRouterModelsOptions = {},
): Promise<OpenRouterCatalogModel[]> => {
    if (isLocalOnlyMode()) {
        throw new Error('settingsView.security.testBlockedLocalOnly')
    }
    const cached = getFreshCachedModels(options.forceRefresh)
    if (cached) return cached

    const generation = catalogGeneration
    const models = await fetchRemoteCatalog(options.signal)
    if (generation === catalogGeneration) {
        writeStorageJson(OPENROUTER_MODELS_CACHE_KEY, { fetchedAt: Date.now(), models })
    }
    return models
}

// ---------------------------------------------------------------------------
// Per-task model selection & favorites (non-sensitive preferences)
// ---------------------------------------------------------------------------

export const getAllOpenRouterTaskModels = (): Partial<Record<OpenRouterTaskSlot, string>> => {
    const parsed = readStorageJson(OPENROUTER_TASK_MODELS_KEY)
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

export const setSelectedOpenRouterModel = (
    modelId: string,
    task: OpenRouterTaskSlot = 'default',
): void => {
    const map = getAllOpenRouterTaskModels()
    const trimmed = modelId.trim()
    if (trimmed.length === 0) {
        delete map[task]
    } else {
        map[task] = trimmed
    }
    writeStorageJson(OPENROUTER_TASK_MODELS_KEY, map)
}

export const getOpenRouterFavorites = (): string[] => {
    const parsed = readStorageJson(OPENROUTER_FAVORITES_KEY)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
        (item): item is string => typeof item === 'string' && item.trim().length > 0,
    )
}

export const toggleOpenRouterFavorite = (modelId: string): string[] => {
    const trimmed = modelId.trim()
    if (!trimmed) return getOpenRouterFavorites()
    const current = getOpenRouterFavorites()
    const next = current.includes(trimmed)
        ? current.filter((id) => id !== trimmed)
        : [...current, trimmed]
    writeStorageJson(OPENROUTER_FAVORITES_KEY, next)
    return next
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
