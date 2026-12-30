// ---------------------------------------------------------------------------
// AI Provider Abstraction -- Multi-Model BYOK Switch
// ---------------------------------------------------------------------------
// Supports Gemini (native), OpenAI-compatible (OpenAI, xAI/Grok, OpenRouter), and
// Anthropic (Claude).
// Provider selection + per-provider API keys are persisted in localStorage.
// ---------------------------------------------------------------------------

import { indexedDBStorage } from '@/stores/indexedDBStorage'
import { encrypt, decrypt, isEncryptedPayload, ensureEncrypted } from '@/services/cryptoService'
import {
    PROVIDER_CONFIGS,
    THINKING_TOKEN_ALLOWANCE,
    detectProviderForApiKey,
    getCloudModelPrice,
    isKeyRotationDue,
    isValidProviderKeyFormat as coreIsValidKeyFormat,
} from '@cannaguide/ai-core'
import type {
    AiProvider,
    AiProviderConfig,
    AiProviderKeyMetadata,
    CloudModelUse,
    CloudTextTask,
} from '@cannaguide/ai-core'
import { aiRateLimiter, type MonthlyBudgetReservation } from '@/services/aiRateLimiter'
import { egressFetch } from '@/services/net/egress'
import { callOpenAiCompatible } from '@/services/ai/openAiCompatible'
import type { OpenRouterTaskSlot } from '@/services/ai/openRouterModelParser'
import {
    OPENROUTER_DEFAULT_MODEL,
    getSelectedOpenRouterModel,
} from '@/services/ai/openRouterModelsService'
import { readRateLimitOrStatus } from '@/services/ai/providerHttpError'

// Re-export types for existing local consumers
export type { AiProvider, AiProviderConfig, AiProviderKeyMetadata }

// ---------------------------------------------------------------------------
// Provider Selection (persisted in localStorage)
// ---------------------------------------------------------------------------

const ACTIVE_PROVIDER_KEY = 'cg.ai.activeProvider'

const getProviderMetadataKey = (provider: AiProvider): string =>
    `cg.ai.provider.${provider}.meta.v1`

const loadProviderMetadata = (provider: AiProvider): AiProviderKeyMetadata | null => {
    try {
        const raw = localStorage.getItem(getProviderMetadataKey(provider))
        if (!raw) return null
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const parsed = JSON.parse(raw) as AiProviderKeyMetadata
        if (!parsed || typeof parsed.updatedAt !== 'number') return null
        return parsed
    } catch {
        return null
    }
}

const saveProviderMetadata = (provider: AiProvider, metadata: AiProviderKeyMetadata): void => {
    try {
        localStorage.setItem(getProviderMetadataKey(provider), JSON.stringify(metadata))
    } catch {
        // Best-effort only.
    }
}

function getAllProviders(): AiProviderConfig[] {
    return Object.values(PROVIDER_CONFIGS).filter((config) => !config.unreleased)
}

function getActiveProviderId(): AiProvider {
    const stored = localStorage.getItem(ACTIVE_PROVIDER_KEY)
    return getAllProviders().find(({ id }) => id === stored)?.id ?? 'gemini'
}

function setActiveProviderId(provider: AiProvider): void {
    localStorage.setItem(ACTIVE_PROVIDER_KEY, provider)
}

function getActiveProviderConfig(): AiProviderConfig {
    return PROVIDER_CONFIGS[getActiveProviderId()]
}

// ---------------------------------------------------------------------------
// Per-provider key management (encryption via shared cryptoService)
// ---------------------------------------------------------------------------

async function getProviderApiKey(provider: AiProvider): Promise<string | null> {
    const config = PROVIDER_CONFIGS[provider]
    const raw = await indexedDBStorage.getItem(config.keyStorageKey)
    if (!raw || typeof raw !== 'string') return null

    let resolved = raw
    if (isEncryptedPayload(raw)) {
        try {
            resolved = await decrypt(raw)
        } catch {
            return null
        }
    } else {
        // Auto-migrate unencrypted key to AES-256-GCM
        try {
            const { payload, migrated } = await ensureEncrypted(raw)
            if (migrated) {
                await indexedDBStorage.setItem(config.keyStorageKey, payload)
            }
        } catch {
            // Migration is best-effort; the plain key still works this call.
        }
    }
    const trimmed = resolved.trim()
    return trimmed.length > 0 ? trimmed : null
}

async function setProviderApiKey(provider: AiProvider, apiKey: string): Promise<void> {
    const config = PROVIDER_CONFIGS[provider]
    const trimmed = apiKey.trim()
    if (!config.keyPattern.test(trimmed)) {
        throw new Error('settingsView.security.invalid')
    }
    const encrypted = await encrypt(trimmed)
    await indexedDBStorage.setItem(config.keyStorageKey, encrypted)
    saveProviderMetadata(provider, { updatedAt: Date.now() })
}

async function clearProviderApiKey(provider: AiProvider): Promise<void> {
    const config = PROVIDER_CONFIGS[provider]
    await indexedDBStorage.removeItem(config.keyStorageKey)
    try {
        localStorage.removeItem(getProviderMetadataKey(provider))
    } catch {
        // Ignore cleanup failures.
    }
}

async function clearAllProviderApiKeys(): Promise<void> {
    await Promise.all(
        Object.keys(PROVIDER_CONFIGS).map((provider) =>
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            clearProviderApiKey(provider as AiProvider),
        ),
    )
}

