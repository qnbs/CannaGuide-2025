/**
 * The installed `@xenova/transformers` (2.17.2) runtime does not export
 * `AutoPipelineForText2Image`, so client-side SD-Turbo generation cannot run
 * until a library with a verified text-to-image pipeline is adopted (GH #1074).
 */
export const TEXT_TO_IMAGE_PIPELINE_CLASS = 'AutoPipelineForText2Image' as const

/**
 * Runtime support flag guarded by `imageGenerationService.test.ts` against the
 * actually installed `@xenova/transformers` package exports.
 */
export const isTextToImagePipelineSupported = (): boolean => false
