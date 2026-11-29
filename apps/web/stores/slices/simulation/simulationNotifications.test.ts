import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppSettings, Plant, Task } from '@/types'
import { notifyPlantEvents } from './simulationNotifications'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
} from '@/services/notificationConsentFence'

describe('simulation notification consent', () => {
    beforeEach(() => localStorage.clear())
    afterEach(() => {
        vi.unstubAllGlobals()
        localStorage.clear()
    })

    it('does not dispatch grow notifications when the user has opted out', async () => {
        const notificationConstructor = Object.assign(vi.fn(), { permission: 'granted' })
        const getRegistration = vi.fn().mockResolvedValue(undefined)
        vi.stubGlobal('Notification', notificationConstructor)
        vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })
        const settings = {
            notifications: {
                enabled: true,
                userOptedIn: false,
                quietHours: { enabled: false, start: '22:00', end: '07:00' },
                stageChange: true,
                problemDetected: true,
                newTask: true,
            },
        } as unknown as AppSettings

        await notifyPlantEvents(
            settings,
            { id: 'plant-1', name: 'Plant' } as Plant,
            [],
            [],
            [{ title: 'Water the plant' } as Task],
        )

        expect(getRegistration).not.toHaveBeenCalled()
        expect(notificationConstructor).not.toHaveBeenCalled()
    })

    it('blocks a stale tab setting after shared consent has been revoked', async () => {
        const notificationConstructor = Object.assign(vi.fn(), { permission: 'granted' })
        const getRegistration = vi.fn().mockResolvedValue(undefined)
        vi.stubGlobal('Notification', notificationConstructor)
        vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })
        const decisionId = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(decisionId, false)).toBe(true)
        const settings = {
            notifications: {
                enabled: true,
                userOptedIn: true,
                quietHours: { enabled: false, start: '22:00', end: '07:00' },
                stageChange: true,
                problemDetected: true,
                newTask: true,
            },
        } as unknown as AppSettings

        await notifyPlantEvents(
            settings,
            { id: 'plant-1', name: 'Plant' } as Plant,
            [],
            [],
            [{ title: 'Water the plant' } as Task],
        )

        expect(getRegistration).not.toHaveBeenCalled()
        expect(notificationConstructor).not.toHaveBeenCalled()
    })

    it('rechecks shared consent after service-worker lookup before dispatching a task alert', async () => {
        const notificationConstructor = Object.assign(vi.fn(), { permission: 'granted' })
        let resolveRegistration: (
            registration: ServiceWorkerRegistration | undefined,
        ) => void = () => undefined
        const registrationPending = new Promise<ServiceWorkerRegistration | undefined>(
            (resolve) => {
                resolveRegistration = resolve
            },
        )
        const getRegistration = vi.fn(() => registrationPending)
        vi.stubGlobal('Notification', notificationConstructor)
        vi.stubGlobal('navigator', { serviceWorker: { getRegistration } })
        const decisionId = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(decisionId, true)).toBe(true)
        const settings = {
            notifications: {
                enabled: true,
                userOptedIn: true,
                quietHours: { enabled: false, start: '22:00', end: '07:00' },
                stageChange: false,
                problemDetected: false,
                newTask: true,
            },
        } as unknown as AppSettings

        const pendingNotification = notifyPlantEvents(
            settings,
            { id: 'plant-1', name: 'Plant' } as Plant,
            [],
            [],
            [{ title: 'Water the plant' } as Task],
        )
        await vi.waitFor(() => expect(getRegistration).toHaveBeenCalledOnce())
        const newerOptOut = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(newerOptOut, false)).toBe(true)
        resolveRegistration(undefined)
        await pendingNotification

        expect(notificationConstructor).not.toHaveBeenCalled()
    })
})
