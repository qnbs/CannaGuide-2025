import { configureStore } from '@reduxjs/toolkit'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NotificationsSettingsTab from './NotificationsSettingsTab'
import settingsReducer, { setSetting } from '@/stores/slices/settingsSlice'
import { growReminderService } from '@/services/growReminderService'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
} from '@/services/notificationConsentFence'

const notificationMocks = vi.hoisted(() => ({
    getPermission: vi.fn(),
    requestPermission: vi.fn(),
}))

vi.mock('@/services/nativeBridgeService', () => ({
    getNotificationPermissionState: notificationMocks.getPermission,
    requestNotificationPermission: notificationMocks.requestPermission,
}))

function makeStore(enabled: boolean, userOptedIn = enabled) {
    const initialState = settingsReducer(undefined, { type: 'test/initial' })
    return configureStore({
        reducer: { settings: settingsReducer },
        preloadedState: {
            settings: {
                ...initialState,
                settings: {
                    ...initialState.settings,
                    notifications: {
                        ...initialState.settings.notifications,
                        enabled,
                        userOptedIn,
                    } as typeof initialState.settings.notifications,
                },
            },
        },
    })
}

function renderTab(enabled = false, userOptedIn = enabled) {
    const store = makeStore(enabled, userOptedIn)
    render(
        <Provider store={store}>
            <NotificationsSettingsTab />
        </Provider>,
    )
    return store
}

function createPendingPermissionRequest() {
    let resolveRequest: (granted: boolean) => void = () => undefined
    notificationMocks.requestPermission.mockImplementation(
        () => new Promise<boolean>((resolve) => (resolveRequest = resolve)),
    )
    return (granted: boolean) => resolveRequest(granted)
}

async function startPendingPermissionRequest() {
    const resolveRequest = createPendingPermissionRequest()
    notificationMocks.getPermission.mockResolvedValueOnce('default').mockResolvedValue('granted')
    const store = renderTab()

    fireEvent.click(enableSwitch())
    await waitFor(() => expect(notificationMocks.requestPermission).toHaveBeenCalledOnce())
    return { resolveRequest, store }
}

async function disableNotificationsWhilePermissionRequestIsPending() {
    const { resolveRequest, store } = await startPendingPermissionRequest()

    act(() => {
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
        store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
    })
    expect(enableSwitch()).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(enableSwitch())
    expect(store.getState().settings.settings.notifications.enabled).toBe(false)

    return { resolveRequest, store }
}

const enableSwitch = () => screen.getByRole('switch', { name: 'Enable All Notifications' })

beforeEach(() => {
    localStorage.clear()
    notificationMocks.getPermission.mockResolvedValue('default')
    notificationMocks.requestPermission.mockReset()
    vi.stubGlobal('Notification', { permission: 'default' })
})

