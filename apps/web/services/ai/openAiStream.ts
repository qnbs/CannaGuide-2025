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

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
    const reader = body.getReader()
    const decoder = new TextDecoder()
    let rest = ''
    try {
        for (;;) {
            const { done, value } = await reader.read()
            rest += done ? decoder.decode() : decoder.decode(value, { stream: true })
            const lines = rest.split('\n')
            rest = done ? '' : (lines.pop() ?? '')
            yield* lines
            if (done) return
        }
    } finally {
        // Also ends the request when the caller stops early.
        await reader.cancel().catch(() => undefined)
    }
}

/** Reads a server-sent-events chat answer to its end. */
export const readOpenAiStream = async (
    body: ReadableStream<Uint8Array>,
    { onToken, onUsage, onEvent, toError }: StreamHandlers,
): Promise<OpenAiAnswer> => {
    const answer: OpenAiAnswer = { text: '' }
    for await (const line of readLines(body)) {
        const event = parseEvent(line)
        if (!event) continue
        onEvent()

        const usage = readUsage(event)
        if (usage) onUsage(usage)
        if (event['error']) throw toError(event['error'])

        const { text, finishReason } = readChoice(event, 'delta')
        answer.finishReason = finishReason ?? answer.finishReason
        if (text) {
            answer.text += text
            onToken?.(text, answer.text)
        }
    }
    return answer
}
