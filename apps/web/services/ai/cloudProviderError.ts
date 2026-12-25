import { PROVIDER_CONFIGS, type AiProvider } from '@cannaguide/ai-core'

const MESSAGE_KEYS = {
    invalidKey: 'ai.error.providerInvalidKey',
    noCredit: 'ai.error.providerNoCredit',
    keyLimit: 'ai.error.providerKeyLimit',
    blocked: 'ai.error.providerBlocked',
    refused: 'ai.error.providerRefused',
    modelUnavailable: 'ai.error.providerModelUnavailable',
    rateLimited: 'ai.error.providerRateLimited',
    unavailable: 'ai.error.providerUnavailable',
    timeout: 'ai.error.providerTimeout',
} as const

export type CloudFailureReason = keyof typeof MESSAGE_KEYS

/**
 * A cloud request that failed for a reason the user can act on. The message is a
 * locale key: nothing the provider wrote is kept, because it can quote the prompt.
 */
export class CloudProviderError extends Error {
    /** Values for the placeholders of the message. */
    readonly details: { provider: string; model: string }

    constructor(
        readonly reason: CloudFailureReason,
        provider: AiProvider,
        model: string,
    ) {
        super(MESSAGE_KEYS[reason])
        this.name = 'CloudProviderError'
        this.details = { provider: PROVIDER_CONFIGS[provider].label, model }
    }
}
