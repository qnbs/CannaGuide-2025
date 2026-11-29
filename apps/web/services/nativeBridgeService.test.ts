import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    detectPlatform,
    getNotificationPermissionState,
    requestNotificationPermission,
    sendNotification,
} from '@/services/nativeBridgeService'

function installNotification(permission: NotificationPermission) {
    const sent = vi.fn()
    class FakeNotification {
        static permission: NotificationPermission = permission
        static requestPermission = vi.fn(async () => permission)

        constructor(title: string, options?: NotificationOptions) {
            sent(title, options)
        }
    }
    vi.stubGlobal('Notification', FakeNotification)
    return { FakeNotification, sent }
}

afterEach(() => vi.unstubAllGlobals())

describe('nativeBridgeService', () => {
    it('returns "web" when not in Tauri or PWA context', () => {
        expect(detectPlatform()).toBe('web')
    })

    it('does not request permission while dispatching a browser notification', async () => {
        const { FakeNotification, sent } = installNotification('default')

        await sendNotification({ title: 'Garden reminder', body: 'Check the plant' })

        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
        expect(sent).not.toHaveBeenCalled()
    })

    it('dispatches a browser notification only after permission is already granted', async () => {
        const { FakeNotification, sent } = installNotification('granted')

        await sendNotification({ title: 'Garden reminder', body: 'Check the plant', tag: 'plant' })

        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
        expect(sent).toHaveBeenCalledWith('Garden reminder', {
            body: 'Check the plant',
            tag: 'plant',
        })
    })

    it('requests permission only when the caller explicitly invokes the permission API', async () => {
        const { FakeNotification } = installNotification('default')
        FakeNotification.requestPermission.mockResolvedValue('granted')

        await expect(requestNotificationPermission()).resolves.toBe(true)
        expect(FakeNotification.requestPermission).toHaveBeenCalledOnce()
    })

    it('reads browser permission state without prompting', async () => {
        const { FakeNotification } = installNotification('default')

        await expect(getNotificationPermissionState()).resolves.toBe('default')
        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
    })

    it('does not keep a grant after the browser permission is revoked', async () => {
        const { FakeNotification } = installNotification('granted')
        await expect(requestNotificationPermission()).resolves.toBe(true)

        FakeNotification.permission = 'denied'

        await expect(requestNotificationPermission()).resolves.toBe(false)
        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
    })
})
