// The parts of an OpenAI-style chat answer the app reads, whole or streamed.

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null

export interface OpenAiUsage {
    prompt_tokens?: number
    total_tokens?: number
    /** OpenRouter only: what the request cost, in USD. */
    cost?: number
}

export interface OpenAiAnswer {
    text: string
    /** Why the answer ended; absent if the provider did not say. */
    finishReason?: string | undefined
}

const firstChoice = (body: unknown): Record<string, unknown> => {
    const choices = isRecord(body) ? body['choices'] : undefined
    const choice: unknown = Array.isArray(choices) ? choices[0] : undefined
    return isRecord(choice) ? choice : {}
}

/** Reads `message` of a whole answer, `delta` of a stream event. */
export const readChoice = (body: unknown, part: 'message' | 'delta'): OpenAiAnswer => {
    const choice = firstChoice(body)
    const message = choice[part]
    const content = isRecord(message) ? message['content'] : undefined
    const finishReason = choice['finish_reason']
    return {
        text: typeof content === 'string' ? content : '',
        finishReason: typeof finishReason === 'string' ? finishReason : undefined,
    }
}

const optionalNumber = (value: unknown): number | undefined =>
    typeof value === 'number' ? value : undefined

const buildUsage = (usage: Record<string, unknown>, total: number): OpenAiUsage => {
    const cost = optionalNumber(usage['cost'])
    return {
        prompt_tokens: optionalNumber(usage['prompt_tokens']) ?? 0,
        total_tokens: total,
        ...(cost === undefined ? {} : { cost }),
    }
}

export const readUsage = (body: unknown): OpenAiUsage | undefined => {
    const usage = isRecord(body) ? body['usage'] : undefined
    if (!isRecord(usage)) return undefined
    const total = optionalNumber(usage['total_tokens'])
    return total === undefined ? undefined : buildUsage(usage, total)
}
