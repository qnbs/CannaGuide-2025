/**
 * WebLLM Engine Lifecycle Service.
 *
 * Extracted from localAI.ts -- owns loading, eviction, inference, and
 * GPU mutex coordination for the @mlc-ai/web-llm runtime.
 */

import { captureLocalAiError } from '@/services/errorReporting'
import { loadWebLlm, ModelDownloadBlockedError } from '@cannaguide/ai-core/ml'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { getResolvedProfile } from './modelLoader'
import { reportModelDownloadBlocked } from './modelDownloadBlocked'
import { isWebLlmModelCached } from './webLlmCacheAdmission'
import { createInferenceTimer } from '../telemetry/telemetryService'
import {
    setEvictWebLlmHook,
    setRehydrateWebLlmHook,
    acquireGpu,
    releaseGpu,
} from '../device/gpuResourceManager'
import {
    reportWebLlmProgress,
    reportWebLlmReady,
    reportWebLlmError,
    resetWebLlmLoadingState,
} from '../cache/progressEmitter'
import { checkStorageQuota, isMobileDevice, getConnectionInfo } from '@/utils/browserApis'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LocalWebLlmEngine {
    chat: {
        completions: {
            create: (request: {
                messages: Array<{ role: 'user'; content: string }>
                temperature: number
                max_gen_len: number
                stream?: boolean
            }) => Promise<{
                choices?: Array<{
                    message?: { content?: string }
                }>
            }>
        }
    }
    /** Unload model weights from VRAM. Safe to call multiple times. */
    unload?: () => Promise<void>
}

/** Dependencies injected by the orchestrator (LocalAiService). */
export interface WebLlmDeps {
    /** Record an inference timer via the telemetry service. */
    createInferenceTimer: typeof createInferenceTimer
    /** Persist generated text to in-memory + IndexedDB caches. */
    persistGeneratedText: (prompt: string, content: string, model: string) => void
    /** Inference timeout in milliseconds. */
    timeoutMs: number
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Resolve the active WebLLM model ID via the progressive quantization profile. */
export const getWebLlmModelId = (): string | null => getResolvedProfile().webLlmModelId

const supportsWebGpu = (): boolean => typeof navigator !== 'undefined' && 'gpu' in navigator

/** Race a promise against a timeout. */
const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Inference timeout')), ms)
        promise.then(
            (value) => {
                clearTimeout(timer)
                resolve(value)
            },
            (error) => {
                clearTimeout(timer)
                reject(error)
            },
        )
    })

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

let enginePromise: Promise<LocalWebLlmEngine | null> | null = null
let evicted = false
let activeAbortController: AbortController | null = null
interface Download {
    engine: { unload: () => Promise<void> }
    stopped: boolean
}
/** The load in progress, if it may still download. */
let download: Download | null = null

/**
 * Aborts WebLLM's requests and leaves the aborted controller in place: unload() would drop it,
 * and the files WebLLM requests next would start without a signal (seen in 0.2.88).
 */
const abortRequests = async (engine: Download['engine']): Promise<void> => {
    const controller: unknown = Reflect.get(engine, 'reloadController')
    if (controller instanceof AbortController) controller.abort()
    else await engine.unload()
}

/**
 * Called when Local-Only Mode changes: switching it on stops a model download
 * under way (GH #700). A load that only reads the cache keeps running.
 */
export const applyLocalOnlyModeToWebLlm = async (): Promise<void> => {
    if (!isLocalOnlyMode() || !download) return
    download.stopped = true
    await abortRequests(download.engine)
}

/** Storage and connection checks before a download of 500 MB or more. */
const passesDownloadPreflight = async (signal: AbortSignal): Promise<boolean> => {
    const quota = await checkStorageQuota(500)
    if (signal.aborted) return false
    if (!quota.ok) {
        const avail = quota.availableMB !== null ? `${quota.availableMB}` : 'unknown'
        const errorMsg = `Insufficient storage for WebLLM model (${avail} MB available, ~500 MB needed)`
        reportWebLlmError(errorMsg)
        captureLocalAiError(new Error(errorMsg), { stage: 'webllm-storage-check' })
        return false
    }
    const conn = getConnectionInfo()
    if (conn.isCellular || conn.saveData) {
        console.debug('[WebLLM] Skipping auto-load on cellular/data-saver connection')
        return false
    }
    return true
}

