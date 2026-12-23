import { redactApiKeys } from '@cannaguide/ai-core'

/** Everything worth reading in a rejection: SDKs and fetch wrappers do not always throw an Error. */
const describeError = (error: unknown): string => {
    if (error instanceof Error) {
        const cause = error.cause === undefined ? '' : `\ncause: ${describeValue(error.cause)}`
        return `${error.name}: ${error.message}\n${error.stack ?? ''}${cause}`
    }
    return describeValue(error)
}

const describeValue = (value: unknown): string => {
    if (typeof value === 'string' || value instanceof Error) return String(value)
    try {
        return JSON.stringify(value) || String(value)
    } catch {
        return String(value)
    }
}

/** Debug log for a failed provider call, with provider API keys removed from the error. */
export const logProviderError = (label: string, error: unknown): void => {
    console.debug(label, redactApiKeys(describeError(error)))
}
