/**
 * The installed `@xenova/transformers` (2.17.2) runtime does not export
 * `AutoPipelineForText2Image`, so client-side SD-Turbo generation cannot run
 * until a library with a verified text-to-image pipeline is adopted (GH #1074).
 */
export const TEXT_TO_IMAGE_PIPELINE_CLASS = 'AutoPipelineForText2Image' as const

export interface TextToImagePipelineRuntime {
    AutoPipelineForText2Image: {
        from_pretrained: (modelId: string, options: Record<string, unknown>) => Promise<unknown>
    }
}

const isObjectLike = (value: unknown): value is object =>
    value !== null && (typeof value === 'object' || typeof value === 'function')

/**
 * Runtime guard shared by the image generation worker and parity tests to check
 * whether a loaded Transformers.js module exposes `AutoPipelineForText2Image.from_pretrained`.
 */
export const hasTextToImagePipelineExport = (
    runtime: unknown,
): runtime is TextToImagePipelineRuntime => {
    if (!isObjectLike(runtime)) return false
    const candidate: unknown = Reflect.get(runtime, TEXT_TO_IMAGE_PIPELINE_CLASS)
    return (
        isObjectLike(candidate) && typeof Reflect.get(candidate, 'from_pretrained') === 'function'
    )
}

/**
 * Synchronous capability flag for main-thread UI gating (avoids eagerly loading
 * the heavy Transformers.js bundle on mount). Guarded by `imageGenerationService.test.ts`
 * against the actual `@cannaguide/ai-core/ml` `loadTransformers()` export so any
 * future upgrade that adds `AutoPipelineForText2Image` fails CI until intentionally enabled.
 */
export const isTextToImagePipelineSupported = (): boolean => false
