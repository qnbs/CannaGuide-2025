import type { RootState } from '@/stores/store'

export const AI_HISTORY_CLEAR_PENDING_KEY = 'cg.ai.clear-on-exit.pending'
const AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY = 'cg.ai.clear-on-exit.optout-request'
const PENDING_REQUEST_PREFIX = `${AI_HISTORY_CLEAR_PENDING_KEY}.request.`
const OPTOUT_REQUEST_PREFIX = `${AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY}.request.`

export type AiHistoryClearPhase = 'active' | 'recovery' | null
export type AiHistoryClearMarker = string

let markerFallbackSequence = 0
let pendingOptOutRequestId: string | null = null

const createMarkerId = (): string => {
    try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
            return crypto.randomUUID()
        }
    } catch {
        // Continue with a non-sensitive uniqueness fallback for older browsers.
    }
    markerFallbackSequence += 1
    return `${Date.now().toString(36)}-${markerFallbackSequence.toString(36)}-${Math.random()
        .toString(36)
        .slice(2)}`
}

type ParsedMarker = {
    phase: Exclude<AiHistoryClearPhase, null>
    requestId: string | null
    startingRevision: string | null
    writerId: string | null
}

const parseMarker = (marker: string | null): ParsedMarker | null => {
    if (marker === '2') {
        return { phase: 'recovery', requestId: null, startingRevision: null, writerId: null }
    }
    const match = /^(1|2):([a-zA-Z0-9-]+)(?::([a-zA-Z0-9-]*)(?::([a-zA-Z0-9-]+))?)?$/.exec(
        marker ?? '',
    )
    if (match === null) return null
    return {
        phase: match[1] === '1' ? 'active' : 'recovery',
        requestId: match[2] ?? null,
        startingRevision: match[3] || null,
        writerId: match[4] ?? null,
    }
}

type SerializedMarkerInput = {
    phase: '1' | '2'
    requestId: string
    startingRevision: string | null
    writerId: string | null
}

const serializeMarker = ({
    phase,
    requestId,
    startingRevision,
    writerId,
}: SerializedMarkerInput): string =>
    `${phase}:${requestId}${startingRevision || writerId ? `:${startingRevision ?? ''}` : ''}${writerId ? `:${writerId}` : ''}`

const pendingRequestKey = (requestId: string): string => `${PENDING_REQUEST_PREFIX}${requestId}`
const optOutRequestKey = (requestId: string): string => `${OPTOUT_REQUEST_PREFIX}${requestId}`

const findStoredMarker = (marker: string): { key: string; requestId: string } | null => {
    const parsed = parseMarker(marker)
    if (parsed?.requestId === null || parsed?.requestId === undefined) return null
    const requestId = parsed.requestId
    const requestKey = pendingRequestKey(requestId)
    if (localStorage.getItem(requestKey) === marker) return { key: requestKey, requestId }
    if (localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY) === marker) {
        return { key: AI_HISTORY_CLEAR_PENDING_KEY, requestId }
    }
    return null
}

const ensureMarkerRequestId = (
    marker: string | null,
    parsed: ParsedMarker,
): { requestId: string; marker: string } | null => {
    const requestId = parsed.requestId ?? createMarkerId()
    const markerPhase = parsed.phase === 'active' ? '1' : '2'
    const requestMarker = serializeMarker({
        phase: markerPhase,
        requestId,
        startingRevision: parsed.startingRevision,
        writerId: parsed.writerId,
    })
    const requestKey = pendingRequestKey(requestId)
    const stored = localStorage.getItem(requestKey)
    if (stored !== null && parseMarker(stored)?.requestId === requestId) {
        return { requestId, marker: stored }
    }

    if (marker !== localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)) return null
    localStorage.setItem(requestKey, requestMarker)
    if (localStorage.getItem(requestKey) !== requestMarker) return null
    try {
        if (localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY) === marker) {
            localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, requestMarker)
        }
    } catch {
        // The request-specific record remains authoritative when the alias fails.
    }
    return { requestId, marker: requestMarker }
}

const clearOptOutForRequest = (requestId: string | null): void => {
    if (requestId === null) return
    try {
        if (localStorage.getItem(optOutRequestKey(requestId)) === requestId) {
            localStorage.removeItem(optOutRequestKey(requestId))
        }
        if (localStorage.getItem(AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY) === requestId) {
            localStorage.removeItem(AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY)
        }
    } catch {
        // A stale request id cannot authorize a future clear request.
    }
}

const phaseForMarker = (marker: string | null): AiHistoryClearPhase =>
    parseMarker(marker)?.phase ?? null