/** A failed load that would need a download the mode no longer allows. */
const isDownloadStopped = async (modelId: string): Promise<boolean> => {
    if (!isLocalOnlyMode()) return false
    try {
        return !(await isWebLlmModelCached(await loadWebLlm(), modelId))
    } catch {
        // Without the library nothing is known: the retry path ends the load cleanly.
        return false
    }
}

interface WebLlmProgress {
    progress?: number | undefined
    text?: string | undefined
    timeElapsed?: number | undefined
}

const progressReporter =
    (loadStartTime: number, signal: AbortSignal) =>
    (report: WebLlmProgress): void => {
        if (signal.aborted) return
        const elapsed =
            typeof report.timeElapsed === 'number'
                ? report.timeElapsed
                : (performance.now() - loadStartTime) / 1000
        reportWebLlmProgress({
            progress: typeof report.progress === 'number' ? report.progress : 0,
            text: typeof report.text === 'string' ? report.text : '',
            timeElapsed: elapsed,
        })
        console.debug('[WebLLM]', report)
    }

/** Frees what a load that delivers no engine holds. */
const releaseEngine = async (engine: {
    unload?: (() => Promise<void>) | undefined
}): Promise<void> => {
    try {
        await engine.unload?.()
    } catch (error) {
        console.debug('[WebLLM] Could not unload the engine.', error)
    }
}

/** Clear the global pointer only when it still belongs to this attempt. */
const clearDownload = (attempt: Download): void => {
    if (download === attempt) download = null
}

/** False, with the engine released, when Local-Only Mode stopped or forbids the load. */
const reloadEngine = async (
    engine: Download['engine'] & { reload: (modelId: string) => Promise<void> },
    modelId: string,
    cached: boolean,
): Promise<boolean> => {
    const attempt = { engine, stopped: false }
    // An aborted reload may resolve without a loaded model, also when the mode is off again.
    const refused = (): boolean => attempt.stopped || (!cached && isLocalOnlyMode())
    download = cached ? null : attempt
    try {
        await engine.reload(modelId)
    } catch (error) {
        if (!refused()) {
            await releaseEngine(engine)
            throw error
        }
    } finally {
        clearDownload(attempt)
    }
    if (!refused()) return true
    await releaseEngine(engine)
    return false
}

/** Cache and permission state after the asynchronous admission checks. */
const cacheLoadRefused = (controller: AbortController, cached: boolean): boolean =>
    controller.signal.aborted || (!cached && isLocalOnlyMode())

/** One load; null when Local-Only Mode does not allow it (GH #700). */
const loadEngineOnce = async (
    modelId: string,
    loadStartTime: number,
    controller: AbortController,
): Promise<LocalWebLlmEngine | null> => {
    const webLlm = await loadWebLlm()
    if (controller.signal.aborted) return null
    // Also with the mode off: a load from the cache must survive the switch.
    const cached = await isWebLlmModelCached(webLlm, modelId)
    if (cacheLoadRefused(controller, cached)) return null
    const engine = new webLlm.MLCEngine({
        initProgressCallback: progressReporter(loadStartTime, controller.signal),
    })
    if (!(await reloadEngine(engine, modelId, cached))) return null
    // Safe cast: @mlc-ai/web-llm types diverge from LocalWebLlmEngine.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    return engine as unknown as LocalWebLlmEngine
}

/** Resets only the state still owned by this load. */
const clearLoad = (controller: AbortController, release: boolean): null => {
    if (activeAbortController !== controller) return null
    download = null
    activeAbortController = null
    enginePromise = null
    if (release) releaseGpu('webllm')
    return null
}

