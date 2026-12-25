const DEFAULT_RETRY_AFTER_SEC = 60

const parseRetryAfterHeader = (response: Response): number => {
    const seconds = Number(response.headers.get('Retry-After'))
    return Number.isFinite(seconds) && seconds > 0
        ? Math.min(Math.ceil(seconds), 300)
        : DEFAULT_RETRY_AFTER_SEC
}

/** The error for a refused request, without the body: it can quote the prompt. */
export const readRateLimitOrStatus = async (
    response: Response,
    _model?: string | undefined,
    signal?: AbortSignal | undefined,
): Promise<Error> => {
    await response.text().catch(() => '')
    signal?.throwIfAborted()
    return response.status === 429
        ? new Error(`ai.error.rateLimited:${parseRetryAfterHeader(response)}`)
        : new Error(`API error ${response.status}`)
}
