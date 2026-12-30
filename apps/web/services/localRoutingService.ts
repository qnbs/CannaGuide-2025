/**
 * localRoutingService.ts
 * ---------------------
 * Routing infrastructure for the AI service layer.
 *
 * Decides whether an AI request should be handled by the cloud provider,
 * the on-device local-AI stack, or the heuristic fallback layer.
 *
 * Extracted from aiService.ts (Phase 2 -- Core Decoupling).
 */
import type { AiProvider, CloudImageTask } from '@cannaguide/ai-core'
import { assertProviderSupports, CloudTaskUnsupportedError } from '@/services/ai/cloudTaskSupport'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import { logProviderError } from '@/utils/logProviderError'
import {
    localAiPreloadService,
    setEcoModeExplicit,
    registerModeAccessors,
    isEcoMode,
    isCriticalBattery,
} from '@/services/local-ai'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { captureLocalAiError } from '@/services/errorReporting'
import { withHeuristicOnError } from '@/services/localHeuristicFallback'
import { aiConsentService } from '@/services/aiConsentService'
import type { AiMode } from '@/types'

const DYNAMIC_IMPORT_TIMEOUT_MS = 15_000

// ── Lazy service loaders ──────────────────────────────────

export const getGeminiService = async (): Promise<
    (typeof import('@/services/geminiService'))['geminiService']
> => {
    const { geminiService } = await import('@/services/geminiService')
    return geminiService
}

export const getLocalAiService = async (): Promise<
    (typeof import('@/services/local-ai'))['localAiService']
> => {
    const importPromise = import('@/services/local-ai').then((m) => m.localAiService)
    const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
            () => reject(new Error('Local AI dynamic import timeout')),
            DYNAMIC_IMPORT_TIMEOUT_MS,
        ),
    )
    return Promise.race([importPromise, timeoutPromise])
}

// ── AI mode state ─────────────────────────────────────────

/** True when the device is offline or has no usable network. */
const isOffline = (): boolean => typeof navigator !== 'undefined' && navigator.onLine === false

let _aiMode: AiMode = 'hybrid'

// Register accessors so the eco module can read/write mode without circular deps
registerModeAccessors(
    () => _aiMode,
    (mode: string) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        _aiMode = mode as AiMode
    },
)

/** Called from the listener middleware whenever the setting changes. */
export const setAiMode = (mode: AiMode): void => {
    _aiMode = mode
    setEcoModeExplicit(mode === 'eco')
}

/** Returns the current AI execution mode. */
export const getAiMode = (): AiMode => _aiMode

/** Re-export for convenience. */
export { isEcoMode }

// ── Routing decisions ─────────────────────────────────────

/**
 * Determines whether to use the local AI stack instead of the cloud API.
 *
 * - **localOnlyMode**: always route locally (privacy mode -- no outbound traffic)
 * - **local**:  always route locally (device-only)
 * - **eco**:    always route locally, but only 0.5B model + rule-based heuristics
 * - **cloud**:  only route locally when the device is offline
 * - **hybrid**: route locally when offline OR when local models are pre-loaded
 */
export const shouldRouteLocally = (): boolean => {
    // Critical battery: force cloud/heuristic, never run local ML inference
    if (isCriticalBattery() && !isOffline()) return false
    if (isLocalOnlyMode()) return true
    if (_aiMode === 'local' || _aiMode === 'eco') return true
    if (_aiMode === 'cloud') return isOffline()
    // hybrid: original smart-routing logic
    return isOffline() || localAiPreloadService.isReady()
}

/**
 * Wraps a cloud AI call with an automatic fallback to the local AI stack.
 * If the cloud call throws (network error, quota, invalid key, ...)
 * the `localFallback` callback is invoked instead so the user always
 * gets a response.
 *
 * In **local** or **localOnlyMode** the cloud call is never attempted.
 *
 * Before the first cloud call to a provider the user is prompted for
 * per-provider data-transmission consent (GDPR Art. 6/7). Denial routes
 * to the local fallback without making any network request.
 */
const getActiveProvider = async (): Promise<AiProvider> => {
    const { aiProviderService } = await import('@/services/aiProviderService')
    return aiProviderService.getActiveProviderId()
}

/**
 * Per-provider data-transmission consent (GDPR Art. 6/7).
 *
 * Resolves false when the user declines, so the caller routes to the local
 * fallback without ever touching the network. Consent is persisted per provider,
 * so the prompt appears once.
 */
const ensureProviderConsent = async (): Promise<boolean> => {
    const activeProvider = await getActiveProvider()
    if (aiConsentService.hasProviderConsent(activeProvider)) return true

    const { useUIStore } = await import('@/stores/useUIStore')
    const granted = await useUIStore.getState().requestProviderConsent(activeProvider)
    if (!granted) return false

    aiConsentService.grantProviderConsent(activeProvider)
    return true
}

