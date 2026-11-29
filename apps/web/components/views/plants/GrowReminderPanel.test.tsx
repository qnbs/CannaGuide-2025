import { configureStore } from '@reduxjs/toolkit'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GrowReminderPanel } from './GrowReminderPanel'
import settingsReducer from '@/stores/slices/settingsSlice'
import simulationReducer from '@/stores/slices/simulationSlice'

const reminderMocks = vi.hoisted(() => ({
    buildReminders: vi.fn(() => []),
    buildReminderBatches: vi.fn(() => []),
    notifyDueReminders: vi.fn(async () => undefined),
    triggerWorkerReminderCheck: vi.fn(async () => undefined),
    syncRemindersToWorker: vi.fn(async () => undefined),
    setReminderWorkerConsent: vi.fn(async () => undefined),
    requestPermission: vi.fn<() => Promise<NotificationPermission>>(),
    registerPeriodicSync: vi.fn(async () => undefined),
    getBatchTriggerUrl: vi.fn(() => 'https://example.test/reminders'),
}))

vi.mock('@/services/growReminderService', () => ({
    growReminderService: reminderMocks,
}))

vi.mock('@/services/icalExportService', () => ({ downloadICalFile: vi.fn() }))

vi.mock('qrcode.react', () => ({ QRCodeSVG: () => null }))

function createStore() {
    return configureStore({
        reducer: { settings: settingsReducer, simulation: simulationReducer },
    })
}

function renderPanel(store = createStore()) {
    const result = render(
        <Provider store={store}>
            <GrowReminderPanel />
        </Provider>,
    )
    return { ...result, store }
}

beforeEach(() => {
    vi.clearAllMocks()
    reminderMocks.buildReminders.mockReturnValue([])
    reminderMocks.buildReminderBatches.mockReturnValue([])
    reminderMocks.requestPermission.mockResolvedValue('granted')
    vi.stubGlobal('Notification', { permission: 'default' })
})

afterEach(() => vi.unstubAllGlobals())

describe('GrowReminderPanel notification consent', () => {
    it('saves explicit opt-in before enabling grow reminders', async () => {
        const { store } = renderPanel()
        fireEvent.click(screen.getByRole('button', { name: /enable notifications/i }))

        await waitFor(() => {
            expect(store.getState().settings.settings.notifications).toMatchObject({
                enabled: true,
                userOptedIn: true,
            })
        })

        expect(reminderMocks.requestPermission).toHaveBeenCalledOnce()
        expect(reminderMocks.setReminderWorkerConsent).toHaveBeenCalledWith(true)
        expect(reminderMocks.registerPeriodicSync).not.toHaveBeenCalled()
        expect(reminderMocks.syncRemindersToWorker).not.toHaveBeenCalled()
    })

    it('does not apply a permission result after the panel unmounts', async () => {
        let resolvePermission: (permission: NotificationPermission) => void = () => undefined
        reminderMocks.requestPermission.mockImplementation(
            () => new Promise((resolve) => (resolvePermission = resolve)),
        )
        const { store, unmount } = renderPanel()
        fireEvent.click(screen.getByRole('button', { name: /enable notifications/i }))
        unmount()

        await act(async () => resolvePermission('granted'))

        expect(store.getState().settings.settings.notifications).toMatchObject({
            enabled: false,
            userOptedIn: false,
        })
        expect(reminderMocks.registerPeriodicSync).not.toHaveBeenCalled()
        expect(reminderMocks.setReminderWorkerConsent).not.toHaveBeenCalled()
    })
})
