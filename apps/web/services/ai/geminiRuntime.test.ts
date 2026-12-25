import { beforeEach, describe, expect, it, vi } from 'vitest'

const reportActualUsage = vi.hoisted(() => vi.fn())

vi.mock('@google/genai', () => ({
    GoogleGenAI: class {},
    HarmCategory: { HARM_CATEGORY_DANGEROUS_CONTENT: 'dangerous-content' },
    HarmBlockThreshold: { BLOCK_NONE: 'block-none' },
    ThinkingLevel: { LOW: 'LOW', MEDIUM: 'MEDIUM' },
}))

vi.mock('dompurify', () => ({
    default: { sanitize: (value: string) => value },
}))

vi.mock('@/services/apiKeyService', () => ({
    apiKeyService: { getApiKey: vi.fn() },
}))

vi.mock('@/services/aiRateLimiter', () => ({
    aiRateLimiter: { reportActualUsage },
}))

vi.mock('@cannaguide/ai-core', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@cannaguide/ai-core')>()),
    getCloudModelPrice: (model: string) =>
        model === 'gemini-test' ? { inputPer1MTokens: 1, outputPer1MTokens: 2 } : undefined,
    THINKING_TOKEN_ALLOWANCE: 1000,
}))

import {
    createGeminiClient,
    generateGeminiTextStreamed,
    generateGeminiContent,
    rethrowKnownGeminiError,
    withGeminiSafety,
} from '@/services/ai/geminiRuntime'
import { apiKeyService } from '@/services/apiKeyService'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { EgressBlockedError } from '@/services/net/egress'

type GeminiClient = Parameters<typeof generateGeminiTextStreamed>[0]['ai']

const reservation = {
    endpoint: 'getStrainTips',
    month: '2025-01',
    date: '2025-01-31',
    estimatedTokens: 1600,
}

describe('generateGeminiTextStreamed usage reconciliation', () => {
    beforeEach(() => {
        reportActualUsage.mockClear()
    })

    it('reports usage metadata collected from the completed stream once', async () => {
        const chunks = [
            { text: 'hello ' },
            {
                text: 'world',
                usageMetadata: {
                    promptTokenCount: 20,
                    candidatesTokenCount: 5,
                    // 3 of them thinking, which Google bills as output
                    totalTokenCount: 28,
                },
            },
        ]
        const ai = {
            models: {
                generateContentStream: vi.fn(async () => ({
                    async *[Symbol.asyncIterator]() {
                        yield* chunks
                    },
                })),
            },
        } as unknown as GeminiClient

        await expect(
            generateGeminiTextStreamed({
                ai,
                use: { model: 'gemini-test' },
                contents: 'prompt',
                reservation,
            }),
        ).resolves.toBe('hello world')

        expect(reportActualUsage).toHaveBeenCalledTimes(1)
        expect(reportActualUsage).toHaveBeenCalledWith(
            reservation.endpoint,
            { promptTokens: 20, completionTokens: 8, totalTokens: 28, thinkingTokens: 3 },
            { inputPer1MTokens: 1, outputPer1MTokens: 2 },
            reservation,
        )
    })

    it('reports usage from the non-streaming fallback response once', async () => {
        const ai = {
            models: {
                generateContent: vi.fn(async () => ({
                    text: 'fallback answer',
                    usageMetadata: {
                        promptTokenCount: 12,
                        candidatesTokenCount: 6,
                        totalTokenCount: 18,
                    },
                })),
            },
        } as unknown as GeminiClient

        await expect(
            generateGeminiTextStreamed({
                ai,
                use: { model: 'gemini-test' },
                contents: 'prompt',
                reservation,
            }),
        ).resolves.toBe('fallback answer')

        expect(reportActualUsage).toHaveBeenCalledTimes(1)
        expect(reportActualUsage).toHaveBeenCalledWith(
            reservation.endpoint,
            { promptTokens: 12, completionTokens: 6, totalTokens: 18, thinkingTokens: 0 },
            { inputPer1MTokens: 1, outputPer1MTokens: 2 },
            reservation,
        )
    })
})

describe('createGeminiClient (the request boundary of every Gemini SDK call)', () => {
    beforeEach(() => {
        setLocalOnlyMode(false)
        vi.mocked(apiKeyService.getApiKey).mockReset()
    })

    it('creates a client when Local-Only Mode is off', async () => {
        vi.mocked(apiKeyService.getApiKey).mockResolvedValue('key')
        await expect(createGeminiClient()).resolves.toBeDefined()
    })

    it('refuses in Local-Only Mode', async () => {
        vi.mocked(apiKeyService.getApiKey).mockResolvedValue('key')
        setLocalOnlyMode(true)
        await expect(createGeminiClient()).rejects.toBeInstanceOf(EgressBlockedError)
        setLocalOnlyMode(false)
    })

    it('refuses when Local-Only Mode is switched on while the key is read', async () => {
        vi.mocked(apiKeyService.getApiKey).mockImplementation(async () => {
            setLocalOnlyMode(true)
            return 'key'
        })
        await expect(createGeminiClient()).rejects.toBeInstanceOf(EgressBlockedError)
        setLocalOnlyMode(false)
    })
})

