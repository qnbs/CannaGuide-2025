import { configureStore } from '@reduxjs/toolkit'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GrowReminderPanel } from './GrowReminderPanel'
import settingsReducer from '@/stores/slices/settingsSlice'
import simulationReducer from '@/stores/slices/simulationSlice'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
} from '@/services/notificationConsentFence'

const reminderMocks = vi.hoisted(() => ({
    buildReminders: vi.fn(() => []),
    buildReminderBatches: vi.fn(() => []),
    notifyDueReminders: vi.fn(async () => undefined),
    triggerWorkerReminderCheck: vi.fn(async () => undefined),
    syncRemindersToWorker: vi.fn(async () => undefined),
    setReminderWorkerConsent: vi.fn(
        async (_enabled?: boolean, _decisionId?: string | null) => true,
    ),
    requestPermission: vi.fn<() => Promise<NotificationPermission>>(),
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
    localStorage.clear()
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
        expect(reminderMocks.setReminderWorkerConsent).toHaveBeenCalledWith(
            true,
            expect.any(String),
        )
        expect(reminderMocks.setReminderWorkerConsent).toHaveBeenCalledWith(
            false,
            expect.any(String),
        )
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
        expect(reminderMocks.setReminderWorkerConsent).toHaveBeenCalledWith(
            false,
            expect.any(String),
        )
        expect(reminderMocks.setReminderWorkerConsent).not.toHaveBeenCalledWith(
            true,
            expect.any(String),
        )
    })

    it('does not apply a pending grant after another tab revokes consent', async () => {
        let resolvePermission: (permission: NotificationPermission) => void = () => undefined
        reminderMocks.requestPermission.mockImplementation(
            () => new Promise((resolve) => (resolvePermission = resolve)),
        )
        reminderMocks.setReminderWorkerConsent.mockImplementation(async (enabled, decisionId) => {
            if (!enabled) return true
            return commitNotificationConsentDecision(decisionId ?? null, true)
        })
        const { store } = renderPanel()
        fireEvent.click(screen.getByRole('button', { name: /enable notifications/i }))
        const newerTabDecision = beginNotificationConsentDecision()
        expect(commitNotificationConsentDecision(newerTabDecision, false)).toBe(true)

        await act(async () => resolvePermission('granted'))

        expect(store.getState().settings.settings.notifications).toMatchObject({
            enabled: false,
            userOptedIn: false,
        })
        expect(reminderMocks.setReminderWorkerConsent).toHaveBeenCalledWith(
            true,
            expect.any(String),
        )
    })
})
