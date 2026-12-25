import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    localOnly: false,
}))

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: () => mocks.localOnly,
}))

import {
    OPENROUTER_KEY_ENDPOINT,
    OPENROUTER_KEY_TIMEOUT_MS,
    validateOpenRouterKey,
} from '@/services/ai/openRouterKeyService'

const VALID_KEY = ['sk', 'or', 'v1', '0'.repeat(64)].join('-')

const mockFetch = (status: number, body: unknown, headers: Record<string, string> = {}) => {
    const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
        Promise.resolve(new Response(JSON.stringify(body), { status, headers })),
    )
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

beforeEach(() => {
    mocks.localOnly = false
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('validateOpenRouterKey', () => {
    it('queries GET /api/v1/key with the bearer token and parses key info', async () => {
        const fetchMock = mockFetch(200, {
            data: {
                label: 'CannaGuide key',
                is_free_tier: true,
                limit: 5,
                limit_remaining: 4.25,
                limit_reset: 'monthly',
                usage: 0.75,
                usage_daily: 0.1,
                usage_weekly: 0.5,
                usage_monthly: 0.75,
                free_model_daily_requests: { used: 3, limit: 50, remaining: 47 },
            },
        })

        const info = await validateOpenRouterKey(`  ${VALID_KEY}  `)
        expect(info).toEqual({
            label: 'CannaGuide key',
            isFreeTier: true,
            limit: 5,
            limitRemaining: 4.25,
            limitReset: 'monthly',
            usage: 0.75,
            usageDaily: 0.1,
            usageWeekly: 0.5,
            usageMonthly: 0.75,
            freeDailyRequests: { used: 3, limit: 50, remaining: 47 },
        })
        expect(fetchMock).toHaveBeenCalledWith(
            OPENROUTER_KEY_ENDPOINT,
            expect.objectContaining({
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    Authorization: `Bearer ${VALID_KEY}`,
                },
            }),
        )
    })

    it('rejects an invalid key format without making any network call', async () => {
        const fetchMock = mockFetch(200, { data: { is_free_tier: true } })
        await expect(validateOpenRouterKey(`sk-${'a'.repeat(40)}`)).rejects.toThrow(
            'settingsView.security.invalid',
        )
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('blocks key validation in Local-Only Mode before any network call', async () => {
        const fetchMock = mockFetch(200, { data: { is_free_tier: true } })
        mocks.localOnly = true
        await expect(validateOpenRouterKey(VALID_KEY)).rejects.toThrow(
            'settingsView.security.testBlockedLocalOnly',
        )
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it.each([
        ['401 invalid key', 401, { error: { code: 401 } }, 'ai.error.providerInvalidKey'],
        [
            '403 key limit',
            403,
            { error: { code: 403, metadata: { limit_source: 'openrouter_key_limit' } } },
            'ai.error.providerKeyLimit',
        ],
        ['429 rate limited', 429, { error: { code: 429 } }, 'ai.error.providerRateLimited'],
        ['503 unavailable', 503, { error: { code: 503 } }, 'ai.error.providerUnavailable'],
    ])('maps %s to the structured provider error', async (_label, status, body, expected) => {
        mockFetch(status, body)
        await expect(validateOpenRouterKey(VALID_KEY)).rejects.toThrow(expected)
    })

    it('rejects a malformed 200 payload missing data', async () => {
        mockFetch(200, { unexpected: true })
        await expect(validateOpenRouterKey(VALID_KEY)).rejects.toThrow(
            'settingsView.security.testError',
        )
    })

    it('times out when OpenRouter does not respond in time', async () => {
        vi.useFakeTimers()
        vi.stubGlobal(
            'fetch',
            vi.fn(
                (_url: string, init?: RequestInit) =>
                    new Promise((_resolve, reject) => {
                        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
                    }),
            ),
        )
        const pending = expect(validateOpenRouterKey(VALID_KEY)).rejects.toThrow(
            'ai.error.providerTimeout',
        )
        await vi.advanceTimersByTimeAsync(OPENROUTER_KEY_TIMEOUT_MS)
        await pending
    })

    it('preserves caller cancellation', async () => {
        const controller = new AbortController()
        vi.stubGlobal(
            'fetch',
            vi.fn(
                (_url: string, init?: RequestInit) =>
                    new Promise((_resolve, reject) => {
                        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
                        queueMicrotask(() => controller.abort())
                    }),
            ),
        )
        await expect(validateOpenRouterKey(VALID_KEY, controller.signal)).rejects.toMatchObject({
            name: 'AbortError',
        })
    })
})