describe('Local-Only refusals of Gemini requests', () => {
    beforeEach(() => setLocalOnlyMode(false))

    it('keeps an EgressBlockedError instead of replacing it with a generic error key', () => {
        const refusal = new EgressBlockedError('https://generativelanguage.googleapis.com')
        const failure = new CloudProviderError('refused', 'openrouter', 'a/b')
        expect(() => rethrowKnownGeminiError(failure, 'ai.error.generic')).toThrow(failure)
        expect(() => rethrowKnownGeminiError(refusal, 'ai.error.generic')).toThrow(refusal)
        expect(() => rethrowKnownGeminiError(new Error('boom'), 'ai.error.generic')).toThrow(
            'ai.error.generic',
        )
    })
})

describe('the request-time gate of every Gemini request', () => {
    beforeEach(() => setLocalOnlyMode(false))

    it('refuses the first request in Local-Only Mode, after the client was created', async () => {
        const generateContent = vi.fn()
        const ai = { models: { generateContent } } as unknown as Parameters<
            typeof generateGeminiContent
        >[0]['ai']
        setLocalOnlyMode(true)
        await expect(
            generateGeminiContent({ ai, use: { model: 'gemini-test' }, contents: 'x' }),
        ).rejects.toBeInstanceOf(EgressBlockedError)
        expect(generateContent).not.toHaveBeenCalled()
        setLocalOnlyMode(false)
    })

    it('refuses a streamed request in Local-Only Mode', async () => {
        const generateContentStream = vi.fn()
        const ai = {
            models: { generateContent: vi.fn(), generateContentStream },
        } as unknown as GeminiClient
        setLocalOnlyMode(true)
        await expect(
            generateGeminiTextStreamed({
                ai,
                use: { model: 'gemini-test' },
                contents: 'x',
                reservation,
            }),
        ).rejects.toBeInstanceOf(EgressBlockedError)
        expect(generateContentStream).not.toHaveBeenCalled()
        setLocalOnlyMode(false)
    })
})

describe('the config of every Gemini request', () => {
    const send = async (use: Parameters<typeof generateGeminiContent>[0]['use']) => {
        setLocalOnlyMode(false)
        const generateContent = vi.fn().mockResolvedValue({ text: 'ok' })
        const ai = { models: { generateContent } } as unknown as GeminiClient
        await generateGeminiContent({ ai, use, contents: 'x', config: { maxOutputTokens: 10 } })
        return generateContent.mock.calls[0]![0] as { model: string; config: unknown }
    }

    it('asks Google not to store it, and leaves room for thinking', async () => {
        await expect(send({ model: 'gemini-test', effort: 'low' })).resolves.toMatchObject({
            model: 'gemini-test',
            config: {
                store: false,
                maxOutputTokens: 1010,
                thinkingConfig: { thinkingLevel: 'LOW' },
            },
        })
    })

    it('leaves the thinking level to the model when none is set', async () => {
        const { config } = await send({ model: 'gemini-test' })
        expect(config).not.toHaveProperty('thinkingConfig')
    })
})

describe('one request per Gemini SDK call', () => {
    beforeEach(() => setLocalOnlyMode(false))

    it('keeps output caps and prevents callers from enabling continuation', () => {
        expect(withGeminiSafety({ maxOutputTokens: 10 })).toMatchObject({
            maxOutputTokens: 10,
            automaticContinuation: false,
        })
        expect(withGeminiSafety({ automaticContinuation: true })).toMatchObject({
            automaticContinuation: false,
        })
    })

    it.each(['unary', 'streaming'])(
        'does not resend the prompt after a %s continuation',
        async (mode) => {
            const { GoogleGenAI } =
                await vi.importActual<typeof import('@google/genai')>('@google/genai')
            const fetch = vi.fn(async (): Promise<Response> => {
                const firstRequest = fetch.mock.calls.length === 1
                setLocalOnlyMode(true)
                const response = {
                    candidates: [
                        {
                            content: { role: 'model', parts: [{ text: 'partial answer' }] },
                            finishReason: firstRequest ? 'CONTINUATION' : 'STOP',
                            ...(firstRequest ? { continuationToken: 'next-hop' } : {}),
                        },
                    ],
                }
                return mode === 'streaming'
                    ? new Response(`data: ${JSON.stringify(response)}\n\n`, {
                          headers: { 'Content-Type': 'text/event-stream' },
                      })
                    : Response.json(response)
            })
            const ai = new GoogleGenAI({ apiKey: 'test-key', httpOptions: { fetch } })
            const input = { ai, use: { model: 'gemini-test' }, contents: 'test prompt' }

            try {
                if (mode === 'streaming') {
                    await expect(
                        generateGeminiTextStreamed({ ...input, reservation }),
                    ).resolves.toBe('partial answer')
                } else {
                    const response = await generateGeminiContent(input)
                    expect(response.text).toBe('partial answer')
                }
                expect(fetch).toHaveBeenCalledTimes(1)
            } finally {
                setLocalOnlyMode(false)
            }
        },
    )
})
