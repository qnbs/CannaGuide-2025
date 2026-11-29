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

async function loadTauriNotificationBridge(mocks: {
    isPermissionGranted: () => Promise<boolean>
    requestPermission: () => Promise<unknown>
    sendNotification?: (notification: unknown) => unknown
}) {
    const tauriSend = mocks.sendNotification ?? vi.fn()
    vi.doMock('@/services/platformService', () => ({
        platform: { isTauri: true, isPwa: false, isBrowser: false, os: 'unknown' },
    }))
    vi.doMock('@tauri-apps/plugin-notification', () => ({
        ...mocks,
        sendNotification: tauriSend,
    }))
    vi.stubGlobal('__TAURI_INTERNALS__', {})
    vi.resetModules()

    return {
        bridge: await import('@/services/nativeBridgeService'),
        tauriSend,
    }
}

afterEach(() => {
    vi.doUnmock('@/services/platformService')
    vi.doUnmock('@tauri-apps/plugin-notification')
    vi.resetModules()
    vi.unstubAllGlobals()
})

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
        const { bridge: tauriBridge } = await loadTauriNotificationBridge({
            isPermissionGranted,
            requestPermission,
            sendNotification: tauriSend,
        })
        await tauriBridge.sendNotification(
            { title: 'Garden reminder', body: 'Check the plant' },
            () => true,
        )

        expect(isPermissionGranted).toHaveBeenCalledOnce()
        expect(requestPermission).not.toHaveBeenCalled()
        expect(tauriSend).not.toHaveBeenCalled()
    })

    it('rechecks user consent after loading the Tauri notification plugin', async () => {
        const tauriSend = vi.fn()
        const isPermissionGranted = vi.fn(async () => true)
        const mayNotify = vi
            .fn()
            .mockReturnValueOnce(true)
            .mockReturnValueOnce(true)
            .mockReturnValue(false)
        const { bridge: tauriBridge } = await loadTauriNotificationBridge({
            isPermissionGranted,
            requestPermission: vi.fn(),
            sendNotification: tauriSend,
        })
        await tauriBridge.sendNotification(
            { title: 'Garden reminder', body: 'Check the plant' },
            mayNotify,
        )

        expect(tauriSend).not.toHaveBeenCalled()
    })

    it('reports an unconfirmed Tauri permission as unknown without prompting', async () => {
        const isPermissionGranted = vi.fn(async () => false)
        const requestPermission = vi.fn()
        const { bridge: tauriBridge } = await loadTauriNotificationBridge({
            isPermissionGranted,
            requestPermission,
        })
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unknown')
        expect(requestPermission).not.toHaveBeenCalled()
    })

    it('keeps Tauri permission retryable after transient reads and requests', async () => {
        const isPermissionGranted = vi
            .fn<() => Promise<boolean>>()
            .mockRejectedValueOnce(new Error('temporary plugin failure'))
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(true)
        const requestPermission = vi
            .fn<() => Promise<'granted' | 'denied'>>()
            .mockRejectedValueOnce(new Error('permission service unavailable'))
            .mockResolvedValueOnce('granted')
        const { bridge: tauriBridge } = await loadTauriNotificationBridge({
            isPermissionGranted,
            requestPermission,
        })

        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unknown')
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unknown')
        await expect(tauriBridge.requestNotificationPermission()).resolves.toBe(false)
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('unknown')
        await expect(tauriBridge.requestNotificationPermission()).resolves.toBe(true)
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('granted')
        expect(requestPermission).toHaveBeenCalledTimes(2)
    })

    it('remembers a Tauri denial returned by an explicit permission request', async () => {
        const isPermissionGranted = vi
            .fn<() => Promise<boolean>>()
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(true)
        const requestPermission = vi.fn(async () => 'denied')
        const { bridge: tauriBridge } = await loadTauriNotificationBridge({
            isPermissionGranted,
            requestPermission,
        })
        await expect(tauriBridge.requestNotificationPermission()).resolves.toBe(false)
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('denied')
        await expect(tauriBridge.getNotificationPermissionState()).resolves.toBe('granted')
    })
})
