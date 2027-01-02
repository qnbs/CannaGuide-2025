import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModelDownloadBlockedError } from '@cannaguide/ai-core/ml'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import { reportModelDownloadBlocked } from '../models/modelDownloadBlocked'

const transformers = vi.hoisted(() => ({
    pipeline: vi.fn(),
    env: { allowLocalModels: false, allowRemoteModels: true } as Record<string, unknown>,
}))
// The library itself is replaced, so the real modelLoader applies the policy to this env.
vi.mock('@cannaguide/ai-core/ml', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@cannaguide/ai-core/ml')>()),
    loadTransformers: () => Promise.resolve(transformers),
}))
vi.mock('../models/modelDownloadBlocked', () => ({ reportModelDownloadBlocked: vi.fn() }))
vi.mock('../device/gpuResourceManager', () => ({
    acquireGpu: vi.fn(() => Promise.resolve()),
    releaseGpu: vi.fn(),
}))
const captureLocalAiError = vi.hoisted(() => vi.fn())
vi.mock('@/services/errorReporting', () => ({ captureLocalAiError }))

describe('whisperService in Local-Only Mode (GH #700)', () => {
    afterEach(() => {
        setLocalOnlyMode(false)
        vi.unstubAllGlobals()
        transformers.pipeline.mockReset()
    })

    it('does not download the speech model, and says why once', async () => {
        setLocalOnlyMode(true)
        // jsdom has no AudioContext; Whisper needs one to be offered at all.
        vi.stubGlobal('AudioContext', class {})
        const { transcribe, isWhisperAvailable } = await import('./whisperService')
        expect(isWhisperAvailable()).toBe(true)

        // The typed refusal reaches the caller, and is no telemetry event.
        await expect(transcribe(new Float32Array([0.1, 0.2]))).rejects.toBeInstanceOf(
            ModelDownloadBlockedError,
        )
        expect(captureLocalAiError).not.toHaveBeenCalled()

        expect(transformers.pipeline).not.toHaveBeenCalled()
        expect(transformers.env.allowRemoteModels).toBe(false)
        expect(reportModelDownloadBlocked).toHaveBeenCalledWith(
            expect.any(ModelDownloadBlockedError),
        )
    })

    it('reports a failed load to telemetry once, not again from transcribe', async () => {
        vi.stubGlobal('AudioContext', class {})
        transformers.pipeline.mockRejectedValueOnce(new Error('WebGPU context lost'))
        captureLocalAiError.mockClear()
        const { transcribe } = await import('./whisperService')

        await expect(transcribe(new Float32Array([0.1]))).rejects.toThrow(/failed to load/)

        expect(captureLocalAiError).toHaveBeenCalledTimes(1)
    })

    it('discards and disposes an in-flight download if Local-Only Mode turns on mid-load (GH #1079)', async () => {
        vi.stubGlobal('AudioContext', class {})
        const disposeMock = vi.fn(() => Promise.resolve())
        const fakePipeline = Object.assign(() => Promise.resolve({ text: 'late' }), {
            dispose: disposeMock,
        })
        let resolvePipeline: (value: unknown) => void = () => undefined
        transformers.pipeline.mockReturnValueOnce(
            new Promise((resolve) => {
                resolvePipeline = resolve
            }),
        )
        captureLocalAiError.mockClear()
        const { transcribe, getStatus } = await import('./whisperService')

        const pending = transcribe(new Float32Array([0.1, 0.2]))
        await vi.waitFor(() => expect(transformers.pipeline).toHaveBeenCalledTimes(1))

        setLocalOnlyMode(true)
        resolvePipeline(fakePipeline)

        await expect(pending).rejects.toBeInstanceOf(ModelDownloadBlockedError)
        expect(disposeMock).toHaveBeenCalledTimes(1)
        expect(getStatus().ready).toBe(false)
        expect(captureLocalAiError).not.toHaveBeenCalled()
    })

    // Last: a loaded model stays loaded.
    it('loads the model when the mode is switched off during the cache lookup (GH #1079)', async () => {
        setLocalOnlyMode(true)
        vi.stubGlobal('AudioContext', class {})
        vi.stubGlobal('caches', {
            open: () => {
                setLocalOnlyMode(false)
                return Promise.resolve({ match: () => Promise.resolve() })
            },
        })
        transformers.pipeline.mockResolvedValue(() => Promise.resolve({ text: 'water plant one' }))
        const { transcribe } = await import('./whisperService')

        await expect(transcribe(new Float32Array([0.1]))).resolves.toMatchObject({
            text: 'water plant one',
        })
        expect(transformers.env.allowRemoteModels).toBe(true)
    })
})
