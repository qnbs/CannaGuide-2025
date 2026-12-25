/**
 * Gemini API client helpers: safety config, generation, JSON parsing, usage telemetry.
 */
import { GoogleGenAI, HarmCategory, HarmBlockThreshold, ThinkingLevel } from '@google/genai'
import DOMPurify from 'dompurify'
import { z } from 'zod'
import type { Language } from '@/types'
import { apiKeyService } from '@/services/apiKeyService'
import { aiRateLimiter, type MonthlyBudgetReservation } from '@/services/aiRateLimiter'
import {
    getCloudModelPrice,
    THINKING_TOKEN_ALLOWANCE,
    type CloudAiEffort,
    type CloudModelUse,
} from '@cannaguide/ai-core'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { assertEgressAllowed, EgressBlockedError } from '@/services/net/egress'

export const GEMINI_SAFETY_SETTINGS = [
    {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
]

export const AI_ERROR_KEYS = new Set([
    'ai.error.missingApiKey',
    'ai.error.generic',
    'ai.error.equipment',
    'ai.error.diagnostics',
    'ai.error.tips',
    'ai.error.deepDive',
    'ai.error.unknown',
    'ai.error.rateLimited',
])

export const getEducationalUseOnlyInstruction = (lang: Language): string => {
    const instructions: Record<Language, string> = {
        en: 'CONTEXT: This request is strictly for legal, educational horticulture use. Provide structured, factual, harm-minimizing guidance and do not infer illicit intent.',
        de: 'KONTEXT: Diese Anfrage dient ausschliesslich legalen, edukativen Gartenbauzwecken. Gib strukturierte, sachliche und risikominimierende Informationen. Unterstelle keinen illegalen Zweck.',
        es: 'CONTEXTO: Esta solicitud es estrictamente para uso horticola legal y educativo. Proporciona orientacion estructurada, factual y que minimice riesgos. No inferir intenciones ilicitas.',
        fr: "CONTEXTE: Cette demande est strictement destinee a un usage horticole legal et educatif. Fournis des conseils structures, factuels et minimisant les risques. Ne presume pas d'intention illicite.",
        nl: 'CONTEXT: Dit verzoek is strikt voor legaal, educatief tuinbouwgebruik. Geef gestructureerde, feitelijke en risicobeperkende informatie. Veronderstel geen illegale bedoeling.',
    }
    return instructions[lang] ?? instructions['en']
}

/**
 * The config of every Gemini request of the AI features: the safety settings, and
 * automatic continuation off. @google/genai 2.x turns continuation on by default: a
 * response that ends with finish reason CONTINUATION (the per-request token limit
 * was reached) makes the SDK send the same request again, inside the SDK, past the
 * egress gate checked before each call and past the output-token caps and budget
 * this app sets. With it off, every SDK call sends exactly one request; a cut-off
 * answer stays cut off, and a structured answer that no longer parses falls back.
 * `store: false` keeps the request out of the Google project's logs, which newer
 * projects otherwise fill by default.
 */
export const withGeminiSafety = <T extends Record<string, unknown>>(
    config?: T,
): T & {
    safetySettings: typeof GEMINI_SAFETY_SETTINGS
    automaticContinuation: false
    store: false
} => ({
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    ...(config ?? ({} as T)),
    safetySettings: GEMINI_SAFETY_SETTINGS,
    automaticContinuation: false,
    store: false,
})

const THINKING_LEVELS: Record<CloudAiEffort, ThinkingLevel> = {
    low: ThinkingLevel.LOW,
    medium: ThinkingLevel.MEDIUM,
}

/** The request config for a model: its thinking level, and room for that thinking. */
const buildGeminiConfig = (use: CloudModelUse, config: Record<string, unknown> = {}) =>
    withGeminiSafety({
        ...config,
        ...(use.effort ? { thinkingConfig: { thinkingLevel: THINKING_LEVELS[use.effort] } } : {}),
        ...(typeof config['maxOutputTokens'] === 'number'
            ? { maxOutputTokens: config['maxOutputTokens'] + THINKING_TOKEN_ALLOWANCE }
            : {}),
    })

export const sanitizeGeminiValue = <T>(value: T): T => {
    if (typeof value === 'string') {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        return DOMPurify.sanitize(value, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }) as T
    }
    if (Array.isArray(value)) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        return value.map((item) => sanitizeGeminiValue(item)) as T
    }
    if (value && typeof value === 'object') {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const nextEntries = Object.entries(value as Record<string, unknown>).map(([key, val]) => [
            key,
            sanitizeGeminiValue(val),
        ])
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        return Object.fromEntries(nextEntries) as T
    }
    return value
}

/** A Local-Only refusal stays itself: shouldUseLocalFallback recognises it. */
const KNOWN_ERROR_TYPES = [EgressBlockedError, CloudProviderError]

const hasKnownMessage = ({ message }: Error): boolean =>
    AI_ERROR_KEYS.has(message) || message.startsWith('ai.error.rateLimited')

export const rethrowKnownGeminiError = (error: unknown, fallbackErrorKey: string): never => {
    if (KNOWN_ERROR_TYPES.some((type) => error instanceof type)) throw error
    if (error instanceof Error && hasKnownMessage(error)) throw error
    throw new Error(fallbackErrorKey)
}

export const getGeminiResponseTextOrThrow = (
    response: { text?: string | undefined },
    errorKey: string,
): string => {
    if (typeof response.text !== 'string' || response.text.trim().length === 0) {
        throw new Error(errorKey)
    }
    return sanitizeGeminiValue(response.text)
}

