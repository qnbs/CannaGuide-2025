// Chat requests to OpenAI and the providers that speak its protocol (xAI, OpenRouter).

import { getCloudModelPrice, THINKING_TOKEN_ALLOWANCE } from '@cannaguide/ai-core'
import type { AiProvider, CloudModelUse } from '@cannaguide/ai-core'
import { aiRateLimiter, type MonthlyBudgetReservation } from '@/services/aiRateLimiter'
import { egressFetch } from '@/services/net/egress'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { readChoice, readUsage } from '@/services/ai/openAiAnswer'
import type { OpenAiAnswer, OpenAiUsage } from '@/services/ai/openAiAnswer'
import { readOpenAiStream, type OnToken } from '@/services/ai/openAiStream'
import { readOpenRouterFailure, toOpenRouterError } from '@/services/ai/openRouterErrors'
import {
    loadOpenRouterCatalog,
    resolveOpenRouterModelPrice,
} from '@/services/ai/openRouterModelsService'
import { readRateLimitOrStatus } from '@/services/ai/providerHttpError'
import { startRequestTimeLimit } from '@/services/ai/requestTimeLimit'

export type OpenAiCompatibleProvider = Exclude<AiProvider, 'gemini' | 'anthropic'>

export interface OpenAiMessage {
    role: 'system' | 'user'
    content: string
}

export interface CloudTextOptions {
    signal?: AbortSignal | undefined
    /** Called with each piece of the answer; providers that answer at once call it once. */
    onToken?: OnToken | undefined
}

export interface OpenAiCompatibleCall extends CloudTextOptions {
    provider: OpenAiCompatibleProvider
    apiKey: string
    use: CloudModelUse
    messages: OpenAiMessage[]
    jsonMode: boolean
    maxTokens: number
    reservation: MonthlyBudgetReservation
}

interface Endpoint {
    baseUrl: string
    /** The request fields in which the providers differ. */
    fields: (limit: number, jsonMode: boolean) => Record<string, unknown>
    readFailure: (response: Response, model: string, signal?: AbortSignal) => Promise<Error>
    streams?: true | undefined
}

/** A model may queue and think before its first word; after that, events keep coming. */
export const STREAM_SILENCE_LIMIT_MS = 90_000

const ENDPOINTS: Record<OpenAiCompatibleProvider, Endpoint> = {
    openai: {
        baseUrl: 'https://api.openai.com/v1',
        // OpenAI refuses max_tokens for its current models and stores chats unless told not to.
        fields: (limit) => ({ max_completion_tokens: limit, store: false }),
        readFailure: readRateLimitOrStatus,
    },
    xai: {
        baseUrl: 'https://api.x.ai/v1',
        fields: (limit) => ({ max_tokens: limit }),
        readFailure: readRateLimitOrStatus,
    },
    openrouter: {
        baseUrl: 'https://openrouter.ai/api/v1',
        fields: (limit, jsonMode) => ({
            max_tokens: limit,
            stream: true,
            provider: {
                // Only hosts that do not collect prompts. Without one the request fails.
                data_collection: 'deny',
                // Otherwise a host without JSON mode may take the request and ignore the field.
                ...(jsonMode ? { require_parameters: true } : {}),
            },
        }),
        readFailure: readOpenRouterFailure,
        streams: true,
    },
}

const buildBody = (
    { use, messages, jsonMode, maxTokens }: OpenAiCompatibleCall,
    endpoint: Endpoint,
): Record<string, unknown> => ({
    model: use.model,
    messages,
    ...(use.effort ? { reasoning_effort: use.effort } : {}),
    ...endpoint.fields(maxTokens + THINKING_TOKEN_ALLOWANCE, jsonMode),
    ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
})

const send = async (call: OpenAiCompatibleCall, signal?: AbortSignal): Promise<Response> => {
    const endpoint = ENDPOINTS[call.provider]
    const response = await egressFetch(`${endpoint.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${call.apiKey}`,
        },
        body: JSON.stringify(buildBody(call, endpoint)),
        ...(signal ? { signal } : {}),
    })
    if (!response.ok) throw await endpoint.readFailure(response, call.use.model, signal)
    return response
}

/** Also for an empty or refused answer: it is billed too. */
const reportUsage = (
    { provider, use, reservation }: OpenAiCompatibleCall,
    { prompt_tokens: promptTokens = 0, total_tokens: totalTokens = 0, cost }: OpenAiUsage,
): void => {
    const price =
        provider === 'openrouter'
            ? resolveOpenRouterModelPrice(use.model)
            : getCloudModelPrice(use.model)
    aiRateLimiter.reportActualUsage(
        reservation.endpoint,
        {
            promptTokens,
            // xAI leaves thinking out of completion_tokens, but bills it.
            completionTokens: Math.max(totalTokens - promptTokens, 0),
            totalTokens,
            ...(cost === undefined ? {} : { chargedUsd: cost }),
        },
        price,
        reservation,
    )
}

const askAtOnce = async (call: OpenAiCompatibleCall): Promise<string> => {
    const response = await send(call, call.signal)
    const body: unknown = await response.json()
    const usage = readUsage(body)
    if (usage) reportUsage(call, usage)
    const { text } = readChoice(body, 'message')
    if (!text) throw new Error('ai.error.generic')
    call.onToken?.(text, text)
    return text
}

/** A stream can end without an answer although every request was accepted. */
const assertComplete = (
    { text, finishReason }: OpenAiAnswer,
    { provider, use }: OpenAiCompatibleCall,
): void => {
    if (finishReason === 'content_filter') {
        throw new CloudProviderError('refused', provider, use.model)
    }
    // The connection broke or the upstream host ended the choice in error.
    if (!finishReason || finishReason === 'error') {
        throw new CloudProviderError('unavailable', provider, use.model)
    }
    if (!text.trim()) throw new Error('ai.error.generic')
}

const askStreamed = async (call: OpenAiCompatibleCall): Promise<string> => {
    const limit = startRequestTimeLimit(STREAM_SILENCE_LIMIT_MS, call.signal)
    let usage: OpenAiUsage | undefined
    try {
        const response = await send(call, limit.signal)
        if (!response.body) throw new Error('ai.error.generic')
        const answer = await readOpenAiStream(response.body, {
            onToken: call.onToken,
            // Reported once below: a host may repeat its running total.
            onUsage: (latest) => {
                usage = latest
            },
            onEvent: limit.extend,
            toError: (error) => toOpenRouterError(error, call.use.model),
            signal: limit.signal,
        })
        assertComplete(answer, call)
        return answer.text
    } catch (error) {
        if (limit.expired()) throw new CloudProviderError('timeout', call.provider, call.use.model)
        throw error
    } finally {
        limit.stop()
        if (usage) reportUsage(call, usage)
    }
}

export const callOpenAiCompatible = (call: OpenAiCompatibleCall): Promise<string> => {
    // Read now, so that the live prices are known when the answer reports its usage.
    if (call.provider === 'openrouter') void loadOpenRouterCatalog()
    return ENDPOINTS[call.provider].streams ? askStreamed(call) : askAtOnce(call)
}
