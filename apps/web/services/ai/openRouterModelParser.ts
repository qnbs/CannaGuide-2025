// Pure parsing, filtering, and price formatting for OpenRouter's /api/v1/models catalog.

import { isRecord } from '@/services/ai/openAiAnswer'

export const OPENROUTER_TASK_SLOTS = [
    'default',
    'mentor',
    'advice',
    'strainTips',
    'equipment',
    'nutrients',
    'journal',
    'deepDive',
] as const

export type OpenRouterTaskSlot = (typeof OPENROUTER_TASK_SLOTS)[number]

export interface OpenRouterModelPricing {
    promptPer1M: number
    completionPer1M: number
    imageUsd?: number | undefined
    requestUsd?: number | undefined
}

export interface OpenRouterCatalogModel {
    id: string
    name: string
    description?: string | undefined
    contextLength?: number | undefined
    pricing?: OpenRouterModelPricing | undefined
    isFree: boolean
    supportsVision: boolean
    supportsImageOutput: boolean
    supportsJson?: boolean | undefined
}

export interface OpenRouterModelFilters {
    query?: string | undefined
    freeOnly?: boolean | undefined
    visionOnly?: boolean | undefined
    jsonOnly?: boolean | undefined
    minContextLength?: number | undefined
    favoritesOnly?: boolean | undefined
}

const TOKENS_PER_MILLION = 1_000_000

const parseFiniteString = (value: string): number | undefined => {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const num = Number(trimmed)
    return Number.isFinite(num) && num >= 0 ? num : undefined
}

const parseNonNegativeNumber = (value: unknown): number | undefined => {
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : undefined
    if (typeof value === 'string') return parseFiniteString(value)
    return undefined
}

interface PricingKeySpec {
    prompt: string
    completion: string
    image: string
    request: string
    scale: number
}

const CACHED_PRICING_KEYS: PricingKeySpec = {
    prompt: 'promptPer1M',
    completion: 'completionPer1M',
    image: 'imageUsd',
    request: 'requestUsd',
    scale: 1,
}

const RAW_PRICING_KEYS: PricingKeySpec = {
    prompt: 'prompt',
    completion: 'completion',
    image: 'image',
    request: 'request',
    scale: TOKENS_PER_MILLION,
}

const optionalExtraPrice = (
    raw: Record<string, unknown>,
    spec: PricingKeySpec,
): { imageUsd?: number; requestUsd?: number } => {
    const imageUsd = parseNonNegativeNumber(raw[spec.image])
    const requestUsd = parseNonNegativeNumber(raw[spec.request])
    return {
        ...(imageUsd === undefined ? {} : { imageUsd }),
        ...(requestUsd === undefined ? {} : { requestUsd }),
    }
}

const isPresentFee = (value: unknown): boolean =>
    value !== undefined && value !== null && (typeof value !== 'string' || value.trim().length > 0)

const hasInvalidExtraFee = (raw: Record<string, unknown>, key: string): boolean =>
    isPresentFee(raw[key]) && parseNonNegativeNumber(raw[key]) === undefined

const readPricingWithSpec = (
    raw: Record<string, unknown>,
    spec: PricingKeySpec,
): OpenRouterModelPricing | undefined => {
    const prompt = parseNonNegativeNumber(raw[spec.prompt])
    const completion = parseNonNegativeNumber(raw[spec.completion])
    if (prompt === undefined || completion === undefined) return undefined
    if (hasInvalidExtraFee(raw, spec.image) || hasInvalidExtraFee(raw, spec.request)) {
        return undefined
    }
    return {
        promptPer1M: prompt * spec.scale,
        completionPer1M: completion * spec.scale,
        ...optionalExtraPrice(raw, spec),
    }
}

const parsePricing = (raw: unknown): OpenRouterModelPricing | undefined => {
    if (!isRecord(raw)) return undefined
    return (
        readPricingWithSpec(raw, CACHED_PRICING_KEYS) ?? readPricingWithSpec(raw, RAW_PRICING_KEYS)
    )
}

const hasModality = (list: unknown, target: string): boolean =>
    Array.isArray(list) && list.some((entry) => entry === target)

const modalitySideHasImage = (arch: Record<string, unknown>, sideIndex: 0 | 1): boolean => {
    const modality = typeof arch['modality'] === 'string' ? arch['modality'] : ''
    return modality.split('->')[sideIndex]?.includes('image') ?? false
}

const parseModalitySupport = (
    raw: Record<string, unknown>,
    flagKey: string,
    listKey: string,
    sideIndex: 0 | 1,
): boolean => {
    if (typeof raw[flagKey] === 'boolean') return raw[flagKey]
    const arch = isRecord(raw['architecture']) ? raw['architecture'] : null
    if (!arch) return false
    return hasModality(arch[listKey], 'image') || modalitySideHasImage(arch, sideIndex)
}

const parseJsonSupport = (raw: Record<string, unknown>): boolean | undefined => {
    if (typeof raw['supportsJson'] === 'boolean') return raw['supportsJson']
    const params = raw['supported_parameters']
    return Array.isArray(params)
        ? params.includes('response_format') || params.includes('structured_outputs')
        : undefined
}