export const getAiHistoryClearMarker = (): AiHistoryClearMarker | null => {
    try {
        if (typeof localStorage === 'undefined') return null
        const requestMarkers: string[] = []
        for (let index = 0; index < localStorage.length; index += 1) {
            const key = localStorage.key(index)
            if (key?.startsWith(PENDING_REQUEST_PREFIX) !== true) continue
            const requestMarker = localStorage.getItem(key)
            if (requestMarker !== null && phaseForMarker(requestMarker) !== null) {
                requestMarkers.push(requestMarker)
            }
        }

        const marker = localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)
        // The old bare `1` was also written on visibilitychange. It cannot prove
        // that an exit occurred, so retire it without authorizing archive deletion.
        if (marker === '1') {
            localStorage.removeItem(AI_HISTORY_CLEAR_PENDING_KEY)
        } else {
            const parsed = parseMarker(marker)
            if (parsed !== null) {
                const existing = parsed.requestId
                    ? localStorage.getItem(pendingRequestKey(parsed.requestId))
                    : null
                if (existing === null || phaseForMarker(existing) === null) {
                    const normalized = ensureMarkerRequestId(marker, parsed)
                    if (normalized !== null) requestMarkers.push(normalized.marker)
                }
            }
        }
        return requestMarkers.at(-1) ?? null
    } catch {
        return null
    }
}

/** `1` is the legacy value and means the active snapshot still needs clearing. */
export const getAiHistoryClearPhase = (): AiHistoryClearPhase => {
    return phaseForMarker(getAiHistoryClearMarker())
}

export const getAiHistoryClearPhaseForMarker = (
    marker: AiHistoryClearMarker | null,
): AiHistoryClearPhase => phaseForMarker(marker)

export const getAiHistoryClearRequestRevision = (
    marker = getAiHistoryClearMarker(),
): string | null => parseMarker(marker)?.startingRevision ?? null

export const getAiHistoryClearWriterId = (marker = getAiHistoryClearMarker()): string | null =>
    parseMarker(marker)?.writerId ?? null

/** Associates an explicit opt-out with the clear request currently being handled. */
export const markAiHistoryClearOptOutAfterRequest = (): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        const marker = getAiHistoryClearMarker()
        const parsed = parseMarker(marker)
        if (parsed === null) return false
        const request = ensureMarkerRequestId(marker, parsed)
        if (request === null) return false
        pendingOptOutRequestId = request.requestId
        return (
            localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY) === request.marker &&
            pendingOptOutRequestId === request.requestId
        )
    } catch {
        return false
    }
}

const readMarkerForPendingOptOut = (): string | null => {
    const requestId = pendingOptOutRequestId
    if (requestId === null) return null
    const marker =
        localStorage.getItem(pendingRequestKey(requestId)) ??
        localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)
    return parseMarker(marker)?.requestId === requestId ? marker : null
}

const persistPendingOptOut = (): boolean => {
    const requestId = pendingOptOutRequestId
    if (requestId === null) return false
    const marker = readMarkerForPendingOptOut()
    if (marker === null) {
        pendingOptOutRequestId = null
        return false
    }
    localStorage.setItem(optOutRequestKey(requestId), requestId)
    const committed =
        localStorage.getItem(pendingRequestKey(requestId)) === marker &&
        localStorage.getItem(optOutRequestKey(requestId)) === requestId
    if (committed) pendingOptOutRequestId = null
    return committed
}

/** Persist an explicit opt-out only after the setting snapshot has committed. */
export const commitAiHistoryClearOptOutAfterSnapshot = (): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        return persistPendingOptOut()
    } catch {
        return false
    }
}

export const isAiHistoryClearOptOutForCurrentRequest = (
    marker = getAiHistoryClearMarker(),
): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        const parsed = parseMarker(marker)
        const requestId = parsed?.requestId ?? null
        return (
            requestId !== null &&
            (localStorage.getItem(optOutRequestKey(requestId)) === requestId ||
                localStorage.getItem(AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY) === requestId)
        )
    } catch {
        return false
    }
}

export const hasPendingAiHistoryClear = (): boolean => {
    return getAiHistoryClearPhase() !== null
}

export const markAiHistoryClearPending = (
    startingRevision?: string,
    writerId?: string,
): AiHistoryClearMarker | null => {
    try {
        if (typeof localStorage === 'undefined') return null
        pendingOptOutRequestId = null
        const marker = serializeMarker({
            phase: '1',
            requestId: createMarkerId(),
            startingRevision: startingRevision ?? null,
            writerId: writerId ?? null,
        })
        const requestId = parseMarker(marker)?.requestId
        if (requestId === undefined || requestId === null) return null
        localStorage.setItem(pendingRequestKey(requestId), marker)
        if (localStorage.getItem(pendingRequestKey(requestId)) !== marker) return null
        try {
            localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, marker)
        } catch {
            // The request-specific record is sufficient for startup recovery.
        }
        return marker
    } catch {
        return null
    }
}

