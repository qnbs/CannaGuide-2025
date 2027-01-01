/**
 * Local-Only Mode and the WebLLM chat model (GH #700): a model that is fully in
 * the browser cache loads, anything that would need a download is refused.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const MODEL_ID = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC'
const BASE = 'https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f16_1-MLC/resolve/main/'
const WASM = 'https://raw.githubusercontent.com/mlc-ai/web-llm-libs/main/qwen.wasm'
type ProgressReport = {
    progress?: number | undefined
    text?: string | undefined
    timeElapsed?: number | undefined
}
type ProgressListener = (report: ProgressReport) => void

const engines = vi.hoisted(() => ({
    reload: vi.fn<(id: string) => Promise<void>>(),
    unload: vi.fn<() => Promise<void>>(),
    hasModelInCache: vi.fn<(id: string) => Promise<boolean>>(),
    modelList: [] as Record<string, unknown>[],
    progress: null as ProgressListener | null,
}))
const blocked = vi.hoisted(() => vi.fn())
const quota = vi.hoisted(() => vi.fn())

vi.mock('@cannaguide/ai-core/ml', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@cannaguide/ai-core/ml')>()),
    loadWebLlm: vi.fn(async () => ({
        MLCEngine: class {
            reloadController: AbortController | undefined
            reload = engines.reload
            unload = engines.unload
            constructor(config: { initProgressCallback: ProgressListener }) {
                engines.progress = config.initProgressCallback
            }
        },
        hasModelInCache: engines.hasModelInCache,
        prebuiltAppConfig: { model_list: engines.modelList },
    })),
}))
vi.mock('./modelDownloadBlocked', () => ({ reportModelDownloadBlocked: blocked }))
vi.mock('@/utils/browserApis', () => ({
    checkStorageQuota: quota,
    isMobileDevice: () => false,
    getConnectionInfo: () => ({ isCellular: false, saveData: false }),
}))
vi.mock('../device/gpuResourceManager', () => ({
    acquireGpu: vi.fn().mockImplementation(() => Promise.resolve()),
    releaseGpu: vi.fn(),
    setEvictWebLlmHook: vi.fn(),
    setRehydrateWebLlmHook: vi.fn(),
}))
vi.mock('./modelLoader', () => ({
    getResolvedProfile: () => ({ webLlmModelId: MODEL_ID }),
}))
vi.mock('../../errorReporting', () => ({ captureLocalAiError: vi.fn() }))
vi.mock('../cache/progressEmitter', () => ({
    reportWebLlmProgress: vi.fn(),
    reportWebLlmReady: vi.fn(),
    reportWebLlmError: vi.fn(),
    resetWebLlmLoadingState: vi.fn(),
}))

import { loadWebLlm } from '@cannaguide/ai-core/ml'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import {
    reportWebLlmError,
    reportWebLlmProgress,
    reportWebLlmReady,
    resetWebLlmLoadingState,
} from '../cache/progressEmitter'
import {
    applyLocalOnlyModeToWebLlm,
    cancelWebLlmDownload,
    disposeWebLlm,
    loadWebLlmEngine,
} from './webLlmService'

/** Cache Storage with the given URLs per cache name. */
const stubCaches = (entries: Record<string, Record<string, unknown>>): void => {
    vi.stubGlobal('caches', {
        open: async (name: string) => ({
            match: async (url: string) => {
                const body = entries[name]?.[url]
                return body === undefined ? undefined : new Response(JSON.stringify(body))
            },
        }),
    })
}

const completeCache = () => ({
    'webllm/config': { [`${BASE}mlc-chat-config.json`]: { tokenizer_files: ['tokenizer.json'] } },
    'webllm/model': { [`${BASE}tokenizer.json`]: {} },
    'webllm/wasm': { [WASM]: {} },
})

beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(navigator, 'gpu', { value: {}, configurable: true })
    engines.modelList.length = 0
    engines.progress = null
    engines.modelList.push({
        model_id: MODEL_ID,
        model: 'https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f16_1-MLC',
        model_lib: WASM,
    })
    engines.reload.mockImplementation(() => Promise.resolve())
    engines.unload.mockImplementation(() => Promise.resolve())
    engines.hasModelInCache.mockResolvedValue(true)
    quota.mockResolvedValue({ ok: true, availableMB: 5000 })
    stubCaches(completeCache())
    setLocalOnlyMode(true)
})

afterEach(() => {
    disposeWebLlm()
    setLocalOnlyMode(false)
    Reflect.deleteProperty(navigator, 'gpu')
    vi.unstubAllGlobals()
})

/** Like WebLLM: reload() creates its controller and settles later. */
const hangingReload = () => {
    const load: {
        engine?: { reloadController: AbortController | undefined }
        settle: () => void
    } = { settle: () => undefined }
    engines.reload.mockImplementation(function (this: NonNullable<typeof load.engine>) {
        load.engine = this
        this.reloadController = new AbortController()
        return new Promise<void>((resolve) => (load.settle = resolve))
    })
    return load
}

describe('WebLLM in Local-Only Mode', () => {
    it('loads a fully cached model, also with little free storage', async () => {
        quota.mockResolvedValue({ ok: false, availableMB: 10 })

        await expect(loadWebLlmEngine()).resolves.not.toBeNull()
        expect(engines.reload).toHaveBeenCalledWith(MODEL_ID)
        expect(blocked).not.toHaveBeenCalled()
    })

    it.each([
        ['weights', () => engines.hasModelInCache.mockResolvedValue(false)],
        ['config', () => stubCaches({ ...completeCache(), 'webllm/config': {} })],
        ['tokenizer', () => stubCaches({ ...completeCache(), 'webllm/model': {} })],
        ['model library', () => stubCaches({ ...completeCache(), 'webllm/wasm': {} })],
        [
            'record with a manifest it cannot check',
            () => (engines.modelList[0]!['model_manifest'] = 'manifest.json'),
        ],
    ])('does not start a load without the cached %s', async (_part, remove) => {
        remove()

        await expect(loadWebLlmEngine()).resolves.toBeNull()
        expect(engines.reload).not.toHaveBeenCalled()
        expect(blocked).toHaveBeenCalledTimes(1)
    })

    it('aborts a download under way and keeps the aborted signal, without a retry', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)
        const load = hangingReload()

        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        setLocalOnlyMode(true)
        await applyLocalOnlyModeToWebLlm()

        // unload() would drop the controller, and later files would start without a signal.
        expect(load.engine?.reloadController?.signal.aborted).toBe(true)
        expect(engines.unload).not.toHaveBeenCalled()
        load.settle()
        await expect(loading).resolves.toBeNull()
        expect(engines.unload).toHaveBeenCalledTimes(1)
        expect(engines.reload).toHaveBeenCalledTimes(1)
        expect(blocked).toHaveBeenCalledTimes(1)
    })

    it('cancels a download, disposes its late engine and allows a fresh load', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)
        const load = hangingReload()

        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        cancelWebLlmDownload()
        expect(vi.mocked(resetWebLlmLoadingState)).toHaveBeenCalledTimes(1)
        const progress = engines.progress
        expect(progress).not.toBeNull()
        progress?.({ progress: 1, text: 'late completion' })
        expect(vi.mocked(reportWebLlmProgress)).not.toHaveBeenCalled()
        expect(vi.mocked(reportWebLlmReady)).not.toHaveBeenCalled()

        const replacement = hangingReload()
        const freshLoad = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(2))
        expect(loadWebLlmEngine()).toBe(freshLoad)
        load.settle()

        await expect(loading).resolves.toBeNull()
        expect(load.engine?.reloadController?.signal.aborted).toBe(true)
        expect(engines.unload).toHaveBeenCalledTimes(1)
        expect(loadWebLlmEngine()).toBe(freshLoad)
        replacement.settle()
        await expect(freshLoad).resolves.not.toBeNull()
        expect(vi.mocked(reportWebLlmReady)).toHaveBeenCalledTimes(1)
    })

    it('aborts the SDK controller owned by a replacement load', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)
        const first = hangingReload()
        const firstLoad = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        cancelWebLlmDownload()

        const replacement = hangingReload()
        const replacementLoad = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(2))
        cancelWebLlmDownload()

        expect(replacement.engine?.reloadController?.signal.aborted).toBe(true)
        first.settle()
        replacement.settle()
        await expect(firstLoad).resolves.toBeNull()
        await expect(replacementLoad).resolves.toBeNull()
    })

    it('ignores a preflight result that arrives after cancellation', async () => {
        setLocalOnlyMode(false)
        let finish: (value: { ok: boolean; availableMB: number }) => void = () => undefined
        quota.mockImplementation(
            () =>
                new Promise<{ ok: boolean; availableMB: number }>((resolve) => {
                    finish = resolve
                }),
        )
        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(quota).toHaveBeenCalledTimes(1))

        cancelWebLlmDownload()
        finish({ ok: false, availableMB: 0 })

        await expect(loading).resolves.toBeNull()
        expect(vi.mocked(reportWebLlmError)).not.toHaveBeenCalled()
    })

    it('does not report a stopped load as ready when the mode is off again', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)
        const load = hangingReload()

        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        setLocalOnlyMode(true)
        await applyLocalOnlyModeToWebLlm()
        setLocalOnlyMode(false)
        load.settle()

        await expect(loading).resolves.toBeNull()
        engines.reload.mockImplementation(() => Promise.resolve())
        await expect(loadWebLlmEngine()).resolves.not.toBeNull()
    })

    it('unloads when WebLLM offers no controller to abort', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)
        let finish: () => void = () => undefined
        engines.reload.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)))

        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        setLocalOnlyMode(true)
        await applyLocalOnlyModeToWebLlm()

        expect(engines.unload).toHaveBeenCalled()
        finish()
        await expect(loading).resolves.toBeNull()
    })

    it('loads a cached model after a download was rejected for low storage', async () => {
        setLocalOnlyMode(false)
        quota.mockResolvedValue({ ok: false, availableMB: 10 })
        await expect(loadWebLlmEngine()).resolves.toBeNull()

        setLocalOnlyMode(true)

        await expect(loadWebLlmEngine()).resolves.not.toBeNull()
    })

    it('leaves a load from the cache running when the mode is switched on', async () => {
        setLocalOnlyMode(false)
        let finish: () => void = () => undefined
        engines.reload.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)))

        const loading = loadWebLlmEngine()
        await vi.waitFor(() => expect(engines.reload).toHaveBeenCalledTimes(1))
        setLocalOnlyMode(true)
        await applyLocalOnlyModeToWebLlm()
        finish()

        await expect(loading).resolves.not.toBeNull()
        expect(engines.unload).not.toHaveBeenCalled()
    })

    it('tries again later when the library itself could not be loaded', async () => {
        vi.mocked(loadWebLlm)
            .mockRejectedValueOnce(new Error('chunk not cached'))
            .mockRejectedValueOnce(new Error('chunk not cached'))
            .mockRejectedValueOnce(new Error('chunk not cached'))
            .mockRejectedValueOnce(new Error('chunk not cached'))
            .mockRejectedValueOnce(new Error('chunk not cached'))
            .mockRejectedValueOnce(new Error('chunk not cached'))

        await expect(loadWebLlmEngine()).resolves.toBeNull()
        await expect(loadWebLlmEngine()).resolves.not.toBeNull()
    })

    it('downloads as before with the mode off', async () => {
        setLocalOnlyMode(false)
        engines.hasModelInCache.mockResolvedValue(false)

        await expect(loadWebLlmEngine()).resolves.not.toBeNull()
        expect(engines.reload).toHaveBeenCalledWith(MODEL_ID)
    })
})
