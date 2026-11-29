import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { sendNotification } from '@/services/nativeBridgeService'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
} from '@/services/notificationConsentFence'

describe('nativeBridgeService notification consent', () => {
    beforeEach(() => {
        localStorage.clear()
        const notification = vi.fn()
        Object.defineProperty(notification, 'permission', { value: 'granted' })
        vi.stubGlobal('Notification', notification)
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('rechecks shared consent after asynchronous permission reconciliation', async () => {
        const initialDecision = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(initialDecision, true)).toBe(true)
        const notification = globalThis.Notification
        const pending = sendNotification(
            { title: 'Reminder', body: 'Check your plant' },
            () => true,
        )
        const newerRevocation = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(newerRevocation, false)).toBe(true)

        await pending

        expect(notification).not.toHaveBeenCalled()
    })
})
