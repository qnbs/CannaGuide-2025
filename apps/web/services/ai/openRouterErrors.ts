import { CloudProviderError, type CloudFailureReason } from '@/services/ai/cloudProviderError'
import { isRecord } from '@/services/ai/openAiAnswer'

// https://openrouter.ai/docs/api_reference/errors-and-debugging.md

/** Longer waits (the daily limit of free models) are not worth counting in seconds. */
const MAX_COUNTED_WAIT_SEC = 300

const REASON_BY_CODE: Readonly<Record<number, CloudFailureReason>> = {
    401: 'invalidKey',
    402: 'noCredit',
    404: 'modelUnavailable',
    408: 'timeout',
    429: 'rateLimited',
}

const forbiddenReason = (metadata: unknown): CloudFailureReason => {
    if (!isRecord(metadata)) return 'blocked'
    if ('limit_source' in metadata) return 'keyLimit'
    // Moderation names its reasons, a prompt filter the patterns it found.
    return 'reasons' in metadata || 'patterns' in metadata ? 'refused' : 'blocked'
}

const badRequestReason = (error: Record<string, unknown>): CloudFailureReason | null =>
    /not a valid model/iu.test(String(error['message'])) ? 'modelUnavailable' : null

const reasonFor = (code: number, error: Record<string, unknown>): CloudFailureReason | null => {
    if (code === 403) return forbiddenReason(error['metadata'])
    if (code === 400) return badRequestReason(error)
    return REASON_BY_CODE[code] ?? (code >= 500 ? 'unavailable' : null)
}

/** The `error` object of a response body or stream event, as an error to throw. */
export const toOpenRouterError = (error: unknown, model: string, status = 502): Error => {
    const details = isRecord(error) ? error : {}
    const code = typeof details['code'] === 'number' ? details['code'] : status
    const reason = reasonFor(code, details)
    return reason
        ? new CloudProviderError(reason, 'openrouter', model)
        : new Error(`API error ${code}`)
}

const waitSeconds = (headers: Headers): number | null => {
    const retryAfter = Number(headers.get('Retry-After'))
    if (retryAfter > 0) return Math.ceil(retryAfter)
    // Milliseconds since the epoch.
    const reset = Number(headers.get('X-RateLimit-Reset'))
    return reset > Date.now() ? Math.ceil((reset - Date.now()) / 1000) : null
}

/** A 402 with a wait means requests still running have reserved the credit. */
const isWaitable = (status: number): boolean => status === 429 || status === 402

const shortWaitSeconds = (response: Response): number | null => {
    if (!isWaitable(response.status)) return null
    const wait = waitSeconds(response.headers)
    return wait !== null && wait <= MAX_COUNTED_WAIT_SEC ? wait : null
}

const checkAborted = (signal?: AbortSignal): void => {
    signal?.throwIfAborted()
}

export const readOpenRouterFailure = async (
    response: Response,
    model: string,
    signal?: AbortSignal | undefined,
): Promise<Error> => {
    const wait = shortWaitSeconds(response)
    if (wait !== null) {
        await response.body?.cancel().catch(() => undefined)
        checkAborted(signal)
        return new Error(`ai.error.rateLimited:${wait}`)
    }
    const body: unknown = await response.json().catch(() => null)
    checkAborted(signal)
    return toOpenRouterError(isRecord(body) ? body['error'] : null, model, response.status)
}
