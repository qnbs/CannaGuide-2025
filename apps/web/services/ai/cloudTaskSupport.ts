import { PROVIDER_CONFIGS, type AiProvider, type CloudImageTask } from '@cannaguide/ai-core'

const MESSAGE_KEYS: Record<CloudImageTask, string> = {
    photo: 'ai.error.photoUnsupported',
    image: 'ai.error.imageUnsupported',
}

/** The selected provider cannot do the task here, and no other one may step in unasked. */
export class CloudTaskUnsupportedError extends Error {
    readonly providerLabel: string

    constructor(
        readonly task: CloudImageTask,
        provider: AiProvider,
    ) {
        super(MESSAGE_KEYS[task])
        this.name = 'CloudTaskUnsupportedError'
        this.providerLabel = PROVIDER_CONFIGS[provider].label
    }
}

export const assertProviderSupports = (provider: AiProvider, task: CloudImageTask): void => {
    if (!PROVIDER_CONFIGS[provider].models[task]) {
        throw new CloudTaskUnsupportedError(task, provider)
    }
}
