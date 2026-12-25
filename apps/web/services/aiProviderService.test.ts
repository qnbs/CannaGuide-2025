import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    getItem: vi.fn(async () => 'test-api-key'),
    reportActualUsage: vi.fn(),
}))

vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: mocks.getItem,
    },
}))

vi.mock('@/services/cryptoService', () => ({
    encrypt: vi.fn(),
    decrypt: vi.fn(),
    isEncryptedPayload: vi.fn(() => false),
    ensureEncrypted: vi.fn(),
}))

vi.mock('@/services/aiRateLimiter', () => ({
    aiRateLimiter: {
        reportActualUsage: mocks.reportActualUsage,
    },
}))

import { getCloudModelPrice, PROVIDER_CONFIGS, THINKING_TOKEN_ALLOWANCE } from '@cannaguide/ai-core'
import { aiProviderService } from '@/services/aiProviderService'

const reservation = {
    endpoint: 'getStrainTips',
    month: '2025-01',
    date: '2025-01-15',
    estimatedTokens: 1600,
}

describe('aiProviderService usage reporting', () => {
    beforeEach(() => {
        localStorage.clear()
        mocks.getItem.mockClear()
        mocks.reportActualUsage.mockClear()
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it.each([
        [
            'openai',
            {
                choices: [{ message: { content: 'answer' } }],
                usage: { prompt_tokens: 3, completion_tokens: 4, total_tokens: 7 },
            },
        ],
        [
            'anthropic',
            {
                content: [{ type: 'text', text: 'answer' }],
                usage: { input_tokens: 3, output_tokens: 4 },
            },
        ],
    ] as const)(
        'reports usage against the reservation endpoint for %s',
        async (provider, payload) => {
            vi.stubGlobal(
                'fetch',
                vi.fn().mockResolvedValue({
                    ok: true,
                    json: async () => payload,
                }),
            )

            await expect(
                aiProviderService.generateTextWithProvider(
                    provider,
                    'system prompt',
                    'user prompt',
                    'text',
                    128,
                    reservation,
                ),
            ).resolves.toBe('answer')

            expect(mocks.reportActualUsage).toHaveBeenCalledWith(
                reservation.endpoint,
                expect.objectContaining({ totalTokens: 7 }),
                expect.any(Object),
                reservation,
            )
        },
    )

    const sentBody = async (
        provider: 'openai' | 'xai' | 'anthropic',
        task: 'json' | 'deepDive',
    ) => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                choices: [{ message: { content: '{}' } }],
                content: [{ type: 'text', text: '{}' }],
            }),
        })
        vi.stubGlobal('fetch', fetchMock)
        await aiProviderService.generateTextWithProvider(provider, 's', 'u', task, 100, reservation)
        const init = fetchMock.mock.calls[0]![1] as { body: string }
        return JSON.parse(init.body) as Record<string, unknown>
    }

    it.each(['openai', 'xai', 'anthropic'] as const)(
        'uses the deep-dive model of %s for a deep dive',
        async (provider) => {
            const { deepDive, json } = PROVIDER_CONFIGS[provider].models
            const effortOf = (body: Record<string, unknown>) =>
                provider === 'anthropic' ? body.output_config : body.reasoning_effort
            const expected = (effort?: string) => (provider === 'anthropic' ? { effort } : effort)

            const deep = await sentBody(provider, 'deepDive')
            expect(deep.model).toBe(deepDive.model)
            expect(effortOf(deep)).toEqual(expected(deepDive.effort))
            const plain = await sentBody(provider, 'json')
            expect(plain.model).toBe(json.model)
            expect(effortOf(plain)).toEqual(expected(json.effort))
        },
    )

    it('sends OpenAI the current limit field and opts out of storage', async () => {
        const body = await sentBody('openai', 'json')
        expect(body).toMatchObject({
            max_completion_tokens: 100 + THINKING_TOKEN_ALLOWANCE,
            store: false,
        })
        expect(body).not.toHaveProperty('max_tokens')
    })

    it('counts thinking that xAI reports only in the total as output', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    choices: [{ message: { content: 'answer' } }],
                    usage: { prompt_tokens: 3, completion_tokens: 4, total_tokens: 17 },
                }),
            }),
        )
        await aiProviderService.generateTextWithProvider('xai', 's', 'u', 'text', 9, reservation)
        expect(mocks.reportActualUsage).toHaveBeenCalledWith(
            reservation.endpoint,
            { promptTokens: 3, completionTokens: 14, totalTokens: 17 },
            getCloudModelPrice(PROVIDER_CONFIGS.xai.models.text.model),
            reservation,
        )
    })

    it('rejects a refused Claude answer, but counts its cost', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue({
                ok: true,
                json: async () => ({
                    stop_reason: 'refusal',
                    content: [{ type: 'text', text: 'Partial' }],
                    usage: { input_tokens: 100, output_tokens: 20 },
                }),
            }),
        )
        await expect(
            aiProviderService.generateTextWithProvider(
                'anthropic',
                's',
                'u',
                'text',
                9,
                reservation,
            ),
        ).rejects.toThrow('ai.error.generic')
        expect(mocks.reportActualUsage).toHaveBeenCalledWith(
            reservation.endpoint,
            { promptTokens: 100, completionTokens: 20, totalTokens: 120 },
            getCloudModelPrice(PROVIDER_CONFIGS.anthropic.models.text.model),
            reservation,
        )
    })

    it('lists OpenRouter as an opt-in provider while keeping Gemini as default', () => {
        expect(aiProviderService.getActiveProviderId()).toBe('gemini')
        expect(PROVIDER_CONFIGS.openrouter.unreleased).toBeUndefined()
        expect(aiProviderService.getAllProviders().map(({ id }) => id)).toEqual([
            'gemini',
            'openai',
            'xai',
            'anthropic',
            'openrouter',
        ])
        aiProviderService.setActiveProviderId('openrouter')
        expect(aiProviderService.getActiveProviderId()).toBe('openrouter')
    })
})
