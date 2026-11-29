import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
    getNotificationConsentState,
    seedNotificationConsentState,
} from './notificationConsentFence'

describe('notificationConsentFence', () => {
    beforeEach(() => {
        localStorage.clear()
        let decision = 0
        vi.stubGlobal('crypto', { randomUUID: vi.fn(() => `decision-${++decision}`) })
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('rejects a delayed opt-in after a newer tab has revoked consent', () => {
        const pendingOptIn = beginNotificationConsentDecision()
        const newerOptOut = beginNotificationConsentDecision()

        expect(pendingOptIn).not.toBeNull()
        expect(newerOptOut).not.toBeNull()
        expect(commitNotificationConsentDecision(newerOptOut, false)).toBe(true)
        expect(commitNotificationConsentDecision(pendingOptIn, true)).toBe(false)
        expect(getNotificationConsentState()).toEqual({
            decisionId: newerOptOut,
            userOptedIn: false,
        })
    })

    it('seeds legacy explicit consent only when no shared decision exists', () => {
        expect(seedNotificationConsentState(true)).toBe(true)
        const first = getNotificationConsentState()

        expect(seedNotificationConsentState(false)).toBe(false)
        expect(getNotificationConsentState()).toEqual(first)
        expect(first?.userOptedIn).toBe(true)
    })

    it('fails closed when shared consent storage cannot be read', () => {
        const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('blocked', 'SecurityError')
        })

        expect(getNotificationConsentState()).toBeNull()
        expect(beginNotificationConsentDecision()).toBeNull()
        setItem.mockRestore()
    })
})
