import { redactApiKeys } from '@cannaguide/ai-core'

/** Debug log for a failed provider call, with provider API keys removed from the error. */
export const logProviderError = (label: string, error: unknown): void => {
    const text =
        error instanceof Error
            ? `${error.name}: ${error.message}\n${error.stack ?? ''}`
            : String(error)
    console.debug(label, redactApiKeys(text))
}
