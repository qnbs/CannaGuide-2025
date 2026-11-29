import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PlantStage, type AppSettings, type Plant } from '@/types'
import * as nativeBridgeService from '@/services/nativeBridgeService'

const platform = vi.hoisted(() => ({ isTauri: false }))

vi.mock('@/services/platformService', () => ({ platform }))

// Mock plantSimulationService before import
vi.mock('@/services/plantSimulationService', () => ({
    PLANT_STAGE_DETAILS: {
        [PlantStage.Seed]: { duration: 3, idealVitals: { vpd: { min: 0.4, max: 0.8 } } },
        [PlantStage.Germination]: { duration: 5, idealVitals: { vpd: { min: 0.4, max: 0.8 } } },
        [PlantStage.Seedling]: { duration: 14, idealVitals: { vpd: { min: 0.4, max: 0.8 } } },
        [PlantStage.Vegetative]: {
            duration: 28,
            idealVitals: { vpd: { min: 0.8, max: 1.2 }, ph: { min: 5.8, max: 6.5 } },
        },
        [PlantStage.Flowering]: { duration: 56, idealVitals: { vpd: { min: 1.0, max: 1.5 } } },
        [PlantStage.Harvest]: { duration: Infinity, idealVitals: { vpd: { min: 0.8, max: 1.2 } } },
    },
}))

import { growReminderService, type GrowReminder } from '@/services/growReminderService'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
    getNotificationConsentState,
} from '@/services/notificationConsentFence'

const makeSettings = (overrides: Partial<AppSettings['notifications']> = {}): AppSettings =>
    ({
        notifications: {
            enabled: true,
            userOptedIn: true,
            stageChange: true,
            problemDetected: true,
            harvestReady: true,
            newTask: true,
            lowWaterWarning: true,
            phDriftWarning: true,
            quietHours: { enabled: false, start: '22:00', end: '07:00' },
            ...overrides,
        },
    }) as AppSettings

const allowNotificationConsent = (): boolean => {
    const decisionId = beginNotificationConsentDecision()
    return commitNotificationConsentDecision(decisionId, true)
}

const makePlant = (overrides: Record<string, unknown> = {}): Plant =>
    ({
        id: 'plant-1',
        name: 'Test Plant',
        stage: PlantStage.Vegetative,
        age: 30,
        health: 80,
        environment: {
            temperature: 25,
            humidity: 60,
            vpd: 1.0,
            co2: 400,
        },
        medium: {
            moisture: 50,
            ph: 6.5,
            ec: 1.2,
        },
        ...overrides,
    }) as unknown as Plant

