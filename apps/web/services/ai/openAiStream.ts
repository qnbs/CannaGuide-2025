import { isRecord, readChoice, readUsage } from '@/services/ai/openAiAnswer'
import type { OpenAiAnswer, OpenAiUsage } from '@/services/ai/openAiAnswer'

export type OnToken = (token: string, accumulated: string) => void

export interface StreamHandlers {
    onToken?: OnToken | undefined
    onUsage: (usage: OpenAiUsage) => void
    /** Called for every event, so a time limit can tell a slow answer from a dead one. */
    onEvent: () => void
    /** Turns the `error` of an event into the error to throw. */
    toError: (error: unknown) => Error
    /** Checked before buffered events and before returning so cancellation stops immediately. */
    signal?: AbortSignal | undefined
}

const parseEvent = (line: string): Record<string, unknown> | null => {
    // Everything else is a blank line or a keep-alive comment (": OPENROUTER PROCESSING").
    if (!line.startsWith('data:')) return null
    try {
        const event: unknown = JSON.parse(line.slice('data:'.length))
        return isRecord(event) ? event : null
    } catch {
        return null // "[DONE]"
    }
}

const splitChunk = (
    rest: string,
    decoder: TextDecoder,
    done: boolean,
    value: Uint8Array | undefined,
): { lines: string[]; nextRest: string } => {
    const text = rest + (done ? decoder.decode() : decoder.decode(value, { stream: true }))
    const lines = text.split('\n')
    const nextRest = done ? '' : (lines.pop() ?? '')
    return { lines, nextRest }
}

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
    const reader = body.getReader()
    const decoder = new TextDecoder()
    let rest = ''
    try {
        for (;;) {
            const { done, value } = await reader.read()
            const { lines, nextRest } = splitChunk(rest, decoder, done, value)
            rest = nextRest
            yield* lines
            if (done) return
        }
    } finally {
        // Also ends the request when the caller stops early.
        await reader.cancel().catch(() => undefined)
    }
}

const applyDelta = (
    event: Record<string, unknown>,
    answer: OpenAiAnswer,
    onToken: OnToken | undefined,
    toError: (error: unknown) => Error,
): void => {
    const { text, finishReason, error } = readChoice(event, 'delta')
    if (error !== undefined) throw toError(error)
    answer.finishReason = finishReason ?? answer.finishReason
    if (text) {
        answer.text += text
        onToken?.(text, answer.text)
    }
}

const applyEvent = (
    event: Record<string, unknown>,
    answer: OpenAiAnswer,
    { onToken, onUsage, onEvent, toError }: StreamHandlers,
): void => {
    onEvent()
    const usage = readUsage(event)
    if (usage) onUsage(usage)
    if (event['error']) throw toError(event['error'])
    applyDelta(event, answer, onToken, toError)
}

/** Reads a server-sent-events chat answer to its end. */
export const readOpenAiStream = async (
    body: ReadableStream<Uint8Array>,
    handlers: StreamHandlers,
): Promise<OpenAiAnswer> => {
    const answer: OpenAiAnswer = { text: '' }
    for await (const line of readLines(body)) {
        handlers.signal?.throwIfAborted()
        const event = parseEvent(line)
        if (event) applyEvent(event, answer, handlers)
    }
    handlers.signal?.throwIfAborted()
    return answer
}
