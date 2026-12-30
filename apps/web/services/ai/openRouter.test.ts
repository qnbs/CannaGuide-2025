import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    localOnly: false,
    reportActualUsage: vi.fn(),
}))

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: () => mocks.localOnly,
}))
vi.mock('@/services/aiRateLimiter', () => ({
    aiRateLimiter: { reportActualUsage: mocks.reportActualUsage },
}))

import { PROVIDER_CONFIGS, THINKING_TOKEN_ALLOWANCE } from '@cannaguide/ai-core'
import { callOpenAiCompatible, STREAM_SILENCE_LIMIT_MS } from '@/services/ai/openAiCompatible'
import type { OpenAiCompatibleCall } from '@/services/ai/openAiCompatible'
import { EgressBlockedError } from '@/services/net/egress'
import { indexedDBStorage } from '@/stores/indexedDBStorage'

const MODEL = PROVIDER_CONFIGS.openrouter.models.text.model
const reservation = {
    endpoint: 'getStrainTips',
    month: '2027-01',
    date: '2027-01-15',
    estimatedTokens: 1600,
}

const ask = (overrides: Partial<OpenAiCompatibleCall> = {}): Promise<string> =>
    callOpenAiCompatible({
        provider: 'openrouter',
        apiKey: 'test-key',
        use: PROVIDER_CONFIGS.openrouter.models.text,
        messages: [{ role: 'user', content: 'How often should I water?' }],
        jsonMode: false,
        maxTokens: 100,
        reservation,
        ...overrides,
    })

const delta = (content: string, finishReason: string | null = null) => ({
    choices: [{ delta: { content }, finish_reason: finishReason }],
})
const sse = (...events: unknown[]): string =>
    [...events.map((event) => `data: ${JSON.stringify(event)}`), 'data: [DONE]', ''].join('\n\n')

const streamOf = (...chunks: Uint8Array[]): ReadableStream<Uint8Array> =>
    new ReadableStream({
        start(controller) {
            for (const chunk of chunks) controller.enqueue(chunk)
            controller.close()
        },
    })
const encode = (text: string): Uint8Array => new TextEncoder().encode(text)

const respond = (body: ConstructorParameters<typeof Response>[0], init?: ResponseInit) => {
    const fetchMock = vi.fn((_url: string, _init: RequestInit) =>
        Promise.resolve(new Response(body, init)),
    )
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}
const respondWithError = (
    status: number,
    error: Record<string, unknown> = {},
    headers: Record<string, string> = {},
) => respond(JSON.stringify({ error: { code: status, ...error } }), { status, headers })