describe('GrowReminderService', () => {
    beforeEach(() => {
        localStorage.clear()
        vi.restoreAllMocks()
        platform.isTauri = false
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('filters worker reminders by each opted-in event preference', () => {
        const reminders = [
            { id: 'vpd', type: 'vpd' },
            { id: 'watering', type: 'watering' },
            { id: 'harvest', type: 'harvest' },
            { id: 'ph', type: 'ph' },
        ].map((reminder) => ({
            ...reminder,
            plantId: 'plant-1',
            plantName: 'Plant One',
            title: reminder.id,
            body: reminder.id,
            severity: 'info' as const,
            dueAt: 1,
        })) as GrowReminder[]

        const filtered = growReminderService.filterEnabledReminders(
            reminders,
            makeSettings({
                problemDetected: false,
                lowWaterWarning: false,
                newTask: false,
                harvestReady: true,
                phDriftWarning: false,
            }),
        )

        expect(filtered.map(({ id }) => id)).toEqual(['harvest'])
    })

    describe('buildReminders', () => {
        it('returns empty array for empty plant list', () => {
            expect(growReminderService.buildReminders([])).toEqual([])
        })

        it('generates VPD alarm when VPD is out of range', () => {
            const plant = makePlant({
                environment: { temperature: 25, humidity: 60, vpd: 2.0, co2: 400 },
            })
            const reminders = growReminderService.buildReminders([plant])
            const vpdReminder = reminders.find((r) => r.type === 'vpd')
            expect(vpdReminder).toBeDefined()
            expect(vpdReminder!.severity).toBe('warning')
        })

        it('does not generate VPD alarm when VPD is in range', () => {
            const plant = makePlant({
                environment: { temperature: 25, humidity: 60, vpd: 1.0, co2: 400 },
            })
            const reminders = growReminderService.buildReminders([plant])
            const vpdReminder = reminders.find((r) => r.type === 'vpd')
            expect(vpdReminder).toBeUndefined()
        })

        it('generates watering reminder for low moisture', () => {
            const plant = makePlant({ medium: { moisture: 30, ph: 6.5, ec: 1.2 } })
            const reminders = growReminderService.buildReminders([plant])
            const waterReminder = reminders.find((r) => r.type === 'watering')
            expect(waterReminder).toBeDefined()
            expect(waterReminder!.severity).toBe('warning')
        })

        it('generates critical watering reminder for very low moisture', () => {
            const plant = makePlant({ medium: { moisture: 20, ph: 6.5, ec: 1.2 } })
            const reminders = growReminderService.buildReminders([plant])
            const waterReminder = reminders.find((r) => r.type === 'watering')
            expect(waterReminder).toBeDefined()
            expect(waterReminder!.severity).toBe('critical')
        })

        it('does not generate watering reminder for adequate moisture', () => {
            const plant = makePlant({ medium: { moisture: 60, ph: 6.5, ec: 1.2 } })
            const reminders = growReminderService.buildReminders([plant])
            const waterReminder = reminders.find((r) => r.type === 'watering')
            expect(waterReminder).toBeUndefined()
        })

        it('generates harvest reminder for plants at harvest stage', () => {
            const plant = makePlant({ stage: PlantStage.Harvest, age: 110 })
            const reminders = growReminderService.buildReminders([plant])
            const harvestReminder = reminders.find((r) => r.type === 'harvest')
            expect(harvestReminder).toBeDefined()
        })

        it('handles multiple plants', () => {
            const plants = [
                makePlant({ id: 'p1', medium: { moisture: 20, ph: 6.5, ec: 1.2 } }),
                makePlant({
                    id: 'p2',
                    environment: { temperature: 25, humidity: 60, vpd: 2.0, co2: 400 },
                }),
            ]
            const reminders = growReminderService.buildReminders(plants)
            expect(reminders.length).toBeGreaterThanOrEqual(2)
        })

        it('generates pH reminder when pH is out of range', () => {
            const plant = makePlant({ medium: { moisture: 55, ph: 5.0, ec: 1.2 } })
            const reminders = growReminderService.buildReminders([plant])
            expect(reminders.some((r) => r.type === 'ph')).toBe(true)
        })

        it('generates seedling VPD reminder using seedling thresholds', () => {
            const plant = makePlant({
                stage: PlantStage.Seedling,
                environment: { temperature: 25, humidity: 60, vpd: 1.5, co2: 400 },
            })
            const reminders = growReminderService.buildReminders([plant])
            expect(reminders.some((r) => r.type === 'vpd')).toBe(true)
        })

        it('generates VPD alarm when VPD is below minimum', () => {
            const plant = makePlant({
                environment: { temperature: 25, humidity: 60, vpd: 0.3, co2: 400 },
            })
            const reminders = growReminderService.buildReminders([plant])
            expect(reminders.some((r) => r.type === 'vpd')).toBe(true)
        })

        it('generates harvest info when harvest window is within seven days', () => {
            const plant = makePlant({ age: 100 })
            const reminders = growReminderService.buildReminders([plant])
            const harvest = reminders.find((r) => r.type === 'harvest')
            expect(harvest).toBeDefined()
            expect(harvest!.severity).toBe('info')
            expect(harvest!.body).toContain('day(s)')
        })

        it('marks harvest as critical when window is within two days', () => {
            const plant = makePlant({ age: 105 })
            const reminders = growReminderService.buildReminders([plant])
            const harvest = reminders.find((r) => r.type === 'harvest')
            expect(harvest?.severity).toBe('critical')
        })

        it('uses open-now copy when harvest window has arrived', () => {
            const plant = makePlant({ age: 110 })
            const reminders = growReminderService.buildReminders([plant])
            const harvest = reminders.find((r) => r.type === 'harvest')
            expect(harvest?.body).toBe('Harvest window is open now.')
        })
    })

    describe('buildReminderBatches', () => {
        it('groups reminders by plant for one batch notification', () => {
            const reminders = [
                {
                    id: 'p1-watering',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'watering' as const,
                    title: 'Watering reminder: Plant One',
                    body: 'Moisture is low.',
                    severity: 'warning' as const,
                    dueAt: 10,
                },
                {
                    id: 'p1-ph',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'ph' as const,
                    title: 'pH drift detected: Plant One',
                    body: 'pH is outside range.',
                    severity: 'critical' as const,
                    dueAt: 5,
                },
            ]

            const batches = growReminderService.buildReminderBatches(reminders)

            expect(batches).toHaveLength(1)
            expect(batches[0]!.plantId).toBe('p1')
            expect(batches[0]!.reminders).toHaveLength(2)
            expect(batches[0]!.severity).toBe('critical')
            expect(batches[0]!.title).toBe('2 reminders for Plant One')
        })
    })

    describe('helpers', () => {
        it('builds batch trigger URLs for plant detail navigation', () => {
            expect(growReminderService.getBatchTriggerUrl('plant-42')).toContain('plant-42')
        })
    })

    describe('requestPermission', () => {
        it('returns denied when Notification API is unavailable', async () => {
            const originalNotification = globalThis.Notification
            // @ts-expect-error test shim
            delete globalThis.Notification
            await expect(growReminderService.requestPermission()).resolves.toBe('denied')
            globalThis.Notification = originalNotification
        })

        it('returns granted when permission is already granted', async () => {
            vi.stubGlobal('Notification', {
                permission: 'granted',
                requestPermission: vi.fn(),
            })
            await expect(growReminderService.requestPermission()).resolves.toBe('granted')
        })

        it('requests permission when not yet granted', async () => {
            const requestPermission = vi.fn().mockResolvedValue('default')
            vi.stubGlobal('Notification', {
                permission: 'default',
                requestPermission,
            })
            await expect(growReminderService.requestPermission()).resolves.toBe('default')
            expect(requestPermission).toHaveBeenCalled()
        })

        it('uses the platform-aware permission service for Tauri opt-in', async () => {
            platform.isTauri = true
            const requestPermission = vi
                .spyOn(nativeBridgeService, 'requestNotificationPermission')
                .mockResolvedValue(true)

            await expect(growReminderService.requestPermission()).resolves.toBe('granted')

            expect(requestPermission).toHaveBeenCalledOnce()
        })
    })

    describe('service worker messaging', () => {
        it('does not wait for an intentionally absent service worker in Tauri', async () => {
            platform.isTauri = true
            const getRegistration = vi.fn().mockResolvedValue(undefined)
            const ready = vi.fn(() => new Promise<ServiceWorkerRegistration>(() => undefined))
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: null,
                    getRegistration,
                    get ready() {
                        return ready()
                    },
                },
            })
            const decisionId = beginNotificationConsentDecision()

            await expect(
                growReminderService.setReminderWorkerConsent(true, decisionId),
            ).resolves.toBe(true)
            await growReminderService.syncRemindersToWorker([])

            expect(getNotificationConsentState()).toEqual({
                decisionId,
                userOptedIn: true,
            })
            expect(getRegistration).not.toHaveBeenCalled()
            expect(ready).not.toHaveBeenCalled()
        })

        it('does not wait for worker readiness when a browser has no registration', async () => {
            expect(allowNotificationConsent()).toBe(true)
            const getRegistration = vi.fn().mockResolvedValue(undefined)
            const ready = vi.fn(() => new Promise<ServiceWorkerRegistration>(() => undefined))
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: null,
                    getRegistration,
                    get ready() {
                        return ready()
                    },
                },
            })
            const decisionId = beginNotificationConsentDecision()

            await expect(
                growReminderService.setReminderWorkerConsent(true, decisionId),
            ).resolves.toBe(true)

            expect(getRegistration).toHaveBeenCalledOnce()
            expect(ready).not.toHaveBeenCalled()
        })

        it('syncRemindersToWorker posts to the active controller', async () => {
            expect(allowNotificationConsent()).toBe(true)
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage },
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })

            const reminders = [
                {
                    id: 'p1-watering',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'watering' as const,
                    title: 'Water',
                    body: 'Low moisture',
                    severity: 'warning' as const,
                    dueAt: 1,
                },
            ]

            const quietHours = { enabled: true, start: '22:00', end: '07:00' }
            await growReminderService.syncRemindersToWorker(reminders, quietHours)
            expect(postMessage).toHaveBeenCalledWith({
                type: 'UPDATE_REMINDERS',
                payload: reminders,
                quietHours,
            })
        })

        it('syncRemindersToWorker posts to registration.active when controller is missing', async () => {
            expect(allowNotificationConsent()).toBe(true)
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: null,
                    getRegistration: vi.fn().mockResolvedValue({
                        active: { postMessage },
                    }),
                },
            })

            await growReminderService.syncRemindersToWorker([])
            expect(postMessage).toHaveBeenCalledWith({
                type: 'UPDATE_REMINDERS',
                payload: [],
                quietHours: { enabled: false, start: '22:00', end: '07:00' },
            })
        })

        it('does not re-arm background sync from a reminder-data refresh', async () => {
            expect(allowNotificationConsent()).toBe(true)
            const getRegistration = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage: vi.fn() },
                    getRegistration,
                },
            })
            const reminder: GrowReminder = {
                id: 'p1-watering',
                plantId: 'p1',
                plantName: 'Plant One',
                type: 'watering',
                title: 'Water',
                body: 'Low moisture',
                severity: 'warning',
                dueAt: 1,
            }

            await growReminderService.syncRemindersToWorker([reminder])

            expect(getRegistration).not.toHaveBeenCalled()
        })

        it('does not post a stale reminder snapshot after another tab withdraws consent', async () => {
            const decisionId = beginNotificationConsentDecision()
            expect(commitNotificationConsentDecision(decisionId, false)).toBe(true)
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage },
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })

            await growReminderService.syncRemindersToWorker([
                {
                    id: 'p1-watering',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'watering',
                    title: 'Water',
                    body: 'Low moisture',
                    severity: 'warning',
                    dueAt: 1,
                },
            ])

            expect(postMessage).not.toHaveBeenCalled()
        })

        it('keeps worker consent separate from reminder data refreshes', async () => {
            expect(allowNotificationConsent()).toBe(true)
            let resolveReady: (registration: ServiceWorkerRegistration) => void = () => undefined
            const ready = new Promise<ServiceWorkerRegistration>((resolve) => {
                resolveReady = resolve
            })
            const postMessage = vi.fn()
            const registration = {
                active: null,
            } as unknown as ServiceWorkerRegistration
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: null,
                    getRegistration: vi.fn().mockResolvedValue(registration),
                    ready,
                },
            })

            const reminders = [
                {
                    id: 'p1-watering',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'watering' as const,
                    title: 'Water',
                    body: 'Low moisture',
                    severity: 'warning' as const,
                    dueAt: 1,
                },
            ]
            const pendingUpdate = growReminderService.syncRemindersToWorker(reminders)
            await Promise.resolve()
            const pendingOptOut = growReminderService.setReminderWorkerConsent(false)
            resolveReady({ active: { postMessage } } as unknown as ServiceWorkerRegistration)
            await Promise.all([pendingUpdate, pendingOptOut])

            expect(postMessage).toHaveBeenCalledTimes(2)
            expect(postMessage).toHaveBeenCalledWith({
                type: 'UPDATE_REMINDERS',
                payload: reminders,
                quietHours: { enabled: false, start: '22:00', end: '07:00' },
            })
            expect(postMessage).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'SET_REMINDER_CONSENT',
                    userOptedIn: false,
                    decisionId: expect.any(String),
                }),
            )
            expect(postMessage.mock.calls.map(([message]) => message.type)).toEqual([
                'UPDATE_REMINDERS',
                'SET_REMINDER_CONSENT',
            ])
        })

        it('does not apply a queued opt-in after a newer opt-out', async () => {
            expect(allowNotificationConsent()).toBe(true)
            let resolveReady: (registration: ServiceWorkerRegistration) => void = () => undefined
            const ready = new Promise<ServiceWorkerRegistration>((resolve) => {
                resolveReady = resolve
            })
            const postMessage = vi.fn()
            const registration = {
                active: null,
            } as unknown as ServiceWorkerRegistration
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: null,
                    getRegistration: vi.fn().mockResolvedValue(registration),
                    ready,
                },
            })

            const reminders = [
                {
                    id: 'p1-watering',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'watering' as const,
                    title: 'Water',
                    body: 'Low moisture',
                    severity: 'warning' as const,
                    dueAt: 1,
                },
            ]
            const pendingUpdate = growReminderService.syncRemindersToWorker(reminders)
            await Promise.resolve()
            const decisionId = beginNotificationConsentDecision()
            expect(decisionId).not.toBeNull()
            const pendingOptIn = growReminderService.setReminderWorkerConsent(true, decisionId)
            const pendingOptOut = growReminderService.setReminderWorkerConsent(false)
            resolveReady({ active: { postMessage } } as unknown as ServiceWorkerRegistration)
            await Promise.all([pendingUpdate, pendingOptIn, pendingOptOut])

            expect(postMessage).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'UPDATE_REMINDERS', payload: reminders }),
            )
            expect(postMessage).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'SET_REMINDER_CONSENT',
                    userOptedIn: false,
                    decisionId: expect.any(String),
                }),
            )
            expect(postMessage).not.toHaveBeenCalledWith({
                type: 'SET_REMINDER_CONSENT',
                userOptedIn: true,
                decisionId: expect.any(String),
            })
            expect(postMessage.mock.calls.map(([message]) => message)).toEqual([
                expect.objectContaining({ type: 'UPDATE_REMINDERS', payload: reminders }),
                expect.objectContaining({ type: 'SET_REMINDER_CONSENT', userOptedIn: false }),
            ])
        })

        it('persists a current decision before asking the worker to enable consent', async () => {
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage },
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })

            const decisionId = beginNotificationConsentDecision()
            await growReminderService.setReminderWorkerConsent(false, decisionId)
            await growReminderService.setReminderWorkerConsent(true, decisionId)

            expect(postMessage).toHaveBeenCalledTimes(2)
            expect(postMessage).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'SET_REMINDER_CONSENT',
                    userOptedIn: false,
                    decisionId: expect.any(String),
                }),
            )
            expect(postMessage).toHaveBeenLastCalledWith({
                type: 'SET_REMINDER_CONSENT',
                userOptedIn: true,
                decisionId,
            })
        })

        it('does not post an opt-in after a newer tab decision revoked it', async () => {
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage },
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })
            const staleEnable = beginNotificationConsentDecision()
            const currentDisable = beginNotificationConsentDecision()

            expect(commitNotificationConsentDecision(currentDisable, false)).toBe(true)
            await expect(
                growReminderService.setReminderWorkerConsent(true, staleEnable),
            ).resolves.toBe(false)
            expect(postMessage).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'SET_REMINDER_CONSENT',
                    userOptedIn: true,
                }),
            )
        })

        it('triggerWorkerReminderCheck posts a reminder-check request', async () => {
            const postMessage = vi.fn()
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    controller: { postMessage },
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })

            await growReminderService.triggerWorkerReminderCheck()
            expect(postMessage).toHaveBeenCalledWith({ type: 'REQUEST_REMINDER_CHECK' })
        })
    })

    describe('notifyDueReminders', () => {
        const reminders = [
            {
                id: 'p1-watering',
                plantId: 'p1',
                plantName: 'Plant One',
                type: 'watering' as const,
                title: 'Watering reminder: Plant One',
                body: 'Moisture is low.',
                severity: 'warning' as const,
                dueAt: Date.now(),
            },
        ]

        it('skips notifications when permission is not granted', async () => {
            const showNotification = vi.fn()
            vi.stubGlobal('Notification', { permission: 'denied' })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({ showNotification }),
                },
            })

            await growReminderService.notifyDueReminders(reminders, makeSettings())
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('routes Tauri reminders through the native notification bridge', async () => {
            allowNotificationConsent()
            platform.isTauri = true
            const notification = vi.fn()
            Object.defineProperty(notification, 'permission', { value: 'denied' })
            vi.stubGlobal('Notification', notification)
            const getPermission = vi
                .spyOn(nativeBridgeService, 'getNotificationPermissionState')
                .mockResolvedValue('granted')
            const sendNative = vi
                .spyOn(nativeBridgeService, 'sendNotification')
                .mockResolvedValue(true)

            await growReminderService.notifyDueReminders(reminders, makeSettings())

            expect(getPermission).toHaveBeenCalledOnce()
            expect(sendNative).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: reminders[0]?.title,
                    body: reminders[0]?.body,
                }),
                expect.any(Function),
            )
            expect(notification).not.toHaveBeenCalled()
        })

        it('requires explicit app opt-in even when browser permission is granted', async () => {
            const showNotification = vi.fn()
            vi.stubGlobal('Notification', { permission: 'granted' })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({ showNotification }),
                },
            })

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({ userOptedIn: false }),
            )

            expect(showNotification).not.toHaveBeenCalled()
        })

        it('blocks a stale tab snapshot after shared consent is revoked', async () => {
            const showNotification = vi.fn()
            vi.stubGlobal('Notification', { permission: 'granted' })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({ showNotification }),
                },
            })
            const decisionId = beginNotificationConsentDecision()
            expect(commitNotificationConsentDecision(decisionId, false)).toBe(true)

            await growReminderService.notifyDueReminders(reminders, makeSettings())

            expect(showNotification).not.toHaveBeenCalled()
        })

        it('skips notifications during quiet hours', async () => {
            const showNotification = vi.fn()
            vi.stubGlobal('Notification', { permission: 'granted' })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({ showNotification }),
                },
            })

            vi.spyOn(Date.prototype, 'getHours').mockReturnValue(23)
            vi.spyOn(Date.prototype, 'getMinutes').mockReturnValue(0)

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({
                    quietHours: { enabled: true, start: '22:00', end: '07:00' },
                }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('shows a service worker notification for enabled reminders', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(reminders, makeSettings())
            expect(showNotification).toHaveBeenCalled()
            expect(localStorage.getItem('cg.reminders.lastNotified')).toContain('p1')
        })

        it('falls back to the Notification constructor without a service worker', async () => {
            const notificationCtor = vi.fn()
            vi.stubGlobal('Notification', notificationCtor)
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue(undefined),
                },
            })

            await growReminderService.notifyDueReminders(reminders, makeSettings())
            expect(notificationCtor).toHaveBeenCalled()
        })

        it('respects per-type notification settings', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({ lowWaterWarning: false, newTask: false }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('does not re-notify batches within the cooldown window', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            localStorage.setItem('cg.reminders.lastNotified', JSON.stringify({ p1: Date.now() }))

            await growReminderService.notifyDueReminders(reminders, makeSettings())
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('filters reminders to a target plant id', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            const mixed = [
                ...reminders,
                {
                    id: 'p2-vpd',
                    plantId: 'p2',
                    plantName: 'Plant Two',
                    type: 'vpd' as const,
                    title: 'VPD alarm for Plant Two',
                    body: 'Out of range',
                    severity: 'warning' as const,
                    dueAt: Date.now(),
                },
            ]

            await growReminderService.notifyDueReminders(mixed, makeSettings(), 'p2')
            expect(showNotification).toHaveBeenCalledWith(
                'VPD alarm for Plant Two',
                expect.objectContaining({ body: 'Out of range' }),
            )
        })

        it('skips harvest reminders when harvest notifications are disabled', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            const harvestOnly = [
                {
                    id: 'p1-harvest',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'harvest' as const,
                    title: 'Harvest reminder: Plant One',
                    body: 'Soon',
                    severity: 'info' as const,
                    dueAt: Date.now(),
                },
            ]

            await growReminderService.notifyDueReminders(
                harvestOnly,
                makeSettings({ harvestReady: false }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('skips notifications when the master toggle is disabled', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({ enabled: false }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('delivers notifications outside overnight quiet hours', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            vi.spyOn(Date.prototype, 'getHours').mockReturnValue(12)
            vi.spyOn(Date.prototype, 'getMinutes').mockReturnValue(0)

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({
                    quietHours: { enabled: true, start: '22:00', end: '07:00' },
                }),
            )
            expect(showNotification).toHaveBeenCalled()
        })

        it('ignores invalid quiet-hour values and still notifies', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({
                    quietHours: { enabled: true, start: 'invalid', end: '07:00' },
                }),
            )
            expect(showNotification).toHaveBeenCalled()
        })

        it('skips VPD reminders when problem detection notifications are disabled', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            const vpdOnly = [
                {
                    id: 'p1-vpd',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'vpd' as const,
                    title: 'VPD alarm for Plant One',
                    body: 'Out of range',
                    severity: 'warning' as const,
                    dueAt: Date.now(),
                },
            ]

            await growReminderService.notifyDueReminders(
                vpdOnly,
                makeSettings({ problemDetected: false }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('skips pH reminders when pH drift notifications are disabled', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            const phOnly = [
                {
                    id: 'p1-ph',
                    plantId: 'p1',
                    plantName: 'Plant One',
                    type: 'ph' as const,
                    title: 'pH drift detected: Plant One',
                    body: 'Out of range',
                    severity: 'warning' as const,
                    dueAt: Date.now(),
                },
            ]

            await growReminderService.notifyDueReminders(
                phOnly,
                makeSettings({ phDriftWarning: false }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('treats equal quiet-hour start/end as always quiet', async () => {
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(
                reminders,
                makeSettings({
                    quietHours: { enabled: true, start: '09:00', end: '09:00' },
                }),
            )
            expect(showNotification).not.toHaveBeenCalled()
        })

        it('recovers from corrupt snooze storage and still notifies', async () => {
            localStorage.setItem('cg.reminders.lastNotified', '{not-json')
            const showNotification = vi.fn().mockResolvedValue(undefined)
            vi.stubGlobal('Notification', vi.fn())
            Object.defineProperty(globalThis.Notification, 'permission', {
                configurable: true,
                value: 'granted',
            })
            vi.stubGlobal('navigator', {
                serviceWorker: {
                    getRegistration: vi.fn().mockResolvedValue({
                        scope: 'https://example.test/',
                        showNotification,
                    }),
                },
            })

            await growReminderService.notifyDueReminders(reminders, makeSettings())
            expect(showNotification).toHaveBeenCalled()
        })
    })

    describe('service worker guards', () => {
        it('syncRemindersToWorker no-ops without service worker support', async () => {
            vi.stubGlobal('navigator', {})
            await expect(growReminderService.syncRemindersToWorker([])).resolves.toBeUndefined()
        })

        it('triggerWorkerReminderCheck no-ops without service worker support', async () => {
            vi.stubGlobal('navigator', {})
            await expect(growReminderService.triggerWorkerReminderCheck()).resolves.toBeUndefined()
        })
    })
})
