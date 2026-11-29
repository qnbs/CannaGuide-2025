const NOTIFICATION_CONSENT_STORAGE_KEY = 'cg.notifications.consent-decision'

export interface NotificationConsentState {
    decisionId: string
    userOptedIn: boolean
}

let fallbackDecisionId = 0

const createDecisionId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID()
    }
    fallbackDecisionId += 1
    return `notification-decision-${Date.now()}-${fallbackDecisionId}`
}

const parseConsentState = (value: string | null): NotificationConsentState | null => {
    if (value === null) return null
    try {
        const parsed: unknown = JSON.parse(value)
        if (typeof parsed !== 'object' || parsed === null) return null
        if (!('decisionId' in parsed)) return null
        if (!('userOptedIn' in parsed)) return null

        const decisionId = parsed.decisionId
        const userOptedIn = parsed.userOptedIn
        if (typeof decisionId !== 'string') return null
        if (typeof userOptedIn !== 'boolean') return null
        return { decisionId, userOptedIn }
    } catch {
        // A malformed consent fence is not permission to notify.
    }
    return null
}

export const getNotificationConsentState = (): NotificationConsentState | null => {
    try {
        if (typeof localStorage === 'undefined') return null
        return parseConsentState(localStorage.getItem(NOTIFICATION_CONSENT_STORAGE_KEY))
    } catch {
        return null
    }
}

/** Start a user decision before any permission prompt or other asynchronous work. */
export const beginNotificationConsentDecision = (): string | null => {
    try {
        if (typeof localStorage === 'undefined') return null
        const decisionId = createDecisionId()
        localStorage.setItem(
            NOTIFICATION_CONSENT_STORAGE_KEY,
            JSON.stringify({ decisionId, userOptedIn: false } satisfies NotificationConsentState),
        )
        return decisionId
    } catch {
        return null
    }
}

/** Apply an async result only while its originating decision is still the newest. */
export const commitNotificationConsentDecision = (
    decisionId: string | null,
    userOptedIn: boolean,
): boolean => {
    if (!decisionId) return false
    try {
        if (typeof localStorage === 'undefined') return false
        const current = parseConsentState(localStorage.getItem(NOTIFICATION_CONSENT_STORAGE_KEY))
        if (current?.decisionId !== decisionId) return false
        localStorage.setItem(
            NOTIFICATION_CONSENT_STORAGE_KEY,
            JSON.stringify({ decisionId, userOptedIn } satisfies NotificationConsentState),
        )
        return true
    } catch {
        return false
    }
}

/** Keep first-run/legacy explicit opt-ins, without overwriting a newer tab decision. */
export const seedNotificationConsentState = (userOptedIn: boolean): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        if (localStorage.getItem(NOTIFICATION_CONSENT_STORAGE_KEY) !== null) return false
        const decisionId = createDecisionId()
        localStorage.setItem(
            NOTIFICATION_CONSENT_STORAGE_KEY,
            JSON.stringify({ decisionId, userOptedIn } satisfies NotificationConsentState),
        )
        return true
    } catch {
        return false
    }
}

/** Fall back to the caller's local setting only before this fence has been initialized. */
export const isNotificationConsentAllowed = (fallback: boolean): boolean => {
    try {
        if (typeof localStorage === 'undefined') return false
        const stored = localStorage.getItem(NOTIFICATION_CONSENT_STORAGE_KEY)
        if (stored === null) return fallback
        return parseConsentState(stored)?.userOptedIn === true
    } catch {
        return false
    }
}

export const isCurrentNotificationConsentDecision = (decisionId: string): boolean =>
    getNotificationConsentState()?.decisionId === decisionId

export { NOTIFICATION_CONSENT_STORAGE_KEY }
