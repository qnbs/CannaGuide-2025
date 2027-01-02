import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./modelLoader', () => ({
    loadTransformersPipeline: vi.fn(),
    clearPipelineCache: vi.fn(),
    evictIdlePipelines: vi.fn(),
    setPreferredModelOverride: vi.fn(),
    getResolvedProfile: vi.fn(() => ({
        transformersModelId: 'test-model',
        useQuantized: true,
        webLlmModelId: 'test-webllm',
    })),
}))

vi.mock('./webLlmService', () => ({
    disposeWebLlm: vi.fn(),
}))

vi.mock('../vision/diagnosisService', () => ({
    VISION_MODEL_ID: 'test-vision-model',
}))

vi.mock('@/services/errorReporting', () => ({
    captureLocalAiError: vi.fn(),
}))

vi.mock('../core/inferenceRouter', () => ({
    clearInferenceCache: vi.fn(),
}))

import { ModelDownloadBlockedError } from '@cannaguide/ai-core/ml'
import { LocalAiModelManager } from './modelManager'
import {
    loadTransformersPipeline,
    clearPipelineCache,
    setPreferredModelOverride,
} from './modelLoader'
import { disposeWebLlm } from './webLlmService'
import { captureLocalAiError } from '@/services/errorReporting'
import { clearInferenceCache } from '../core/inferenceRouter'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'

describe('LocalAiModelManager', () => {
    let manager: LocalAiModelManager

    beforeEach(() => {
        manager = new LocalAiModelManager()
        vi.clearAllMocks()
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('loads primary text model successfully', async () => {
        const mockPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline).mockResolvedValueOnce(mockPipeline)

        const result = await manager.loadTextPipeline()
        expect(result).toBe(mockPipeline)
        expect(loadTransformersPipeline).toHaveBeenCalledWith('text-generation', 'test-model', {
            quantized: true,
        })
    })

    it('falls back to ALT_TEXT_MODEL_ID on primary failure', async () => {
        const altPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline)
            .mockRejectedValueOnce(new Error('primary failed'))
            .mockResolvedValueOnce(altPipeline)

        const result = await manager.loadTextPipeline()
        expect(result).toBe(altPipeline)
        expect(loadTransformersPipeline).toHaveBeenCalledTimes(2)
        expect(loadTransformersPipeline).toHaveBeenLastCalledWith(
            'text-generation',
            'Xenova/Qwen2.5-0.5B-Instruct',
            { quantized: true },
        )
    })

    it('resets pipeline promise on double failure', async () => {
        vi.mocked(loadTransformersPipeline)
            .mockRejectedValueOnce(new Error('primary failed'))
            .mockRejectedValueOnce(new Error('alt failed'))

        await expect(manager.loadTextPipeline()).rejects.toThrow('alt failed')

        // Second call should retry (not return cached rejected promise)
        const freshPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline).mockResolvedValueOnce(freshPipeline)
        const result = await manager.loadTextPipeline()
        expect(result).toBe(freshPipeline)
    })

    it('loads vision pipeline successfully', async () => {
        const visionPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline).mockResolvedValueOnce(visionPipeline)

        const result = await manager.loadVisionPipeline()
        expect(result).toBe(visionPipeline)
        expect(loadTransformersPipeline).toHaveBeenCalledWith(
            'zero-shot-image-classification',
            'test-vision-model',
            { quantized: true },
        )
    })

    it('caches pipeline promises across calls', async () => {
        const mockPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline).mockResolvedValue(mockPipeline)

        await manager.loadTextPipeline()
        await manager.loadTextPipeline()
        expect(loadTransformersPipeline).toHaveBeenCalledTimes(1)
    })

    it('disposes all resources', () => {
        manager.dispose()
        expect(disposeWebLlm).toHaveBeenCalled()
        expect(clearPipelineCache).toHaveBeenCalled()
        expect(clearInferenceCache).toHaveBeenCalled()
    })

    it('in Local-Only Mode does not hand out a remembered load (GH #700)', async () => {
        const pending = new Promise<never>(() => undefined)
        vi.mocked(loadTransformersPipeline).mockReturnValueOnce(pending)
        void manager.loadVisionPipeline()

        setLocalOnlyMode(true)
        try {
            vi.mocked(loadTransformersPipeline).mockResolvedValueOnce(vi.fn())
            await manager.loadVisionPipeline()
            // The second request went through the loader, and so through the policy.
            expect(loadTransformersPipeline).toHaveBeenCalledTimes(2)
        } finally {
            setLocalOnlyMode(false)
        }
    })

    it('supports A -> B -> A model switching and disposes previous state', () => {
        manager.switchModel('model-b')
        manager.switchModel('auto')

        expect(disposeWebLlm).toHaveBeenCalledTimes(2)
        expect(clearPipelineCache).toHaveBeenCalledTimes(2)
        expect(clearInferenceCache).toHaveBeenCalledTimes(2)
        expect(setPreferredModelOverride).toHaveBeenNthCalledWith(1, 'model-b')
        expect(setPreferredModelOverride).toHaveBeenNthCalledWith(2, 'auto')
    })

    it('ignores stale primary failures after switchModel without overwriting the new load', async () => {
        let rejectFirst: (error: Error) => void = () => undefined
        const modelBPipeline = vi.fn()
        vi.mocked(loadTransformersPipeline)
            .mockReturnValueOnce(
                new Promise((_, reject) => {
                    rejectFirst = reject
                }),
            )
            .mockResolvedValueOnce(modelBPipeline)

        const staleLoad = manager.loadTextPipeline()
        manager.switchModel('model-b')
        const freshLoad = manager.loadTextPipeline()

        rejectFirst(new Error('stale abort'))
        await expect(staleLoad).rejects.toThrow('stale abort')
        await expect(freshLoad).resolves.toBe(modelBPipeline)
        // Only the two primary loads ran -- no stale fallback download for model A
        expect(loadTransformersPipeline).toHaveBeenCalledTimes(2)
        await expect(manager.loadTextPipeline()).resolves.toBe(modelBPipeline)
        expect(loadTransformersPipeline).toHaveBeenCalledTimes(2)
    })

    it('does not trigger fallback download or error telemetry on ModelDownloadBlockedError', async () => {
        vi.mocked(loadTransformersPipeline).mockRejectedValueOnce(
            new ModelDownloadBlockedError('test-model'),
        )

        await expect(manager.loadTextPipeline()).rejects.toBeInstanceOf(ModelDownloadBlockedError)
        expect(loadTransformersPipeline).toHaveBeenCalledTimes(1)
        expect(captureLocalAiError).not.toHaveBeenCalled()
    })
})