afterEach(() => {
    if (permissionsDescriptor) {
        Object.defineProperty(navigator, 'permissions', permissionsDescriptor)
        permissionsDescriptor = undefined
    } else {
        Reflect.deleteProperty(navigator, 'permissions')
    }
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

let permissionsDescriptor: PropertyDescriptor | undefined

describe('NotificationsSettingsTab permission flow', () => {
    it('does not request permission while reconciling Settings on mount', async () => {
        notificationMocks.getPermission.mockResolvedValue('default')
        renderTab()

        await waitFor(() => expect(notificationMocks.getPermission).toHaveBeenCalledOnce())
        expect(notificationMocks.requestPermission).not.toHaveBeenCalled()
    })

    it('waits for permission before enabling notifications', async () => {
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(true)
        let resolveRequest: (granted: boolean) => void = () => undefined
        notificationMocks.requestPermission.mockImplementation(
            () => new Promise<boolean>((resolve) => (resolveRequest = resolve)),
        )
        notificationMocks.getPermission
            .mockResolvedValueOnce('default')
            .mockResolvedValue('granted')
        const store = renderTab()

        fireEvent.click(enableSwitch())
        expect(enableSwitch()).toHaveAttribute('aria-checked', 'false')
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)

        resolveRequest(true)
        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(true)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(true)
        expect(setWorkerConsent).toHaveBeenCalledWith(true, expect.any(String))
    })

    it('persists worker consent when enabling with an existing browser grant', async () => {
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(true)
        notificationMocks.getPermission.mockResolvedValue('granted')
        const store = renderTab()

        await waitFor(() => expect(notificationMocks.getPermission).toHaveBeenCalledOnce())
        fireEvent.click(enableSwitch())

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(true)
        expect(setWorkerConsent).toHaveBeenCalledWith(true, expect.any(String))
    })

    it('does not apply a pending grant after a newer tab revokes notification consent', async () => {
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockImplementation(async (enabled, decisionId) => {
                if (!enabled) return true
                return commitNotificationConsentDecision(decisionId ?? null, true)
            })
        const { resolveRequest, store } = await startPendingPermissionRequest()
        const newerTabDecision = beginNotificationConsentDecision()

        expect(commitNotificationConsentDecision(newerTabDecision, false)).toBe(true)
        resolveRequest(true)

        await waitFor(() => expect(setWorkerConsent).toHaveBeenCalledWith(true, expect.any(String)))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(false)
    })

    it('refreshes permission on supported permission changes and removes the listener', async () => {
        let permission: 'default' | 'granted' | 'denied' = 'granted'
        notificationMocks.getPermission.mockImplementation(async () => permission)
        const permissionListeners: EventListener[] = []
        const status = {
            addEventListener: vi.fn((_type: string, listener: EventListener) => {
                permissionListeners.push(listener)
            }),
            removeEventListener: vi.fn(),
        }
        Object.defineProperty(navigator, 'permissions', {
            configurable: true,
            value: { query: vi.fn().mockResolvedValue(status) },
        })
        const store = makeStore(true, true)
        const view = render(
            <Provider store={store}>
                <NotificationsSettingsTab />
            </Provider>,
        )

        await waitFor(() => expect(status.addEventListener).toHaveBeenCalled())
        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        permission = 'denied'
        await act(async () => permissionListeners[0]?.(new Event('change')))

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        view.unmount()
        expect(status.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
    })

    it('does not let focus reconciliation invalidate an in-flight permission grant', async () => {
        const pendingReads: Array<(permission: string) => void> = []
        notificationMocks.getPermission.mockImplementation(
            () => new Promise((resolve) => pendingReads.push(resolve)),
        )
        notificationMocks.requestPermission.mockResolvedValue(true)
        const store = renderTab()

        await waitFor(() => expect(pendingReads).toHaveLength(1))
        await act(async () => pendingReads[0]?.('default'))
        fireEvent.click(enableSwitch())
        await waitFor(() => {
            expect(notificationMocks.requestPermission).toHaveBeenCalledOnce()
            expect(pendingReads).toHaveLength(2)
        })

        await act(async () => window.dispatchEvent(new Event('focus')))
        const readsAfterFocus = pendingReads.length
        await act(async () => {
            for (const resolve of pendingReads.slice(1)) resolve('granted')
        })

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(readsAfterFocus).toBe(2)
        expect(store.getState().settings.settings.notifications.enabled).toBe(true)
    })

    it('reports transient permission failures and allows an explicit retry', async () => {
        notificationMocks.requestPermission.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
        notificationMocks.getPermission
            .mockResolvedValueOnce('default')
            .mockResolvedValueOnce('unknown')
            .mockResolvedValue('granted')
        const store = renderTab()

        fireEvent.click(enableSwitch())
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Could not request notification permission',
        )
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)

        fireEvent.click(enableSwitch())
        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(notificationMocks.requestPermission).toHaveBeenCalledTimes(2)
    })

    it('keeps the setting disabled when permission is denied', async () => {
        notificationMocks.requestPermission.mockResolvedValue(false)
        notificationMocks.getPermission.mockResolvedValueOnce('default').mockResolvedValue('denied')
        const store = renderTab()

        fireEvent.click(enableSwitch())

        await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument())
        expect(enableSwitch()).toHaveAttribute('aria-checked', 'false')
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(false)
    })

    it('ignores an older permission read after a newer reconciliation starts', async () => {
        const pendingReads: Array<(permission: string) => void> = []
        notificationMocks.getPermission.mockImplementation(
            () => new Promise((resolve) => pendingReads.push(resolve)),
        )
        const store = renderTab(true, true)

        await waitFor(() => expect(pendingReads).toHaveLength(1))
        await act(async () => {
            window.dispatchEvent(new Event('focus'))
        })
        await waitFor(() => expect(pendingReads).toHaveLength(2))

        await act(async () => {
            pendingReads[0]?.('denied')
        })

        expect(store.getState().settings.settings.notifications.enabled).toBe(true)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(true)

        await act(async () => {
            pendingReads[1]?.('granted')
        })
        expect(store.getState().settings.settings.notifications.enabled).toBe(true)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(true)
    })

    it('turns off a saved preference when the browser permission is no longer granted', async () => {
        notificationMocks.getPermission.mockResolvedValue('denied')
        const store = renderTab(true)

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(notificationMocks.requestPermission).not.toHaveBeenCalled()
    })

    it('turns off legacy default-on state without an explicit opt-in even when permission is granted', async () => {
        notificationMocks.getPermission.mockResolvedValue('granted')
        const store = renderTab(true, false)

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
    })

    it('does not re-enable notifications when a pending grant resolves after a newer disable', async () => {
        const { resolveRequest, store } =
            await disableNotificationsWhilePermissionRequestIsPending()

        await act(async () => {
            resolveRequest(true)
            await Promise.resolve()
        })
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
    })

    it('honors a new enable intent while the previous permission prompt is still pending', async () => {
        const { resolveRequest, store } =
            await disableNotificationsWhilePermissionRequestIsPending()

        fireEvent.click(enableSwitch())
        expect(notificationMocks.requestPermission).toHaveBeenCalledOnce()

        await act(async () => {
            resolveRequest(true)
            await Promise.resolve()
        })

        expect(store.getState().settings.settings.notifications).toMatchObject({
            enabled: true,
            userOptedIn: true,
        })
        expect(notificationMocks.requestPermission).toHaveBeenCalledOnce()
    })

    it('rechecks permission when a newer enable invalidates the pending permission read', async () => {
        const pendingReads: Array<(permission: string) => void> = []
        notificationMocks.getPermission.mockImplementation(
            () => new Promise((resolve) => pendingReads.push(resolve)),
        )
        notificationMocks.requestPermission.mockResolvedValue(true)
        const store = renderTab()

        await waitFor(() => expect(pendingReads).toHaveLength(1))
        await act(async () => pendingReads[0]?.('default'))

        fireEvent.click(enableSwitch())
        await waitFor(() => {
            expect(notificationMocks.requestPermission).toHaveBeenCalledOnce()
            expect(pendingReads).toHaveLength(2)
        })

        act(() => {
            store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
            store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
        })
        fireEvent.click(enableSwitch())
        fireEvent.click(enableSwitch())
        await waitFor(() => expect(notificationMocks.requestPermission).toHaveBeenCalledOnce())

        await act(async () => pendingReads[1]?.('granted'))
        await waitFor(() => expect(pendingReads).toHaveLength(3))
        await act(async () => pendingReads[2]?.('granted'))

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(store.getState().settings.settings.notifications).toMatchObject({
            enabled: true,
            userOptedIn: true,
        })
        expect(notificationMocks.requestPermission).toHaveBeenCalledOnce()
    })

    it('does not apply a permission result after the Settings component unmounts', async () => {
        let resolveRequest: (granted: boolean) => void = () => undefined
        notificationMocks.requestPermission.mockImplementation(
            () => new Promise<boolean>((resolve) => (resolveRequest = resolve)),
        )
        notificationMocks.getPermission
            .mockResolvedValueOnce('default')
            .mockResolvedValue('granted')
        const store = makeStore(false, false)
        const view = render(
            <Provider store={store}>
                <NotificationsSettingsTab />
            </Provider>,
        )

        fireEvent.click(enableSwitch())
        await waitFor(() => expect(notificationMocks.requestPermission).toHaveBeenCalledOnce())
        view.unmount()
        await act(async () => {
            resolveRequest(true)
            await Promise.resolve()
        })

        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
    })

    it('reconciles permission revocation from the Permissions API change event', async () => {
        let permission: PermissionState = 'granted'
        const listeners = new Set<EventListener>()
        const status = {
            get state() {
                return permission
            },
            addEventListener: vi.fn((_type: string, listener: EventListener) => {
                listeners.add(listener)
            }),
            removeEventListener: vi.fn((_type: string, listener: EventListener) => {
                listeners.delete(listener)
            }),
        } as unknown as PermissionStatus
        const query = vi.fn(async () => status)
        permissionsDescriptor = Object.getOwnPropertyDescriptor(navigator, 'permissions')
        Object.defineProperty(navigator, 'permissions', {
            configurable: true,
            value: { query } as unknown as Permissions,
        })
        notificationMocks.getPermission.mockResolvedValue('granted')
        const store = makeStore(true, true)
        const view = render(
            <Provider store={store}>
                <NotificationsSettingsTab />
            </Provider>,
        )

        await waitFor(() =>
            expect(status.addEventListener).toHaveBeenCalledWith('change', expect.any(Function)),
        )
        permission = 'denied'
        notificationMocks.getPermission.mockResolvedValue('denied')
        await act(async () => {
            for (const listener of listeners) listener(new Event('change'))
        })

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(store.getState().settings.settings.notifications.userOptedIn).toBe(false)
        view.unmount()
        expect(status.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function))
    })

    it('uses focus reconciliation when the Permissions API is unsupported', async () => {
        permissionsDescriptor = Object.getOwnPropertyDescriptor(navigator, 'permissions')
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined })
        notificationMocks.getPermission.mockResolvedValueOnce('granted').mockResolvedValue('denied')
        const store = renderTab(true, true)

        await waitFor(() => expect(notificationMocks.getPermission).toHaveBeenCalledOnce())
        await act(async () => {
            window.dispatchEvent(new Event('focus'))
            await Promise.resolve()
        })

        await waitFor(() =>
            expect(store.getState().settings.settings.notifications.enabled).toBe(false),
        )
    })

    it('keeps focus refresh as a fallback when the Permissions API is unavailable', async () => {
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: undefined })
        notificationMocks.getPermission
            .mockResolvedValueOnce('granted')
            .mockResolvedValueOnce('denied')
        const store = renderTab(true, true)

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        await act(async () => window.dispatchEvent(new Event('focus')))

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(notificationMocks.getPermission).toHaveBeenCalled()
    })
})