const parseContextLength = (raw: Record<string, unknown>): number | undefined => {
    const parsed = parseNonNegativeNumber(raw['context_length'] ?? raw['contextLength'])
    return parsed !== undefined && parsed > 0 ? Math.floor(parsed) : undefined
}

const hasNoExtraFees = (pricing: OpenRouterModelPricing): boolean =>
    (pricing.imageUsd ?? 0) === 0 && (pricing.requestUsd ?? 0) === 0

const isZeroPrice = (pricing: OpenRouterModelPricing | undefined): boolean =>
    Boolean(
        pricing &&
        pricing.promptPer1M === 0 &&
        pricing.completionPer1M === 0 &&
        hasNoExtraFees(pricing),
    )

const readTrimmedString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : undefined
}

const optionalModelFields = (
    raw: Record<string, unknown>,
): { description?: string; supportsJson?: boolean } => {
    const description = readTrimmedString(raw['description'])
    const supportsJson = parseJsonSupport(raw)
    return {
        ...(description === undefined ? {} : { description }),
        ...(supportsJson === undefined ? {} : { supportsJson }),
    }
}

export const parseOpenRouterModel = (raw: unknown): OpenRouterCatalogModel | null => {
    if (!isRecord(raw)) return null
    const id = readTrimmedString(raw['id'])
    if (!id) return null
    const pricing = parsePricing(raw['pricing'])
    return {
        id,
        name: readTrimmedString(raw['name']) ?? id,
        contextLength: parseContextLength(raw),
        pricing,
        isFree: id === 'openrouter/free' || isZeroPrice(pricing),
        supportsVision: parseModalitySupport(raw, 'supportsVision', 'input_modalities', 0),
        supportsImageOutput: parseModalitySupport(
            raw,
            'supportsImageOutput',
            'output_modalities',
            1,
        ),
        ...optionalModelFields(raw),
    }
}

const matchesQuery = (model: OpenRouterCatalogModel, needle: string): boolean =>
    !needle || model.id.toLowerCase().includes(needle) || model.name.toLowerCase().includes(needle)

const matchesFree = (model: OpenRouterCatalogModel, filters: OpenRouterModelFilters): boolean =>
    !filters.freeOnly || model.isFree

const matchesVision = (model: OpenRouterCatalogModel, filters: OpenRouterModelFilters): boolean =>
    !filters.visionOnly || model.supportsVision

const matchesJson = (model: OpenRouterCatalogModel, filters: OpenRouterModelFilters): boolean =>
    !filters.jsonOnly || model.supportsJson === true

const matchesMinContext = (
    model: OpenRouterCatalogModel,
    filters: OpenRouterModelFilters,
): boolean => {
    const minCtx = filters.minContextLength ?? 0
    return minCtx <= 0 || (model.contextLength ?? 0) >= minCtx
}

const matchesFavorite = (
    model: OpenRouterCatalogModel,
    filters: OpenRouterModelFilters,
    favoriteSet: ReadonlySet<string>,
): boolean => !filters.favoritesOnly || favoriteSet.has(model.id)

const matchesAllFilters = (
    model: OpenRouterCatalogModel,
    needle: string,
    filters: OpenRouterModelFilters,
    favoriteSet: ReadonlySet<string>,
): boolean =>
    [
        matchesQuery(model, needle),
        matchesFree(model, filters),
        matchesVision(model, filters),
        matchesJson(model, filters),
        matchesMinContext(model, filters),
        matchesFavorite(model, filters, favoriteSet),
    ].every(Boolean)

export const filterOpenRouterModels = (
    models: readonly OpenRouterCatalogModel[],
    filters: OpenRouterModelFilters,
    favorites: readonly string[] = [],
): OpenRouterCatalogModel[] => {
    const needle = (filters.query ?? '').trim().toLowerCase()
    const favoriteSet = new Set(favorites)
    const filtered = models.filter((model) =>
        matchesAllFilters(model, needle, filters, favoriteSet),
    )
    return filtered.sort((a, b) => {
        const favDiff = Number(favoriteSet.has(b.id)) - Number(favoriteSet.has(a.id))
        return favDiff !== 0 ? favDiff : a.name.localeCompare(b.name)
    })
}

export const formatUsdPer1M = (usd: number): string => {
    if (usd === 0) return '$0'
    if (usd < 0.0001) return '<$0.0001'
    if (usd < 0.01) return `$${usd.toFixed(4)}`
    if (usd < 1) return `$${usd.toFixed(3)}`
    return `$${usd.toFixed(2)}`
}

export const formatContextLength = (tokens: number | undefined, unknownLabel: string): string => {
    if (!tokens || tokens <= 0) return unknownLabel
    if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`
    if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}k`
    return String(tokens)
}

/** Tasks whose answers the app reads as JSON. */
export const OPENROUTER_JSON_TASK_SLOTS = [
    'mentor',
    'strainTips',
    'equipment',
    'deepDive',
] as const satisfies readonly OpenRouterTaskSlot[]

/** Whether a task that needs JSON has no model of its own and so uses the default one. */
export const isDefaultModelUsedForJson = (
    taskModels: Partial<Record<OpenRouterTaskSlot, string>>,
): boolean => OPENROUTER_JSON_TASK_SLOTS.some((slot) => !taskModels[slot])