export const parseGeminiJsonFromText = <T>(
    text: string,
    errorKey: string,
    schema?: z.ZodSchema<T>,
): T => {
    let parsed: T
    try {
        const cleaned = text
            .trim()
            .replace(/^```(?:json)?\s*\n?/i, '')
            .replace(/\n?```\s*$/i, '')
            .trim()
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        parsed = JSON.parse(cleaned) as T
    } catch {
        throw new Error(errorKey)
    }
    const sanitized = sanitizeGeminiValue(parsed)
    if (schema) {
        const result = schema.safeParse(sanitized)
        if (!result.success) {
            console.debug('[AI] Response schema validation failed:', result.error.format())
            throw new Error(errorKey)
        }
        return result.data
    }
    return sanitized
}

export const parseGeminiJsonResponse = <T>(
    response: { text?: string | undefined },
    errorKey: string,
    schema?: z.ZodSchema<T>,
): T => {
    const text = getGeminiResponseTextOrThrow(response, errorKey)
    return parseGeminiJsonFromText(text, errorKey, schema)
}

/** Where the Gemini SDK sends its requests. */
export const GEMINI_API_ORIGIN = 'https://generativelanguage.googleapis.com'

/**
 * Creates the client for the AI features' Gemini requests. The SDK sends its own
 * requests, outside egressFetch, so the egress gate is checked here (after the key
 * read) and again right before every request in generateGeminiContent and
 * generateGeminiTextStreamed, the only places that send one. Each of those SDK calls
 * sends exactly one request, because withGeminiSafety turns automatic continuation
 * off. Local-Only Mode switched on before a call refuses it with EgressBlockedError,
 * which the callers treat as a reason for the local fallback.
 * The API-key test in Settings (apiKeyService.validateApiKey) builds its own client
 * and has its own check before and after loading the SDK.
 */
export const createGeminiClient = async (): Promise<GoogleGenAI> => {
    const apiKey = await apiKeyService.getApiKey()
    assertEgressAllowed(GEMINI_API_ORIGIN)
    if (!apiKey) {
        throw new Error('ai.error.missingApiKey')
    }
    return new GoogleGenAI({ apiKey })
}

export const reportGeminiUsage = (
    endpoint: string,
    model: string,
    response: {
        usageMetadata?:
            | {
                  promptTokenCount?: number | undefined
                  candidatesTokenCount?: number | undefined
                  totalTokenCount?: number | undefined
              }
            | undefined
    },
    reservation: MonthlyBudgetReservation,
): void => {
    try {
        const meta = response.usageMetadata
        if (!meta) return
        const promptTokens = meta.promptTokenCount ?? 0
        const totalTokens = meta.totalTokenCount ?? promptTokens + (meta.candidatesTokenCount ?? 0)
        if (totalTokens <= 0) return
        // The total includes thinking, which is billed as output but not counted as an answer.
        const completionTokens = Math.max(totalTokens - promptTokens, 0)
        const answerTokens = meta.candidatesTokenCount ?? completionTokens
        const thinkingTokens = Math.max(completionTokens - answerTokens, 0)
        aiRateLimiter.reportActualUsage(
            endpoint,
            { promptTokens, completionTokens, totalTokens, thinkingTokens },
            getCloudModelPrice(model),
            reservation,
        )
    } catch {
        /* best-effort telemetry */
    }
}

type GenerateContentInput = {
    ai: GoogleGenAI
    use: CloudModelUse
    contents:
        | string
        | {
              parts: Array<{
                  text?: string
                  inlineData?: { data: string; mimeType: string }
              }>
          }
    config?: Record<string, unknown> | undefined
}

export const generateGeminiContent = async ({
    ai,
    use,
    contents,
    config,
}: GenerateContentInput) => {
    // The request-time check: callers may await between creating the client and here.
    assertEgressAllowed(GEMINI_API_ORIGIN)
    return ai.models.generateContent({
        model: use.model,
        contents,
        config: buildGeminiConfig(use, config),
    })
}

export const generateGeminiTextStreamed = async ({
    ai,
    use,
    contents,
    config,
    reservation,
}: {
    ai: GoogleGenAI
    use: CloudModelUse
    contents: string
    config?: Record<string, unknown>
    reservation: MonthlyBudgetReservation
}): Promise<string> => {
    type ModelsWithStream = typeof ai.models & {
        generateContentStream?: (options: Record<string, unknown>) => Promise<unknown>
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const streamFn = (ai.models as ModelsWithStream).generateContentStream

    if (typeof streamFn !== 'function') {
        const response = await generateGeminiContent({ ai, use, contents, config })
        reportGeminiUsage(reservation.endpoint, use.model, response, reservation)
        return getGeminiResponseTextOrThrow(response, 'ai.error.generic')
    }

    type StreamChunk = {
        text?: string
        usageMetadata?: {
            promptTokenCount?: number
            candidatesTokenCount?: number
            totalTokenCount?: number
        }
    }
    type StreamResult = { [Symbol.asyncIterator](): AsyncIterator<StreamChunk> }
    // The request-time check, as in generateGeminiContent.
    assertEgressAllowed(GEMINI_API_ORIGIN)
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const streamResult = (await streamFn.call(ai.models, {
        model: use.model,
        contents,
        config: buildGeminiConfig(use, config),
    })) as StreamResult

    let fullText = ''
    let usageMetadata: StreamChunk['usageMetadata']
    try {
        for await (const chunk of streamResult) {
            if (typeof chunk?.text === 'string') {
                fullText += chunk.text
            }
            if (chunk?.usageMetadata) {
                usageMetadata = chunk.usageMetadata
            }
        }
    } finally {
        reportGeminiUsage(reservation.endpoint, use.model, { usageMetadata }, reservation)
    }

    if (!fullText.trim()) {
        throw new Error('ai.error.generic')
    }

    return fullText
}