/** The primary snapshot is already committed; only recovery copies remain. */
export const markAiHistoryRecoveryPending = (
    expectedMarker: AiHistoryClearMarker,
): AiHistoryClearMarker | null => {
    try {
        if (typeof localStorage === 'undefined') return null
        let storedRequest = findStoredMarker(expectedMarker)
        const parsed = parseMarker(expectedMarker)
        if (parsed?.phase !== 'active') return null
        if (storedRequest === null) {
            const normalized = ensureMarkerRequestId(expectedMarker, parsed)
            if (normalized === null) return null
            storedRequest = findStoredMarker(normalized.marker)
        }
        if (storedRequest === null) return null
        const requestId = parsed.requestId ?? createMarkerId()
        const recoveryMarker = serializeMarker({
            phase: '2',
            requestId,
            startingRevision: parsed.startingRevision,
            writerId: parsed.writerId,
        })
        localStorage.setItem(storedRequest.key, recoveryMarker)
        if (localStorage.getItem(storedRequest.key) !== recoveryMarker) return null
        try {
            if (localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY) === expectedMarker) {
                localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, recoveryMarker)
            }
        } catch {
            // The request-specific record remains authoritative when the alias fails.
        }
        return recoveryMarker
    } catch {
        return null
    }
}

export const clearPendingAiHistoryClear = (expectedMarker: AiHistoryClearMarker): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        if (getAiHistoryClearMarker() !== expectedMarker) return false
        const storedRequest = findStoredMarker(expectedMarker)
        if (storedRequest === null) return false
        const parsed = parseMarker(expectedMarker)
        localStorage.removeItem(storedRequest.key)
        if (localStorage.getItem(storedRequest.key) !== null) return false
        try {
            if (localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY) === expectedMarker) {
                localStorage.removeItem(AI_HISTORY_CLEAR_PENDING_KEY)
            }
        } catch {
            // The request-specific record was removed; the alias is not authoritative.
        }
        clearOptOutForRequest(parsed?.requestId ?? null)
        if (pendingOptOutRequestId === parsed?.requestId) pendingOptOutRequestId = null
        return true
    } catch {
        return false
    }
}

/** Remove this feature's local retry metadata during an explicit full-data reset. */
export const clearAiHistoryClearForReset = (): void => {
    pendingOptOutRequestId = null
    try {
        if (typeof localStorage === 'undefined') return
        for (let index = localStorage.length - 1; index >= 0; index -= 1) {
            const key = localStorage.key(index)
            if (
                key === AI_HISTORY_CLEAR_PENDING_KEY ||
                key?.startsWith(PENDING_REQUEST_PREFIX) === true ||
                key?.startsWith(OPTOUT_REQUEST_PREFIX) === true
            ) {
                localStorage.removeItem(key)
            }
        }
        localStorage.removeItem(AI_HISTORY_CLEAR_OPTOUT_REQUEST_KEY)
    } catch {
        // A stale marker can only request cleanup; it cannot restore persisted data.
    }
}

export const hasNoArchivedAiResponses = (archives: RootState['archives'] | undefined): boolean =>
    archives === undefined ||
    (archives.archivedMentorResponses.length === 0 &&
        Object.values(archives.archivedAdvisorResponses).every(
            (responses) => responses.length === 0,
        ))

type SanitizedSnapshot =
    { status: 'unrecognized' } | { status: 'clean' | 'sanitized'; serialized: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

type Snapshot = Record<string, unknown>
const parseSnapshot = (serialized: string): Snapshot | null => {
    try {
        const parsed: unknown = JSON.parse(serialized)
        return isRecord(parsed) &&
            (!Object.hasOwn(parsed, 'version') || typeof parsed.version === 'number')
            ? parsed
            : null
    } catch {
        return null
    }
}

const hasClearedArchiveFields = (archives: Record<string, unknown>): boolean =>
    Array.isArray(archives.archivedMentorResponses) &&
    archives.archivedMentorResponses.length === 0 &&
    isRecord(archives.archivedAdvisorResponses) &&
    Object.values(archives.archivedAdvisorResponses).every(
        (responses) => Array.isArray(responses) && responses.length === 0,
    )

const hasRecognizableArchiveField = (archives: Record<string, unknown>): boolean =>
    Array.isArray(archives.archivedMentorResponses) || isRecord(archives.archivedAdvisorResponses)

const sanitizeSnapshot = (snapshot: Snapshot, archives: Record<string, unknown>): string =>
    JSON.stringify({
        ...snapshot,
        archives: {
            ...archives,
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        },
    })

/** Clears only the two recognized archive fields; malformed recovery data is preserved. */
export const clearArchivedAiResponsesFromSnapshot = (serialized: string): SanitizedSnapshot => {
    const snapshot = parseSnapshot(serialized)
    if (snapshot === null) return { status: 'unrecognized' }
    if (!Object.hasOwn(snapshot, 'version') && !isRecord(snapshot.archives)) {
        return { status: 'unrecognized' }
    }
    if (!Object.hasOwn(snapshot, 'archives')) return { status: 'clean', serialized }

    const archives = snapshot.archives
    if (!isRecord(archives)) return { status: 'unrecognized' }
    if (hasClearedArchiveFields(archives)) return { status: 'clean', serialized }
    if (!hasRecognizableArchiveField(archives)) return { status: 'unrecognized' }

    return {
        status: 'sanitized',
        serialized: sanitizeSnapshot(snapshot, archives),
    }
}
