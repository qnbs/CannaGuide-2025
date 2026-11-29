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

        await sendNotification({ title: 'Garden reminder', body: 'Check the plant' }, () => true)

        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
        expect(sent).not.toHaveBeenCalled()
    })

    it('dispatches a browser notification only after permission is already granted', async () => {
        const { FakeNotification, sent } = installNotification('granted')

        await sendNotification(
            { title: 'Garden reminder', body: 'Check the plant', tag: 'plant' },
            () => true,
        )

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

    it('does not dispatch when the app-level notification choice is off', async () => {
        const { FakeNotification, sent } = installNotification('granted')

        await sendNotification({ title: 'Garden reminder', body: 'Check the plant' }, () => false)

        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
        expect(sent).not.toHaveBeenCalled()
    })

    it('rechecks consent after the asynchronous permission read', async () => {
        const { FakeNotification, sent } = installNotification('granted')
        let allowed = true
        const pending = sendNotification(
            { title: 'Garden reminder', body: 'Check the plant' },
            () => allowed,
        )
        allowed = false

        await pending

        expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
        expect(sent).not.toHaveBeenCalled()
    })

    it('does not dispatch through Tauri without existing permission', async () => {
        const tauriSend = vi.fn()
        const isPermissionGranted = vi.fn(async () => false)
        const requestPermission = vi.fn()
        vi.doMock('@/services/platformService', () => ({
            platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
        }))
        vi.doMock('@tauri-apps/plugin-notification', () => ({
            isPermissionGranted,
            requestPermission,
            sendNotification: tauriSend,
        }))
        vi.stubGlobal('__TAURI_INTERNALS__', {})
        vi.resetModules()

        const tauriBridge = await import('@/services/nativeBridgeService')
        await tauriBridge.sendNotification(
            { title: 'Garden reminder', body: 'Check the plant' },
            () => true,
        )

        expect(isPermissionGranted).toHaveBeenCalledOnce()
        expect(requestPermission).not.toHaveBeenCalled()
        expect(tauriSend).not.toHaveBeenCalled()

        vi.doUnmock('@/services/platformService')
        vi.doUnmock('@tauri-apps/plugin-notification')
        vi.resetModules()
    })

    it('rechecks user consent after loading the Tauri notification plugin', async () => {
        const tauriSend = vi.fn()
        const isPermissionGranted = vi.fn(async () => true)
        const mayNotify = vi
            .fn()
            .mockReturnValueOnce(true)
            .mockReturnValueOnce(true)
            .mockReturnValue(false)
        vi.doMock('@/services/platformService', () => ({
            platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
        }))
        vi.doMock('@tauri-apps/plugin-notification', () => ({
            isPermissionGranted,
            requestPermission: vi.fn(),
            sendNotification: tauriSend,
        }))
        vi.stubGlobal('__TAURI_INTERNALS__', {})
        vi.resetModules()

        const tauriBridge = await import('@/services/nativeBridgeService')
        await tauriBridge.sendNotification(
            { title: 'Garden reminder', body: 'Check the plant' },
            mayNotify,
        )

        expect(tauriSend).not.toHaveBeenCalled()

        vi.doUnmock('@/services/platformService')
        vi.doUnmock('@tauri-apps/plugin-notification')
        vi.resetModules()
    })

    it('reports an unconfirmed Tauri permission as unknown without prompting', async () => {
        const isPermissionGranted = vi.fn(async () => false)
        const requestPermission = vi.fn()
        vi.doMock('@/services/platformService', () => ({
            platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
        }))
        vi.doMock('@tauri-apps/plugin-notification', () => ({
            isPermissionGranted,
            requestPermission,
            sendNotification: vi.fn(),
        }))
        vi.stubGlobal('__TAURI_INTERNALS__', {})
        vi.resetModules()

        const tauriBridge = await import('@/services/nativeBridgeService')
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unknown')
        expect(requestPermission).not.toHaveBeenCalled()

        vi.doUnmock('@/services/platformService')
        vi.doUnmock('@tauri-apps/plugin-notification')
        vi.resetModules()
    })

    it('remembers a Tauri denial returned by an explicit permission request', async () => {
        const isPermissionGranted = vi
            .fn<() => Promise<boolean>>()
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(true)
        const requestPermission = vi.fn(async () => 'denied')
        vi.doMock('@/services/platformService', () => ({
            platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
        }))
        vi.doMock('@tauri-apps/plugin-notification', () => ({
            isPermissionGranted,
            requestPermission,
            sendNotification: vi.fn(),
        }))
        vi.stubGlobal('__TAURI_INTERNALS__', {})
        vi.resetModules()

        const tauriBridge = await import('@/services/nativeBridgeService')
        await expect(tauriBridge.requestNotificationPermission()).resolves.toBe(false)
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('denied')
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('granted')

        vi.doUnmock('@/services/platformService')
        vi.doUnmock('@tauri-apps/plugin-notification')
        vi.resetModules()
    })

    it('preserves an unsupported result when the Tauri permission request fails', async () => {
        const isPermissionGranted = vi.fn(async () => false)
        const requestPermission = vi.fn(async () => {
            throw new Error('permission service unavailable')
        })
        vi.doMock('@/services/platformService', () => ({
            platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
        }))
        vi.doMock('@tauri-apps/plugin-notification', () => ({
            isPermissionGranted,
            requestPermission,
            sendNotification: vi.fn(),
        }))
        vi.stubGlobal('__TAURI_INTERNALS__', {})
        vi.resetModules()

        const tauriBridge = await import('@/services/nativeBridgeService')
        await expect(tauriBridge.requestNotificationPermission()).resolves.toBe(false)
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unsupported')
        expect(isPermissionGranted).toHaveBeenCalledTimes(2)

        vi.doUnmock('@/services/platformService')
        vi.doUnmock('@tauri-apps/plugin-notification')
        vi.resetModules()
    })
})
