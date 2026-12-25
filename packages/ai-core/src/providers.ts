// ---------------------------------------------------------------------------
// AI Provider abstraction — defines the contract for multi-provider routing
// ---------------------------------------------------------------------------

/** Supported cloud AI providers. */
export type AiProvider = 'gemini' | 'openai' | 'xai' | 'anthropic' | 'openrouter'

/** How much a model thinks before it answers. Thinking is billed as output. */
export type CloudAiEffort = 'low' | 'medium'

export interface CloudModelUse {
    model: string
    /** Omitted: the model's own default. */
    effort?: CloudAiEffort | undefined
}

/** What a text request is for; each provider names a model per task. */
export type CloudTextTask = 'text' | 'json' | 'deepDive'

/** Tasks a provider may lack. */
export type CloudImageTask = 'photo' | 'image'

/** Configuration for a single AI provider. */
export interface AiProviderConfig {
    id: AiProvider
    label: string
    keyPattern: RegExp
    placeholder: string
    keyStorageKey: string
    getKeyUrl: string
    /** `photo` and `image` are absent where the app cannot do them with this provider. */
    models: Record<CloudTextTask, CloudModelUse> & Partial<Record<CloudImageTask, CloudModelUse>>
    /** Not offered to users yet: absent from Settings and never the active provider. */
    unreleased?: true | undefined
}

/** USD per 1M tokens, for prompts below the long-context threshold (the app sends far less). */
export interface CloudModelPrice {
    inputPer1MTokens: number
    outputPer1MTokens: number
    /** Only where thinking has a price of its own; otherwise it costs the same as output. */
    thinkingPer1MTokens?: number | undefined
}

/** Metadata stored alongside an encrypted API key. */
export interface AiProviderKeyMetadata {
    updatedAt: number
}

// ---------------------------------------------------------------------------
// Provider Configurations — canonical source of truth for all consumers
//
// The only place that names cloud models. Ids, prices and effort levels were checked
// on CLOUD_MODELS_CHECKED_ON against the vendors' own pages:
//   https://aistudio.google.com/docs/models, /docs/pricing, /docs/thinking, /docs/deprecations
//   https://developers.openai.com/api/docs/models, /api/docs/deprecations
//   https://docs.grok.com/docs/models, /docs/guides/reasoning
//   https://platform.claude.com/docs/en/models/overview, /about-claude/model-deprecations
//   https://openrouter.ai/api/v1/models, /api/v1/endpoints/zdr
// Never add an id that is not on such a page.
// ---------------------------------------------------------------------------

/** ISO date of the last check against those pages. */
export const CLOUD_MODELS_CHECKED_ON = '2026-12-23'

const CLOUD_MODEL_PRICES: Readonly<Record<string, CloudModelPrice>> = {
    'gemini-helium': { inputPer1MTokens: 1.5, outputPer1MTokens: 7.5 },
    // Output is the price of image tokens, about 0.034 USD per 1K image.
    'gemini-nano-banana-3': {
        inputPer1MTokens: 1.5,
        outputPer1MTokens: 30,
        thinkingPer1MTokens: 7.5,
    },
    'gpt-6.2-sol': { inputPer1MTokens: 2, outputPer1MTokens: 10 },
    'grok-4.3': { inputPer1MTokens: 1.25, outputPer1MTokens: 2.5 },
    'grok-4.7': { inputPer1MTokens: 2, outputPer1MTokens: 6 },
    'claude-sonnet-5-6': { inputPer1MTokens: 2, outputPer1MTokens: 10 },
    'z-ai/glm-5.3:free': { inputPer1MTokens: 0, outputPer1MTokens: 0 },
}

/** The price of a model, or undefined if it is not known. */
export const getCloudModelPrice = (model: string): CloudModelPrice | undefined =>
    CLOUD_MODEL_PRICES[model]

/**
 * Added to the length limit of an answer: thinking counts against the same limit,
 * and without room for it the answer arrives cut off or empty.
 */
export const THINKING_TOKEN_ALLOWANCE = 8192