/** No cloud call is attempted at all in these modes. */
const isCloudDisabled = (): boolean => _aiMode === 'local' || _aiMode === 'eco' || isLocalOnlyMode()

/**
 * Whether an AI call made now would first ask the user to agree. Only something the user
 * started may ask; a service that works by itself answers on the device then (GH #1105).
 */
export const wouldAskForConsent = async (): Promise<boolean> => {
    if (shouldRouteLocally() || isCloudDisabled()) return false
    return !aiConsentService.hasProviderConsent(await getActiveProvider())
}

/**
 * Rejects with CloudTaskUnsupportedError when the call would go to the cloud and the
 * selected provider cannot do the task. Calls answered on the device pass.
 */
export const assertSelectedProviderSupports = async (task: CloudImageTask): Promise<void> => {
    if (shouldRouteLocally() || isCloudDisabled()) return
    const { aiProviderService } = await import('@/services/aiProviderService')
    assertProviderSupports(aiProviderService.getActiveProviderId(), task)
}

/** The locale key and its values, for a failure the user can do something about. */
const describeForUser = (error: unknown): [key: string, values: Record<string, string>] | null => {
    if (error instanceof CloudProviderError) return [error.message, error.details]
    const [key, seconds = '60'] = (error instanceof Error ? error.message : String(error)).split(
        ':',
    )
    return key === 'ai.error.rateLimited' ? [key, { seconds }] : null
}

/** Tells the user why the provider did not answer, before the local answer replaces it. */
const notifyIfActionable = async (error: unknown): Promise<void> => {
    const description = describeForUser(error)
    if (!description) return
    const { useUIStore } = await import('@/stores/useUIStore')
    const { getT } = await import('@/i18n')
    useUIStore.getState().addNotification({
        message: getT()(...description),
        type: 'error',
    })
}

const runConsentedCloud = async <T>(
    cloudFn: () => Promise<T>,
    localFallback: () => T | Promise<T>,
): Promise<T> => {
    // The consent gate sits inside the try deliberately. A failing dynamic
    // import, a throwing provider lookup or a rejected prompt must land in the
    // local fallback like any other failure -- otherwise the guarantee this
    // function documents ("the user always gets a response") does not hold.
    if (!(await ensureProviderConsent())) {
        console.debug('[AI] Provider consent denied, falling back to local AI.')
        return localFallback()
    }
    // The consent step can wait on the user's answer. If Local-Only Mode or a
    // local AI mode was switched on meanwhile, nothing may go out.
    if (isCloudDisabled()) return localFallback()

    return cloudFn()
}

export const withLocalFallback = async <T>(
    cloudFn: () => Promise<T>,
    localFallback: () => T | Promise<T>,
): Promise<T> => {
    if (isCloudDisabled()) return localFallback()

    try {
        return await runConsentedCloud(cloudFn, localFallback)
    } catch (error) {
        // The provider was switched meanwhile: the user has to hear it, and choose.
        if (error instanceof CloudTaskUnsupportedError) throw error
        await notifyIfActionable(error)
        const msg = error instanceof Error ? error.message : String(error)
        logProviderError('[AI] Cloud call failed, falling back to local AI:', msg)
        return localFallback()
    }
}

/**
 * Routes an AI call through local-first, cloud, or heuristic fallback
 * based on the current AI mode and device connectivity.
 *
 * `fallbackCall` answers for a failed cloud call. `heuristicCall` answers for a
 * failed local model; pass it when `fallbackCall` is itself the local model.
 */
export const runRouted = async <T>(
    localCall: () => Promise<T>,
    cloudCall: () => Promise<T>,
    fallbackCall: () => Promise<T> | T,
    heuristicCall: () => Promise<T> | T = fallbackCall,
): Promise<T> => {
    if (shouldRouteLocally()) {
        return withHeuristicOnError(localCall, heuristicCall)
    }
    const onCloudFailure =
        heuristicCall === fallbackCall
            ? fallbackCall
            : () => withHeuristicOnError(async () => fallbackCall(), heuristicCall)
    return withLocalFallback(cloudCall, onCloudFailure)
}

/**
 * Convenience wrapper that lazily imports the local AI service and
 * passes it to the supplied callback.
 */
export const withLocalService = async <T>(
    fn: (local: Awaited<ReturnType<typeof getLocalAiService>>) => Promise<T>,
): Promise<T> => {
    const local = await getLocalAiService()
    return fn(local)
}

/** Local error capture re-export for collocated usage. */
export { captureLocalAiError }
