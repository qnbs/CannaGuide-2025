import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    localOnly: false,
}))

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: () => mocks.localOnly,
}))

import { OPENROUTER_MODEL_CATALOG_KEY } from '@/constants'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import {
    filterOpenRouterModels,
    formatContextLength,
    formatUsdPer1M,
    parseOpenRouterModel,
} from '@/services/ai/openRouterModelParser'
import {
    loadOpenRouterCatalog,
    isOpenRouterCatalogCacheFresh,
    getCachedOpenRouterModels,
    OPENROUTER_CATALOG_TTL_MS,
    OPENROUTER_DEFAULT_MODEL,
    OPENROUTER_MODELS_ENDPOINT,
    clearOpenRouterModelCache,
    fetchOpenRouterModels,
    getCachedOpenRouterModel,
    getOpenRouterFavorites,
    getSelectedOpenRouterModel,
    resolveOpenRouterModelPrice,
    setSelectedOpenRouterModel,
    toggleOpenRouterFavorite,
} from '@/services/ai/openRouterModelsService'

const SAMPLE_API_MODELS = [
    {
        id: 'z-ai/glm-5.3:free',
        name: 'GLM 5.3 (free)',
        context_length: 131072,
        architecture: {
            input_modalities: ['text'],
            output_modalities: ['text'],
            modality: 'text->text',
        },
        pricing: { prompt: '0', completion: '0' },
        supported_parameters: ['response_format', 'max_tokens'],
    },
    {
        id: 'qwen/qwen2.5-vl-72b-instruct:free',
        name: 'Qwen 2.5 VL 72B (free)',
        context_length: 32768,
        architecture: {
            input_modalities: ['text', 'image'],
            output_modalities: ['text'],
            modality: 'text+image->text',
        },
        pricing: { prompt: '0', completion: '0' },
        supported_parameters: ['max_tokens'],
    },
    {
        id: 'anthropic/claude-sonnet-5-6',
        name: 'Claude Sonnet 5.6',
        context_length: 200000,
        architecture: {
            input_modalities: ['text', 'image'],
            output_modalities: ['text'],
            modality: 'text+image->text',
        },
        pricing: { prompt: '0.000002', completion: '0.00001' },
        supported_parameters: ['response_format', 'structured_outputs'],
    },
    {
        id: 'vendor/unknown-price-model',
        name: 'Unknown Price Model',
        architecture: { modality: 'text->text' },
    },
    {
        id: 'openrouter/free',
        name: 'OpenRouter Free Router',
        pricing: { prompt: '-1', completion: '-1' },
    },
]

