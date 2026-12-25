// OpenRouter API key verification against GET https://openrouter.ai/api/v1/key.
// Uses /api/v1/key rather than /api/v1/models because /models is public and does
// not prove that a key is valid or active.

import { isValidProviderKeyFormat } from '@cannaguide/ai-core'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { isRecord } from '@/services/ai/openAiAnswer'
import { readOpenRouterFailure } from '@/services/ai/openRouterErrors'
import { startRequestTimeLimit } from '@/services/ai/requestTimeLimit'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { egressFetch } from '@/services/net/egress'

export const OPENROUTER_KEY_ENDPOINT = 'https://openrouter.ai/api/v1/key'
export const OPENROUTER_KEY_TIMEOUT_MS = 15_000

export interface OpenRouterFreeDailyRequests {
    used: number
    limit: number
    remaining: number
}

export interface OpenRouterKeyInfo {
    label?: string | undefined
    isFreeTier: boolean
    limit?: number | null | undefined
    limitRemaining?: number | null | undefined
    limitReset?: string | null | undefined
    usage?: number | undefined
    usageDaily?: number | undefined
    usageWeekly?: number | undefined
    usageMonthly?: number | undefined
    freeDailyRequests?: OpenRouterFreeDailyRequests | undefined
}

const finiteNumber = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined

const nullableNumber = (value: unknown): number | null | undefined =>
    value === null ? null : finiteNumber(value)

const nullableString = (value: unknown): string | null | undefined =>
    value === null ? null : typeof value === 'string' ? value : undefined

const readFreeDailyRequests = (value: unknown): OpenRouterFreeDailyRequests | undefined => {
    if (!isRecord(value)) return undefined
    const used = finiteNumber(value['used'])
    const limit = finiteNumber(value['limit'])
    const remaining = finiteNumber(value['remaining'])
    const valid = used !== undefined && limit !== undefined && remaining !== undefined
    return valid ? { used, limit, remaining } : undefined
}

const readLabel = (data: Record<string, unknown>): { label?: string } =>
    typeof data['label'] === 'string' ? { label: data['label'] } : {}

const parseKeyInfo = (body: unknown): OpenRouterKeyInfo => {
    const data = isRecord(body) ? body['data'] : undefined
    if (!isRecord(data)) {
        throw new Error('settingsView.security.testError')
    }
    return {
        ...readLabel(data),
        isFreeTier: data['is_free_tier'] === true,
        limit: nullableNumber(data['limit']),
        limitRemaining: nullableNumber(data['limit_remaining']),
        limitReset: nullableString(data['limit_reset']),
        usage: finiteNumber(data['usage']),
        usageDaily: finiteNumber(data['usage_daily']),
        usageWeekly: finiteNumber(data['usage_weekly']),
        usageMonthly: finiteNumber(data['usage_monthly']),
        freeDailyRequests: readFreeDailyRequests(data['free_model_daily_requests']),
    }
}

const readKeyResponse = async (
    response: Response,
    signal: AbortSignal,
): Promise<OpenRouterKeyInfo> => {
    if (!response.ok) {
        throw await readOpenRouterFailure(response, 'openrouter/key', signal)
    }
    const body: unknown = await response.json().catch(() => null)
    signal.throwIfAborted()
    return parseKeyInfo(body)
}

const assertKeyCanBeProbed = (apiKey: string): string => {
    const trimmed = apiKey.trim()
    if (!isValidProviderKeyFormat('openrouter', trimmed)) {
        throw new Error('settingsView.security.invalid')
    }
    if (isLocalOnlyMode()) {
        throw new Error('settingsView.security.testBlockedLocalOnly')
    }
    return trimmed
}

const sendKeyProbe = async (
    trimmedKey: string,
    signal: AbortSignal,
): Promise<OpenRouterKeyInfo> => {
    const response = await egressFetch(OPENROUTER_KEY_ENDPOINT, {
        method: 'GET',
        headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${trimmedKey}`,
        },
        signal,
    })
    return readKeyResponse(response, signal)
}

/** Verify an OpenRouter API key against /api/v1/key. Never sends in Local-Only Mode. */
export const validateOpenRouterKey = async (
    apiKey: string,
    signal?: AbortSignal | undefined,
): Promise<OpenRouterKeyInfo> => {
    const trimmed = assertKeyCanBeProbed(apiKey)
    const limit = startRequestTimeLimit(OPENROUTER_KEY_TIMEOUT_MS, signal)
    try {
        return await sendKeyProbe(trimmed, limit.signal)
    } catch (error) {
        if (limit.expired()) {
            throw new CloudProviderError('timeout', 'openrouter', 'openrouter/key')
        }
        throw error
    } finally {
        limit.stop()
    }
}