async function getMaskedProviderApiKey(provider: AiProvider): Promise<string | null> {
    const key = await getProviderApiKey(provider)
    if (!key) return null
    const prefix = key.slice(0, 6)
    const suffix = key.slice(-4)
    return `${prefix}••••••••••••${suffix}`
}

function isValidProviderKeyFormat(provider: AiProvider, apiKey: string): boolean {
    return coreIsValidKeyFormat(provider, apiKey)
}

function getProviderKeyMetadata(provider: AiProvider): AiProviderKeyMetadata | null {
    return loadProviderMetadata(provider)
}

function isProviderKeyRotationDue(provider: AiProvider): boolean {
    return isKeyRotationDue(loadProviderMetadata(provider))
}

// ---------------------------------------------------------------------------
// Anthropic Messages API call
// ---------------------------------------------------------------------------

interface AnthropicResponse {
    stop_reason?: string | undefined
    content: Array<{ type: string; text?: string }>
    usage?: {
        input_tokens?: number
        output_tokens?: number
    }
}

const readAnthropicText = (data: AnthropicResponse): string => {
    const text = data.content?.find((c) => c.type === 'text')?.text
    // A refusal can arrive after part of an answer; that part is not one.
    if (!text || data.stop_reason === 'refusal') throw new Error('ai.error.generic')
    return text
}

async function callAnthropic(
    apiKey: string,
    { model, effort }: CloudModelUse,
    systemPrompt: string,
    userContent: string,
    maxTokens: number,
    reservation: MonthlyBudgetReservation,
): Promise<string> {
    const response = await egressFetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
            model,
            max_tokens: maxTokens + THINKING_TOKEN_ALLOWANCE,
            output_config: { effort },
            system: systemPrompt,
            messages: [{ role: 'user', content: userContent }],
        }),
    })

    if (!response.ok) throw await readRateLimitOrStatus(response)

    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const data = (await response.json()) as AnthropicResponse
    // Report actual token usage if available; a refused answer is billed too.
    if (data.usage) {
        const inputTokens = data.usage.input_tokens ?? 0
        const outputTokens = data.usage.output_tokens ?? 0
        aiRateLimiter.reportActualUsage(
            reservation.endpoint,
            {
                promptTokens: inputTokens,
                completionTokens: outputTokens,
                totalTokens: inputTokens + outputTokens,
            },
            getCloudModelPrice(model),
            reservation,
        )
    }

    return readAnthropicText(data)
}

// ---------------------------------------------------------------------------
// Unified text generation for non-Gemini providers
// ---------------------------------------------------------------------------

// Maps text/JSON endpoints routed through generateTextWithProvider to OpenRouter slots.
const ENDPOINT_TO_OPENROUTER_SLOT: Readonly<Record<string, OpenRouterTaskSlot>> = {
    getMentorResponse: 'mentor',
    getPlantAdvice: 'advice',
    getProactiveDiagnosis: 'advice',
    getGardenStatusSummary: 'advice',
    getStrainTips: 'strainTips',
    getEquipmentRecommendation: 'equipment',
    getNutrientRecommendation: 'nutrients',
    getGrowLogRagAnswer: 'journal',
    generateDeepDive: 'deepDive',
}

const resolveModelUse = (
    provider: AiProvider,
    task: CloudTextTask,
    endpoint: string,
): CloudModelUse => {
    if (provider !== 'openrouter') return PROVIDER_CONFIGS[provider].models[task]
    const slot = ENDPOINT_TO_OPENROUTER_SLOT[endpoint] ?? 'default'
    const model = getSelectedOpenRouterModel(slot)
    return model === OPENROUTER_DEFAULT_MODEL ? { model, effort: 'low' } : { model }
}

async function generateTextWithProvider(
    provider: AiProvider,
    systemPrompt: string,
    userPrompt: string,
    task: CloudTextTask,
    maxTokens: number,
    reservation: MonthlyBudgetReservation,
): Promise<string> {
    const apiKey = await getProviderApiKey(provider)
    if (!apiKey) throw new Error('ai.error.missingApiKey')

    const use = resolveModelUse(provider, task, reservation.endpoint)

    if (provider === 'anthropic') {
        return callAnthropic(apiKey, use, systemPrompt, userPrompt, maxTokens, reservation)
    }
    // Gemini has its own path (services/ai/geminiRuntime.ts).
    if (provider === 'gemini') throw new Error('ai.error.generic')

    return callOpenAiCompatible({
        provider,
        apiKey,
        use,
        messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
        ],
        jsonMode: task !== 'text',
        maxTokens,
        reservation,
    })
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const aiProviderService = {
    // Provider selection
    getActiveProviderId,
    setActiveProviderId,
    getActiveProviderConfig,
    getAllProviders,
    getProviderConfig: (id: AiProvider) => PROVIDER_CONFIGS[id],

    // Key management
    getProviderApiKey,
    setProviderApiKey,
    clearProviderApiKey,
    clearAllProviderApiKeys,
    getMaskedProviderApiKey,
    isValidProviderKeyFormat,
    detectProviderForApiKey,
    getProviderKeyMetadata,
    isProviderKeyRotationDue,

    // Text generation for non-Gemini providers
    generateTextWithProvider,
}