const mockCatalogFetch = (data: unknown[] = SAMPLE_API_MODELS, status = 200) => {
    const fetchMock = vi.fn(() =>
        Promise.resolve(new Response(JSON.stringify({ data }), { status })),
    )
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

beforeEach(async () => {
    localStorage.clear()
    await clearOpenRouterModelCache()
    mocks.localOnly = false
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

const present = <T>(value: T | null | undefined): T => {
    if (value === null || value === undefined) throw new Error('Expected a parsed model')
    return value
}

describe('openRouterModelParser', () => {
    it('parses paid model pricing, vision, and JSON capabilities', () => {
        const parsed = SAMPLE_API_MODELS.map(parseOpenRouterModel).filter((m) => m !== null)
        expect(parsed).toHaveLength(5)

        const paid = parsed.find((m) => m.id === 'anthropic/claude-sonnet-5-6')
        expect(paid?.pricing).toEqual({ promptPer1M: 2, completionPer1M: 10 })
        expect(paid?.isFree).toBe(false)
        expect(paid?.supportsVision).toBe(true)
        expect(paid?.supportsJson).toBe(true)
    })

    it('keeps unknown pricing as unknown and marks openrouter/free as free', () => {
        const parsed = SAMPLE_API_MODELS.map(parseOpenRouterModel).filter((m) => m !== null)
        const unknown = present(parsed.find((m) => m.id === 'vendor/unknown-price-model'))
        expect(unknown.pricing).toBeUndefined()
        expect(unknown.isFree).toBe(false)
        expect(unknown.supportsJson).toBeUndefined()

        const freeRouter = present(parsed.find((m) => m.id === 'openrouter/free'))
        expect(freeRouter.pricing).toBeUndefined()
        expect(freeRouter.isFree).toBe(true)

        const unknownExtraFee = present(
            parseOpenRouterModel({
                id: 'vendor/unknown-extra-fee',
                name: 'Unknown Request Fee',
                pricing: { prompt: '0', completion: '0', request: '-1' },
            }),
        )
        expect(unknownExtraFee.pricing).toBeUndefined()
        expect(unknownExtraFee.isFree).toBe(false)
    })

    it('filters by search query, free, vision, JSON, context length, and favorites', () => {
        const models = SAMPLE_API_MODELS.map(parseOpenRouterModel).filter((m) => m !== null)
        expect(filterOpenRouterModels(models, { freeOnly: true }).map((m) => m.id)).toEqual([
            'z-ai/glm-5.3:free',
            'openrouter/free',
            'qwen/qwen2.5-vl-72b-instruct:free',
        ])
        expect(
            filterOpenRouterModels(models, { freeOnly: true, visionOnly: true }).map((m) => m.id),
        ).toEqual(['qwen/qwen2.5-vl-72b-instruct:free'])
        expect(filterOpenRouterModels(models, { jsonOnly: true }).map((m) => m.id)).toEqual([
            'anthropic/claude-sonnet-5-6',
            'z-ai/glm-5.3:free',
        ])
        expect(
            filterOpenRouterModels(models, { minContextLength: 128_000 }).map((m) => m.id),
        ).toEqual(['anthropic/claude-sonnet-5-6', 'z-ai/glm-5.3:free'])
        expect(
            filterOpenRouterModels(models, { favoritesOnly: true }, [
                'vendor/unknown-price-model',
            ]).map((m) => m.id),
        ).toEqual(['vendor/unknown-price-model'])
    })

    it('formats per-1M USD prices and context sizes cleanly', () => {
        expect(formatUsdPer1M(0)).toBe('$0')
        expect(formatUsdPer1M(0.0025)).toBe('$0.0025')
        expect(formatUsdPer1M(0.15)).toBe('$0.150')
        expect(formatUsdPer1M(2)).toBe('$2.00')
        expect(formatContextLength(undefined, 'Unknown')).toBe('Unknown')
        expect(formatContextLength(131072, 'Unknown')).toBe('131k')
        expect(formatContextLength(1_048_576, 'Unknown')).toBe('1.0M')
    })
})

describe('openRouterModelsService', () => {
    it('fetches /api/v1/models, caches for 1 h, and refreshes when forced', async () => {
        const fetchMock = mockCatalogFetch()
        const first = await fetchOpenRouterModels()
        expect(first).toHaveLength(5)
        expect(fetchMock).toHaveBeenCalledWith(OPENROUTER_MODELS_ENDPOINT, expect.any(Object))

        const second = await fetchOpenRouterModels()
        expect(second).toHaveLength(5)
        expect(fetchMock).toHaveBeenCalledTimes(1)

        await fetchOpenRouterModels({ forceRefresh: true })
        expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('expires cached models after TTL', async () => {
        // Only the clock: IndexedDB needs real timers.
        vi.useFakeTimers({ toFake: ['Date'] })
        const fetchMock = mockCatalogFetch()
        await fetchOpenRouterModels()
        expect(fetchMock).toHaveBeenCalledTimes(1)

        vi.advanceTimersByTime(OPENROUTER_CATALOG_TTL_MS + 1000)
        await fetchOpenRouterModels()
        expect(fetchMock).toHaveBeenCalledTimes(2)
    })

    it('blocks catalog access in Local-Only Mode before reading cache or calling fetch', async () => {
        const fetchMock = mockCatalogFetch()
        await fetchOpenRouterModels()
        expect(fetchMock).toHaveBeenCalledTimes(1)

        mocks.localOnly = true
        await expect(fetchOpenRouterModels()).rejects.toThrow(
            'settingsView.openRouter.catalogBlockedLocalOnly',
        )
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('defaults to the fixed free model and supports per-task overrides and favorites', async () => {
        mockCatalogFetch()
        await fetchOpenRouterModels()

        expect(getSelectedOpenRouterModel()).toBe(OPENROUTER_DEFAULT_MODEL)
        expect(getSelectedOpenRouterModel('mentor')).toBe(OPENROUTER_DEFAULT_MODEL)

        expect(setSelectedOpenRouterModel('qwen/qwen2.5-vl-72b-instruct:free', 'mentor')).toBe(true)
        expect(getSelectedOpenRouterModel('mentor')).toBe('qwen/qwen2.5-vl-72b-instruct:free')
        expect(getSelectedOpenRouterModel('advice')).toBe(OPENROUTER_DEFAULT_MODEL)

        expect(setSelectedOpenRouterModel('', 'mentor')).toBe(true)
        expect(getSelectedOpenRouterModel('mentor')).toBe(OPENROUTER_DEFAULT_MODEL)

        expect(toggleOpenRouterFavorite('z-ai/glm-5.3:free')).toEqual(['z-ai/glm-5.3:free'])
        expect(getOpenRouterFavorites()).toEqual(['z-ai/glm-5.3:free'])
        expect(toggleOpenRouterFavorite('z-ai/glm-5.3:free')).toEqual([])

        expect(getCachedOpenRouterModel('anthropic/claude-sonnet-5-6')?.supportsVision).toBe(true)
        expect(resolveOpenRouterModelPrice('anthropic/claude-sonnet-5-6')).toEqual({
            inputPer1MTokens: 2,
            outputPer1MTokens: 10,
        })
        expect(resolveOpenRouterModelPrice('vendor/unknown-price-model')).toBeUndefined()
    })
})

describe('stored favorites', () => {
    it('can be removed when they were stored with spaces or twice', () => {
        localStorage.setItem(
            'cg.ai.provider.openrouter.favorites.v1',
            JSON.stringify([' vendor/model ', 'vendor/model', '  ', 7]),
        )
        expect(getOpenRouterFavorites()).toEqual(['vendor/model'])
        expect(toggleOpenRouterFavorite('vendor/model')).toEqual([])
        expect(getOpenRouterFavorites()).toEqual([])
    })
})

describe('catalog cache age', () => {
    const cacheStampedAt = async (fetchedAt: number): Promise<void> => {
        await indexedDBStorage.setItem(
            OPENROUTER_MODEL_CATALOG_KEY,
            JSON.stringify({ fetchedAt, models: [] }),
        )
    }

    it('is stored in IndexedDB, and works without that copy', async () => {
        const setItem = vi.spyOn(indexedDBStorage, 'setItem')
        mockCatalogFetch()
        await fetchOpenRouterModels()
        await vi.waitFor(async () =>
            expect(await indexedDBStorage.getItem(OPENROUTER_MODEL_CATALOG_KEY)).toContain(
                'anthropic/claude-sonnet-5-6',
            ),
        )
        expect(localStorage).toHaveLength(0)

        setItem.mockRejectedValueOnce(new Error('QuotaExceededError'))
        await expect(fetchOpenRouterModels({ forceRefresh: true })).resolves.toHaveLength(
            SAMPLE_API_MODELS.length,
        )
        expect(getCachedOpenRouterModel('openrouter/free')).toBeDefined()
        setItem.mockRestore()
    })

    it('keeps the last good catalog when OpenRouter lists no usable model', async () => {
        mockCatalogFetch()
        await fetchOpenRouterModels()

        for (const nothing of [[], [{ name: 'without an id' }]]) {
            mockCatalogFetch(nothing)
            await expect(fetchOpenRouterModels({ forceRefresh: true })).rejects.toThrow(
                'settingsView.openRouter.catalogError',
            )
        }
        expect(getCachedOpenRouterModels()).toHaveLength(SAMPLE_API_MODELS.length)
    })

    it('reads the stored catalog again after a failed read', async () => {
        await cacheStampedAt(Date.now())
        const getItem = vi.spyOn(indexedDBStorage, 'getItem')
        getItem.mockRejectedValueOnce(new Error('blocked'))

        await loadOpenRouterCatalog()
        expect(isOpenRouterCatalogCacheFresh()).toBe(false)
        await loadOpenRouterCatalog()
        expect(isOpenRouterCatalogCacheFresh()).toBe(true)
        getItem.mockRestore()
    })

    it('reloads a catalog stamped in the future, for example after a clock change', async () => {
        await cacheStampedAt(Date.now() + OPENROUTER_CATALOG_TTL_MS * 24)
        const fetchMock = mockCatalogFetch()

        await expect(fetchOpenRouterModels()).resolves.toHaveLength(SAMPLE_API_MODELS.length)
        expect(fetchMock).toHaveBeenCalledOnce()
    })

    it('keeps using a catalog younger than the limit', async () => {
        await cacheStampedAt(Date.now() - OPENROUTER_CATALOG_TTL_MS / 2)
        const fetchMock = mockCatalogFetch()

        await expect(fetchOpenRouterModels()).resolves.toEqual([])
        expect(fetchMock).not.toHaveBeenCalled()
    })
})
