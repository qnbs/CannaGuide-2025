import { ModelDownloadBlockedError } from '@cannaguide/ai-core/ml'
import {
    loadTransformersPipeline,
    clearPipelineCache,
    evictIdlePipelines,
    getResolvedProfile,
    setPreferredModelOverride,
    type LocalAiPipeline,
} from './modelLoader'
import { disposeWebLlm } from './webLlmService'
import { VISION_MODEL_ID } from '../vision/diagnosisService'
import { captureLocalAiError } from '@/services/errorReporting'
import { clearInferenceCache } from '../core/inferenceRouter'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'

/** Fallback text model ID (always the lightweight 0.5B). */
const ALT_TEXT_MODEL_ID = 'Xenova/Qwen2.5-0.5B-Instruct'

const captureModelError = (error: unknown, model: string, stage: 'preload' | 'fallback'): void => {
    if (error instanceof ModelDownloadBlockedError) return
    captureLocalAiError(error, { model, stage })
}

/**
 * Manages model pipeline lifecycle: loading, caching, fallback, disposal.
 * Pipeline promises are cached so repeated calls re-use loading promises --
 * except in Local-Only Mode, where every call goes through
 * loadTransformersPipeline: a cached promise may be a download still under way,
 * which the Local-Only policy has to see first (GH #700).
 */
export class LocalAiModelManager {
    private textPipelinePromise: Promise<LocalAiPipeline> | null = null
    private visionPipelinePromise: Promise<LocalAiPipeline> | null = null
    private lifecycleGeneration = 0

    private clearTextIfCurrent(request: Promise<LocalAiPipeline>): void {
        if (this.textPipelinePromise === request) {
            this.textPipelinePromise = null
        }
    }

    private clearVisionIfCurrent(request: Promise<LocalAiPipeline>): void {
        if (this.visionPipelinePromise === request) {
            this.visionPipelinePromise = null
        }
    }

    private async fallbackTextPipeline(
        primaryId: string,
        primaryError: unknown,
        generation: number,
    ): Promise<LocalAiPipeline> {
        if (generation !== this.lifecycleGeneration) {
            throw primaryError
        }
        captureModelError(primaryError, primaryId, 'preload')
        if (primaryError instanceof ModelDownloadBlockedError) {
            throw primaryError
        }
        console.debug(
            '[LocalAI] Primary text model failed, retrying with alternate model.',
            primaryError,
        )
        try {
            return await loadTransformersPipeline('text-generation', ALT_TEXT_MODEL_ID, {
                quantized: true,
            })
        } catch (altError) {
            captureModelError(altError, ALT_TEXT_MODEL_ID, 'fallback')
            throw altError
        }
    }

    loadTextPipeline(): Promise<LocalAiPipeline> {
        if (!this.textPipelinePromise || isLocalOnlyMode()) {
            const generation = this.lifecycleGeneration
            const profile = getResolvedProfile()
            const primaryId = profile.transformersModelId
            const request = loadTransformersPipeline('text-generation', primaryId, {
                quantized: profile.useQuantized,
            }).catch(async (primaryError: unknown) => {
                try {
                    return await this.fallbackTextPipeline(primaryId, primaryError, generation)
                } catch (finalError) {
                    this.clearTextIfCurrent(request)
                    throw finalError
                }
            })
            this.textPipelinePromise = request
        }
        return this.textPipelinePromise
    }

    loadVisionPipeline(): Promise<LocalAiPipeline> {
        if (!this.visionPipelinePromise || isLocalOnlyMode()) {
            const request = loadTransformersPipeline(
                'zero-shot-image-classification',
                VISION_MODEL_ID,
                {
                    quantized: true,
                },
            ).catch((error: unknown) => {
                this.clearVisionIfCurrent(request)
                captureModelError(error, VISION_MODEL_ID, 'preload')
                throw error
            })
            this.visionPipelinePromise = request
        }
        return this.visionPipelinePromise
    }

    /** Release all loaded model pipelines and WebLLM engine to free GPU/WASM memory. */
    dispose(): void {
        this.lifecycleGeneration++
        disposeWebLlm()
        this.textPipelinePromise = null
        this.visionPipelinePromise = null
        clearPipelineCache()
        clearInferenceCache()
    }

    /**
     * Switch to a different LLM model by ID.
     * Disposes the current model pipelines and sets the new override so the
     * next `loadTextPipeline()` / WebLLM load picks up the new model.
     *
     * @param modelId - Catalog model ID or `'auto'` for GPU-tier-based selection.
     */
    switchModel(modelId: string): void {
        this.dispose()
        setPreferredModelOverride(modelId)
    }
}

// ── Idle Tab Cleanup ────────────────────────────────────────────────────────
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            evictIdlePipelines(2)
        }
    })
}