/** Resets the state of a load that will not deliver an engine. */
const abandonLoad = (controller: AbortController): null => clearLoad(controller, true)

/** Ends a load that Local-Only Mode does not allow; the caller falls back. */
const refuseDownload = (modelId: string, controller: AbortController): null => {
    reportModelDownloadBlocked(new ModelDownloadBlockedError(modelId))
    return abandonLoad(controller)
}

const giveUp = (error: unknown, controller: AbortController): null => {
    console.debug('[WebLLM] Unavailable after retries, falling back to Transformers.js.', error)
    reportWebLlmError('WebLLM failed to load after retries')
    return abandonLoad(controller)
}

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

interface LoadContext {
    modelId: string
    loadStartTime: number
    controller: AbortController
}

const RETRY = Symbol('webllm-retry')

type LoadAttemptResult = LocalWebLlmEngine | null | typeof RETRY

const finishLoadAttempt = async (
    engine: LocalWebLlmEngine | null,
    modelId: string,
    controller: AbortController,
): Promise<LocalWebLlmEngine | null> => {
    if (controller.signal.aborted) {
        if (engine) await releaseEngine(engine)
        return abandonLoad(controller)
    }
    if (!engine) return refuseDownload(modelId, controller)
    reportWebLlmReady()
    if (activeAbortController === controller) activeAbortController = null
    return engine
}

const handleLoadError = async (
    error: unknown,
    context: LoadContext,
    attempt: number,
    retries: number,
): Promise<null | typeof RETRY> => {
    const { modelId, controller } = context
    if (controller.signal.aborted) return abandonLoad(controller)
    const stopped = await isDownloadStopped(modelId)
    if (controller.signal.aborted) return abandonLoad(controller)
    if (stopped) return refuseDownload(modelId, controller)
    captureLocalAiError(error, { model: modelId, stage: 'webllm', retryAttempt: attempt })
    if (attempt >= retries) return giveUp(error, controller)
    return RETRY
}

const runLoadAttempt = async (
    context: LoadContext,
    attempt: number,
    retries: number,
): Promise<LoadAttemptResult> => {
    const { modelId, loadStartTime, controller } = context
    if (controller.signal.aborted) {
        console.debug('[WebLLM] Download cancelled by user')
        return abandonLoad(controller)
    }
    try {
        const engine = await loadEngineOnce(modelId, loadStartTime, controller)
        return finishLoadAttempt(engine, modelId, controller)
    } catch (error) {
        return handleLoadError(error, context, attempt, retries)
    }
}

const loadWithRetries = async (
    modelId: string,
    controller: AbortController,
): Promise<LocalWebLlmEngine | null> => {
    const retries = isMobileDevice() ? 1 : 2
    const context: LoadContext = { modelId, loadStartTime: performance.now(), controller }
    for (let attempt = 0; ; attempt++) {
        const result = await runLoadAttempt(context, attempt, retries)
        if (result !== RETRY) return result
        await pause(1000 * (attempt + 1))
    }
}

/** Cancel an in-progress WebLLM model download. */
export const cancelWebLlmDownload = (): void => {
    const wasLoading = activeAbortController !== null
    const stopping = download
    if (stopping) {
        stopping.stopped = true
        abortRequests(stopping.engine).catch((error: unknown) => {
            captureLocalAiError(error, { stage: 'webllm' })
        })
    }
    if (wasLoading) resetWebLlmLoadingState()
    if (activeAbortController) {
        activeAbortController.abort()
        activeAbortController = null
    }
    if (enginePromise) {
        enginePromise = null
        releaseGpu('webllm')
    }
}

/** Whether a download is currently in progress. */
export const isWebLlmDownloading = (): boolean => activeAbortController !== null

const evictEngine = async (): Promise<void> => {
    console.debug('[WebLLM] Evicting engine to free VRAM')
    const engine = enginePromise ? await enginePromise : null
    if (engine?.unload) {
        try {
            await engine.unload()
        } catch (error) {
            captureLocalAiError(error, { stage: 'webllm-eviction' })
        }
    }
    enginePromise = null
    evicted = true
    releaseGpu('webllm')
}