/** A request that stays open until it is aborted, after sending `first`. */
const respondAndHang = (first = '') => {
    const fetchMock = vi.fn((_url: string, init: RequestInit) => {
        const body = new ReadableStream<Uint8Array>({
            start(controller) {
                if (first) controller.enqueue(encode(first))
                init.signal?.addEventListener('abort', () => controller.error(init.signal?.reason))
            },
        })
        return Promise.resolve(new Response(body))
    })
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

beforeEach(() => {
    mocks.localOnly = false
    mocks.reportActualUsage.mockClear()
})
afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('OpenRouter request', () => {
    const sent = async (overrides: Partial<OpenAiCompatibleCall> = {}) => {
        const fetchMock = respond(sse(delta('{}', 'stop')))
        await ask(overrides)
        const firstCall = fetchMock.mock.calls[0]
        if (!firstCall) throw new Error('expected fetch to be called')
        const [url, init] = firstCall
        return { url, init, body: JSON.parse(String(init.body)) as Record<string, unknown> }
    }

    it('denies data collection and names one model, with no fallback list', async () => {
        const { url, init, body } = await sent()
        expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
        expect(init.headers).toEqual({
            'Content-Type': 'application/json',
            Authorization: 'Bearer test-key',
        })
        expect(body).toEqual({
            model: MODEL,
            messages: [{ role: 'user', content: 'How often should I water?' }],
            reasoning_effort: 'low',
            max_tokens: 100 + THINKING_TOKEN_ALLOWANCE,
            stream: true,
            provider: { data_collection: 'deny' },
        })
    })

    it('goes only to hosts with JSON mode when JSON is needed', async () => {
        const { body } = await sent({ jsonMode: true })
        expect(body).toMatchObject({
            response_format: { type: 'json_object' },
            provider: { data_collection: 'deny', require_parameters: true },
        })
    })

    it('sends nothing in Local-Only Mode', async () => {
        const fetchMock = respond(sse(delta('answer', 'stop')))
        mocks.localOnly = true
        await expect(ask()).rejects.toBeInstanceOf(EgressBlockedError)
        expect(fetchMock).not.toHaveBeenCalled()
    })
})

describe('OpenRouter stream', () => {
    it('puts the answer together when chunks split lines and characters', async () => {
        const bytes = encode(
            `: OPENROUTER PROCESSING\n\n${sse(delta('Gie\u00dfe '), delta('selten.', 'stop'))}`,
        )
        const chunks = Array.from(bytes, (byte) => Uint8Array.of(byte))
        const onToken = vi.fn()
        respond(streamOf(...chunks))
        await expect(ask({ onToken })).resolves.toBe('Gie\u00dfe selten.')
        expect(onToken.mock.calls).toEqual([
            ['Gie\u00dfe ', 'Gie\u00dfe '],
            ['selten.', 'Gie\u00dfe selten.'],
        ])
    })

    it('knows the live price at the first answer, before the settings were opened', async () => {
        const model = 'vendor/known-only-from-the-catalog'
        const pricing = { promptPer1M: 1, completionPer1M: 2 }
        const getItem = vi
            .spyOn(indexedDBStorage, 'getItem')
            .mockResolvedValue(
                JSON.stringify({ fetchedAt: 1, models: [{ id: model, name: 'Known', pricing }] }),
            )
        const usage = { prompt_tokens: 3, total_tokens: 17 }
        respond(sse({ ...delta('answer', 'stop'), usage }))

        await ask({ use: { ...PROVIDER_CONFIGS.openrouter.models.text, model } })

        expect(mocks.reportActualUsage).toHaveBeenCalledOnce()
        expect(mocks.reportActualUsage.mock.calls[0]?.[2]).toEqual({
            inputPer1MTokens: 1,
            outputPer1MTokens: 2,
        })
        getItem.mockRestore()
    })

    it('reports the usage once, with the cost OpenRouter charged', async () => {
        const usage = { prompt_tokens: 3, completion_tokens: 14, total_tokens: 17, cost: 0.002 }
        respond(
            sse(
                { ...delta('answer'), usage: { prompt_tokens: 3, total_tokens: 5 } },
                { ...delta('', 'stop'), usage },
            ),
        )
        await ask()
        expect(mocks.reportActualUsage).toHaveBeenCalledOnce()
        expect(mocks.reportActualUsage).toHaveBeenCalledWith(
            reservation.endpoint,
            { promptTokens: 3, completionTokens: 14, totalTokens: 17, chargedUsd: 0.002 },
            expect.any(Object),
            reservation,
        )
    })

    it.each([
        ['an error event', sse({ ...delta('Part'), error: { code: 502 } }), 'providerUnavailable'],
        [
            'a choice-level error',
            sse({
                choices: [
                    {
                        delta: { content: 'Part' },
                        finish_reason: 'error',
                        error: { code: 429 },
                    },
                ],
            }),
            'providerRateLimited',
        ],
        ['an error finish reason', sse(delta('Part', 'error')), 'providerUnavailable'],
        [
            'a broken connection',
            `data: ${JSON.stringify(delta('Part'))}\n\n`,
            'providerUnavailable',
        ],
        ['a content filter', sse(delta('Part', 'content_filter')), 'providerRefused'],
        ['an empty answer', sse(delta('', 'stop')), 'generic'],
    ])('does not pass off %s as an answer', async (_name, body, key) => {
        respond(body)
        await expect(ask()).rejects.toThrow(`ai.error.${key}`)
    })
})

describe('OpenRouter cancellation and time limit', () => {
    it('ends the request when the caller cancels', async () => {
        const fetchMock = respondAndHang(`data: ${JSON.stringify(delta('Part'))}\n\n`)
        const controller = new AbortController()
        const onToken = vi.fn(() => controller.abort())
        await expect(ask({ signal: controller.signal, onToken })).rejects.toMatchObject({
            name: 'AbortError',
        })
        expect(onToken).toHaveBeenCalledOnce()
        const firstCall = fetchMock.mock.calls[0]
        expect(firstCall?.[1].signal?.aborted).toBe(true)
    })

    it('stops buffered events in the same chunk once the caller cancels', async () => {
        respond(sse(delta('First'), delta('Second', 'stop')))
        const controller = new AbortController()
        const onToken = vi.fn(() => controller.abort())
        await expect(ask({ signal: controller.signal, onToken })).rejects.toMatchObject({
            name: 'AbortError',
        })
        expect(onToken).toHaveBeenCalledOnce()
    })

    it('preserves caller cancellation while reading an error response body', async () => {
        const controller = new AbortController()
        const body = new ReadableStream<Uint8Array>({
            start(streamController) {
                controller.signal.addEventListener('abort', () =>
                    streamController.error(controller.signal.reason),
                )
            },
        })
        vi.stubGlobal(
            'fetch',
            vi.fn(() => {
                queueMicrotask(() => controller.abort())
                return Promise.resolve(new Response(body, { status: 502 }))
            }),
        )
        await expect(ask({ signal: controller.signal })).rejects.toMatchObject({
            name: 'AbortError',
        })
    })

    it('gives up on a model that stays silent, keep-alive comments aside', async () => {
        vi.useFakeTimers()
        respondAndHang(': OPENROUTER PROCESSING\n\n')
        const failure = expect(ask()).rejects.toMatchObject({
            message: 'ai.error.providerTimeout',
            details: { provider: 'OpenRouter', model: MODEL },
        })
        await vi.advanceTimersByTimeAsync(STREAM_SILENCE_LIMIT_MS)
        await failure
    })

    it('waits longer than the limit while the model keeps sending', async () => {
        vi.useFakeTimers()
        const step = STREAM_SILENCE_LIMIT_MS * 0.75
        const events = [delta('a'), delta('b'), delta('c', 'stop')]
        const body = new ReadableStream<Uint8Array>({
            start(controller) {
                events.forEach((event, index) => {
                    setTimeout(
                        () => controller.enqueue(encode(`data: ${JSON.stringify(event)}\n\n`)),
                        step * (index + 1),
                    )
                })
                setTimeout(() => controller.close(), step * events.length + 1)
            },
        })
        respond(body)
        const answer = ask()
        await vi.advanceTimersByTimeAsync(step * events.length + 1)
        await expect(answer).resolves.toBe('abc')
        expect(vi.getTimerCount()).toBe(0)
    })
})

describe('OpenRouter refusals', () => {
    it.each([
        ['an invalid key', 401, {}, 'providerInvalidKey'],
        ['no credit', 402, {}, 'providerNoCredit'],
        [
            'a spent key limit',
            403,
            { metadata: { limit_source: 'openrouter_key_limit' } },
            'providerKeyLimit',
        ],
        [
            'a moderated prompt',
            403,
            { metadata: { reasons: ['drugs'], flagged_input: 'How often' } },
            'providerRefused',
        ],
        ['missing permissions', 403, {}, 'providerBlocked'],
        ['a removed model', 404, {}, 'providerModelUnavailable'],
        [
            'an unknown model id',
            400,
            { message: 'x/y is not a valid model ID' },
            'providerModelUnavailable',
        ],
        ['a used-up limit', 429, {}, 'providerRateLimited'],
        ['no host', 503, {}, 'providerUnavailable'],
    ])('explains %s', async (_name, status, error, key) => {
        const fetchMock = respondWithError(status, error)
        await expect(ask()).rejects.toThrow(`ai.error.${key}`)
        // Never a second, possibly billed, attempt.
        expect(fetchMock).toHaveBeenCalledOnce()
    })

    it.each([429, 402])('counts down a short wait after a %i', async (status) => {
        respondWithError(status, {}, { 'Retry-After': '12' })
        await expect(ask()).rejects.toThrow('ai.error.rateLimited:12')
    })

    it('does not count down the hours until a daily limit resets', async () => {
        const reset = String(Date.now() + 6 * 60 * 60 * 1000)
        respondWithError(429, {}, { 'X-RateLimit-Reset': reset })
        await expect(ask()).rejects.toThrow('ai.error.providerRateLimited')
    })

    it('keeps nothing the provider wrote, because it can quote the prompt', async () => {
        respondWithError(400, { message: 'bad input: How often should I water?' })
        await expect(ask()).rejects.toThrow(/^API error 400$/)
    })
})
