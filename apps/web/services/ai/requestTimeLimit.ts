/** Aborts a request that shows no sign of life for `limitMs`, or when the caller does. */
export interface RequestTimeLimit {
    signal: AbortSignal
    /** Start the waiting time again. */
    extend: () => void
    /** Whether the limit, not the caller, ended the request. */
    expired: () => boolean
    stop: () => void
}

export const startRequestTimeLimit = (
    limitMs: number,
    callerSignal?: AbortSignal | undefined,
): RequestTimeLimit => {
    const controller = new AbortController()
    let hasExpired = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const abortForCaller = (): void => controller.abort(callerSignal?.reason)
    const stop = (): void => {
        clearTimeout(timer)
        callerSignal?.removeEventListener('abort', abortForCaller)
    }
    const extend = (): void => {
        clearTimeout(timer)
        timer = setTimeout(() => {
            if (controller.signal.aborted) return
            hasExpired = true
            controller.abort()
        }, limitMs)
    }

    if (callerSignal?.aborted) abortForCaller()
    else callerSignal?.addEventListener('abort', abortForCaller, { once: true })
    extend()

    return { signal: controller.signal, extend, expired: () => hasExpired, stop }
}