/** Acquire without letting a canceled waiter receive a late GPU grant. */
const acquireLoadGpu = async (controller: AbortController): Promise<boolean> => {
    try {
        await acquireGpu('webllm', 'normal', controller.signal)
        return !controller.signal.aborted
    } catch (error) {
        if (controller.signal.aborted) return false
        throw error
    }
}

/**
 * Load (or return cached) the WebLLM MLC engine.
 * Registers GPU mutex hooks on first call, retries up to 2x.
 */
export const loadWebLlmEngine = (): Promise<LocalWebLlmEngine | null> => {
    if (!supportsWebGpu()) return Promise.resolve(null)
    const webLlmId = getWebLlmModelId()
    if (!webLlmId) return Promise.resolve(null)

    if (!enginePromise) {
        setEvictWebLlmHook(() => evictEngine())
        setRehydrateWebLlmHook(() => {
            evicted = true
        })

        const controller = new AbortController()
        activeAbortController = controller
        enginePromise = (async () => {
            // Local-Only downloads nothing, so the download pre-flights do not apply.
            if (!isLocalOnlyMode() && !(await passesDownloadPreflight(controller.signal))) {
                // Forget the refusal: with the mode on, a cached model may load later.
                return clearLoad(controller, false)
            }
            if (!(await acquireLoadGpu(controller))) return abandonLoad(controller)
            return loadWithRetries(webLlmId, controller)
        })()
    }
    return enginePromise
}

/** Whether the WebLLM engine was evicted by the GPU mutex (for re-init detection). */
export const isWebLlmEvicted = (): boolean => evicted

/** Whether an error indicates the underlying GPU device was lost. */
const isDeviceLostError = (error: unknown): boolean =>
    error instanceof Error &&
    /device\s*lost|gpu.*lost|lost.*gpu|webgpu.*invalid|context\s*lost|out\s*of\s*memory|OOM|system\s*pressure|adapter.*lost|buffer.*exhausted/i.test(
        error.message,
    )

/** Generate text via WebLLM chat completions (single-shot, non-streaming). */
export const generateWithWebLlm = async (
    prompt: string,
    attempt: number,
    deps: WebLlmDeps,
): Promise<string | null> => {
    const engine = await loadWebLlmEngine()
    if (!engine) return null

    try {
        const timer = deps.createInferenceTimer()
        const response = await withTimeout(
            engine.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.5,
                max_gen_len: 512,
            }),
            deps.timeoutMs,
        )
        const content = response?.choices?.[0]?.message?.content
        if (typeof content !== 'string' || content.trim().length === 0) return null

        const activeId = getWebLlmModelId() ?? 'webllm-unknown'
        timer.stop({
            model: activeId,
            task: 'text-generation',
            backend: 'webllm',
            tokensGenerated: Math.ceil(content.length / 4),
        })
        deps.persistGeneratedText(prompt, content, activeId)
        return content
    } catch (error) {
        console.debug(`[WebLLM] Generation failed (attempt ${attempt + 1}), falling back.`, error)
        captureLocalAiError(error, {
            model: getWebLlmModelId() ?? 'webllm-unknown',
            stage: 'inference',
            retryAttempt: attempt,
        })
        // If the GPU device was lost, release the mutex immediately to prevent deadlock.
        // Without this, all subsequent acquireGpu('webllm') calls would queue forever
        // because releaseGpu is never invoked through the normal dispose/evict paths.
        if (isDeviceLostError(error)) {
            console.debug(
                '[WebLLM] GPU device lost during inference -- releasing mutex to prevent deadlock',
            )
            enginePromise = null
            releaseGpu('webllm')
        }
        return null
    }
}

/** Release the engine and reset state. Called from LocalAiService.dispose(). */
export const disposeWebLlm = (): void => {
    if (enginePromise) {
        releaseGpu('webllm')
    }
    enginePromise = null
    evicted = false
}
