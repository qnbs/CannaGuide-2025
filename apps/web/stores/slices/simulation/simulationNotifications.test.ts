import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppSettings, Plant, Task } from '@/types'
import { notifyPlantEvents } from './simulationNotifications'

describe('simulation notification consent', () => {
    afterEach(() => vi.unstubAllGlobals())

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
})
