/**
 * How much graphics memory the device has.
 *
 * On its own so that both the health report and the preload can ask. While it was part of the
 * health service, that service and the preload service imported each other.
 */
import { getGpuAdapterDescription } from '@/utils/browserApis'

export interface VramInfo {
    /** Detected VRAM in MB via WebGPU adapter (null if unavailable). */
    vramMB: number | null
    /** Whether the device was probed successfully. */
    probed: boolean
    /** GPU adapter description (if available). */
    adapterDescription: string | null
}

let cachedVramInfo: VramInfo | null = null

/** Minimum VRAM in MB to allow WebGPU model loading. Below this -> force WASM/quantized. */
export const MIN_VRAM_FOR_WEBGPU_MB = 4096

const unknownVram = (probed: boolean): VramInfo => ({
    vramMB: null,
    probed,
    adapterDescription: null,
})

const ADAPTER_TIMEOUT_MS = 3000

const requestAdapter = (gpu: GPU): Promise<GPUAdapter | null> =>
    Promise.race([
        gpu.requestAdapter(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), ADAPTER_TIMEOUT_MS)),
    ])

/** The largest buffer the adapter allows stands for the memory it can use. */
const readAdapter = (adapter: GPUAdapter): VramInfo => {
    const vramMB = Math.round((adapter.limits.maxBufferSize ?? 0) / (1024 * 1024)) || null
    const adapterDescription = getGpuAdapterDescription(adapter) ?? null
    console.debug('[LocalAI] GPU probe:', { vramMB, adapterDescription })
    return { vramMB, probed: true, adapterDescription }
}

const probe = async (): Promise<VramInfo> => {
    if (typeof navigator === 'undefined' || !('gpu' in navigator)) return unknownVram(false)
    try {
        const adapter = await requestAdapter(navigator.gpu as GPU)
        return adapter ? readAdapter(adapter) : unknownVram(true)
    } catch {
        return unknownVram(true)
    }
}

/**
 * Probe the graphics memory through the WebGPU adapter, once. Without WebGPU, or when the adapter
 * does not answer, the memory stays unknown.
 */
export const probeGpuVram = async (): Promise<VramInfo> => (cachedVramInfo ??= await probe())

/** Synchronous access to the last probed VRAM info (null if not yet probed). */
export const getCachedVramInfo = (): VramInfo | null => cachedVramInfo

/** Returns true if VRAM is known and below the safe threshold for WebGPU models. */
export const isVramInsufficient = (): boolean => {
    if (!cachedVramInfo?.probed || cachedVramInfo.vramMB === null) return false
    return cachedVramInfo.vramMB < MIN_VRAM_FOR_WEBGPU_MB
}

/** Reset the cached VRAM info (useful for tests). */
export const resetVramCache = (): void => {
    cachedVramInfo = null
}
