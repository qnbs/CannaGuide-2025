import { configureStore } from '@reduxjs/toolkit'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NotificationsSettingsTab from './NotificationsSettingsTab'
import settingsReducer from '@/stores/slices/settingsSlice'

const notificationMocks = vi.hoisted(() => ({
    getPermission: vi.fn(),
    requestPermission: vi.fn(),
}))

vi.mock('@/services/nativeBridgeService', () => ({
    getNotificationPermissionState: notificationMocks.getPermission,
    requestNotificationPermission: notificationMocks.requestPermission,
}))

function makeStore(enabled: boolean) {
    const initialState = settingsReducer(undefined, { type: 'test/initial' })
    return configureStore({
        reducer: { settings: settingsReducer },
        preloadedState: {
            settings: {
                ...initialState,
                settings: {
                    ...initialState.settings,
                    notifications: { ...initialState.settings.notifications, enabled },
                },
            },
        },
    })
}

function renderTab(enabled = false) {
    const store = makeStore(enabled)
    render(
        <Provider store={store}>
            <NotificationsSettingsTab />
        </Provider>,
    )
    return store
}

const enableSwitch = () => screen.getByRole('switch', { name: 'Enable All Notifications' })

beforeEach(() => {
    notificationMocks.getPermission.mockResolvedValue('default')
    notificationMocks.requestPermission.mockReset()
    vi.stubGlobal('Notification', { permission: 'default' })
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

describe('NotificationsSettingsTab permission flow', () => {
    it('waits for permission before enabling notifications', async () => {
        let resolveRequest: (granted: boolean) => void = () => undefined
        notificationMocks.requestPermission.mockImplementation(
            () => new Promise<boolean>((resolve) => (resolveRequest = resolve)),
        )
        notificationMocks.getPermission.mockResolvedValueOnce('default').mockResolvedValue('granted')
        const store = renderTab()

        fireEvent.click(enableSwitch())
        expect(enableSwitch()).toHaveAttribute('aria-checked', 'false')
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)

        resolveRequest(true)
        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'true'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(true)
    })

    it('keeps the setting disabled when permission is denied', async () => {
        notificationMocks.requestPermission.mockResolvedValue(false)
        notificationMocks.getPermission.mockResolvedValueOnce('default').mockResolvedValue('denied')
        const store = renderTab()

        fireEvent.click(enableSwitch())

        await waitFor(() => expect(screen.getByRole('status')).toBeInTheDocument())
        expect(enableSwitch()).toHaveAttribute('aria-checked', 'false')
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
    })

    it('turns off a saved preference when the browser permission is no longer granted', async () => {
        notificationMocks.getPermission.mockResolvedValue('denied')
        const store = renderTab(true)

        await waitFor(() => expect(enableSwitch()).toHaveAttribute('aria-checked', 'false'))
        expect(store.getState().settings.settings.notifications.enabled).toBe(false)
        expect(notificationMocks.requestPermission).not.toHaveBeenCalled()
    })
})