export const PROVIDER_CONFIGS: Record<AiProvider, AiProviderConfig> = {
    gemini: {
        id: 'gemini',
        label: 'Google Gemini',
        // AI Studio has issued auth keys (AQ.) since 2026-05-28; standard keys
        // (AIza) still exist. Google documents no length or character set.
        keyPattern: /^(?:AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_.-]{20,})$/,
        placeholder: 'AQ.... / AIza...',
        keyStorageKey: 'geminiApiKey',
        getKeyUrl: 'https://aistudio.google.com/app/apikey',
        models: {
            text: { model: 'gemini-helium', effort: 'low' },
            json: { model: 'gemini-helium', effort: 'low' },
            deepDive: { model: 'gemini-helium', effort: 'medium' },
            photo: { model: 'gemini-helium', effort: 'low' },
            image: { model: 'gemini-nano-banana-3' },
        },
    },
    openai: {
        id: 'openai',
        label: 'OpenAI',
        keyPattern: /^sk-(?!or-|ant-)[A-Za-z0-9_-]{20,}$/,
        placeholder: 'sk-...',
        keyStorageKey: 'openaiApiKey',
        getKeyUrl: 'https://platform.openai.com/api-keys',
        models: {
            text: { model: 'gpt-6.2-sol', effort: 'low' },
            json: { model: 'gpt-6.2-sol', effort: 'low' },
            deepDive: { model: 'gpt-6.2-sol', effort: 'medium' },
        },
    },
    xai: {
        id: 'xai',
        label: 'xAI (Grok)',
        keyPattern: /^xai-[A-Za-z0-9_-]{20,}$/,
        placeholder: 'xai-...',
        keyStorageKey: 'xaiApiKey',
        getKeyUrl: 'https://console.x.ai/',
        models: {
            text: { model: 'grok-4.3', effort: 'low' },
            json: { model: 'grok-4.3', effort: 'low' },
            deepDive: { model: 'grok-4.7', effort: 'medium' },
        },
    },
    anthropic: {
        id: 'anthropic',
        label: 'Anthropic (Claude)',
        keyPattern: /^sk-ant-[A-Za-z0-9_-]{20,}$/,
        placeholder: 'sk-ant-...',
        keyStorageKey: 'anthropicApiKey',
        getKeyUrl: 'https://console.anthropic.com/settings/keys',
        models: {
            text: { model: 'claude-sonnet-5-6', effort: 'low' },
            json: { model: 'claude-sonnet-5-6', effort: 'low' },
            deepDive: { model: 'claude-sonnet-5-6', effort: 'medium' },
        },
    },
    openrouter: {
        id: 'openrouter',
        label: 'OpenRouter',
        keyPattern: /^sk-or-[A-Za-z0-9_-]{20,}$/,
        placeholder: 'sk-or-...',
        keyStorageKey: 'openrouterApiKey',
        getKeyUrl: 'https://openrouter.ai/settings/keys',
        // One free model whose host keeps no prompts (OpenRouter's zero-retention list),
        // so it also answers with data collection denied. It has no "medium" effort.
        models: {
            text: { model: 'z-ai/glm-5.3:free', effort: 'low' },
            json: { model: 'z-ai/glm-5.3:free', effort: 'low' },
            deepDive: { model: 'z-ai/glm-5.3:free', effort: 'low' },
        },
    },
}

// ---------------------------------------------------------------------------
// Key Validation Utilities
// ---------------------------------------------------------------------------

/** API key rotation window in milliseconds (90 days). */
export const KEY_ROTATION_WINDOW_MS = 90 * 24 * 60 * 60 * 1000

/** Check whether a key rotation is due based on metadata timestamp. */
export const isKeyRotationDue = (metadata: AiProviderKeyMetadata | null): boolean => {
    if (!metadata) return false
    return Date.now() - metadata.updatedAt >= KEY_ROTATION_WINDOW_MS
}

// Every provider prefix; "sk-" also covers "sk-ant-" and "sk-proj-".
const API_KEY_IN_TEXT = /\b(?:AIza|AQ\.|sk-|xai-)[0-9A-Za-z_.-]{10,}/g

/** Remove API keys of the supported providers from a text before it is logged. */
export const redactApiKeys = (text: string): string => text.replace(API_KEY_IN_TEXT, '[redacted]')

/** Validate an API key against a provider's expected format. */
export const isValidProviderKeyFormat = (provider: AiProvider, apiKey: string): boolean => {
    const config = PROVIDER_CONFIGS[provider]
    return config.keyPattern.test(apiKey.trim())
}

const KEY_PREFIX_PATTERNS: ReadonlyArray<readonly [AiProvider, RegExp]> = [
    ['openrouter', /^sk-or-/],
    ['anthropic', /^sk-ant-/],
    ['xai', /^xai-/],
    ['gemini', /^(?:AIza|AQ\.)/],
    ['openai', /^sk-/],
]

/** Identify which supported provider a key prefix belongs to, or null when unrecognized. */
export const detectProviderForApiKey = (apiKey: string): AiProvider | null => {
    const trimmed = apiKey.trim()
    if (!trimmed) return null
    const match = KEY_PREFIX_PATTERNS.find(([, pattern]) => pattern.test(trimmed))
    return match ? match[0] : null
}
