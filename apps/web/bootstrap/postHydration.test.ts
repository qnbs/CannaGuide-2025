import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { configureStore, combineReducers } from '@reduxjs/toolkit'
import { runPostHydrationServices } from './postHydration'
import { createAppStoreSync } from '@/stores/store'
import { growReminderService } from '@/services/growReminderService'
import { releaseWriteHold } from '@/services/desktopLifecycleService'
import {
    beginNotificationConsentDecision,
    commitNotificationConsentDecision,
    NOTIFICATION_CONSENT_STORAGE_KEY,
} from '@/services/notificationConsentFence'
import type { AppStore } from '@/stores/store'
import settingsReducer, { setSetting } from '@/stores/slices/settingsSlice'
import simulationReducer from '@/stores/slices/simulationSlice'
import archivesReducer, { setArchivedMentorResponses } from '@/stores/slices/archivesSlice'

const mockStrainInit = vi.fn().mockResolvedValue(undefined)
const mockTtsInit = vi.fn()
const mockSetAiMode = vi.fn()
const mockMqttInit = vi.fn()
const mockLoadPersistedPassword = vi.fn().mockResolvedValue(undefined)
const mockInitWorkers = vi.fn().mockResolvedValue(undefined)
const mockProactiveInit = vi.fn()
const mockRequestNotification = vi.fn()
const mockGetNotificationPermissionState = vi.fn().mockResolvedValue('granted')
const mockScheduleIdlePreload = vi.fn()
const mockStartBackgroundPrecomputation = vi.fn()
const mockSetAppReady = vi.fn()
const platformMocks = vi.hoisted(() => ({
    isTauri: false,
    listen: vi.fn(),
    invoke: vi.fn(),
    order: [] as string[],
}))

vi.mock('@/services/strainService', () => ({
    strainService: { init: () => mockStrainInit() },
}))

vi.mock('@/services/ttsService', () => ({
    ttsService: { init: () => mockTtsInit() },
}))

vi.mock('@/stores/useUIStore', () => ({
    getUISnapshot: () => ({ setAppReady: mockSetAppReady }),
}))

vi.mock('@/services/aiService', () => ({
    setAiMode: (...args: unknown[]) => mockSetAiMode(...args),
}))

vi.mock('@/services/mqttClientService', () => ({
    mqttClientService: { init: (...args: unknown[]) => mockMqttInit(...args) },
}))

vi.mock('@/stores/useIotStore', () => ({
    useIotStore: {
        getState: () => ({ loadPersistedPassword: () => mockLoadPersistedPassword() }),
    },
}))

vi.mock('./workers', () => ({
    initializeWorkerInfrastructure: (...args: unknown[]) => mockInitWorkers(...args),
}))

vi.mock('@/services/proactiveCoachService', () => ({
    proactiveCoachService: { init: (...args: unknown[]) => mockProactiveInit(...args) },
}))

vi.mock('@/services/nativeBridgeService', () => ({
    requestNotificationPermission: () => mockRequestNotification(),
    getNotificationPermissionState: () => mockGetNotificationPermissionState(),
}))

const { clearPersistentCache } = vi.hoisted(() => ({ clearPersistentCache: vi.fn() }))
vi.mock('@/services/local-ai/cache/cacheService', () => ({ clearPersistentCache }))

vi.mock('@/services/local-ai', () => ({
    localAiPreloadService: { scheduleIdlePreload: () => mockScheduleIdlePreload() },
    startBackgroundPrecomputation: (...args: unknown[]) =>
        mockStartBackgroundPrecomputation(...args),
}))

vi.mock('@/services/platformService', () => ({
    platform: {
        get isTauri() {
            return platformMocks.isTauri
        },
    },
}))

vi.mock('@tauri-apps/api/event', () => ({
    listen: platformMocks.listen,
}))

vi.mock('@tauri-apps/api/core', () => ({
    invoke: platformMocks.invoke,
    Channel: class {},
}))

vi.mock('@/services/offlineActionReplayService', () => ({
    registerOfflineActionReplayListener: vi.fn(),
}))

vi.mock('@/i18n', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/i18n')>()
    return {
        ...actual,
        changeAppLanguage: vi.fn().mockResolvedValue(undefined),
    }
})

const createTestStore = (): AppStore =>
    configureStore({
        reducer: combineReducers({
            settings: settingsReducer,
            simulation: simulationReducer,
            archives: archivesReducer,
        }),
    }) as unknown as AppStore

// A quit's write hold must not leak into the next test's quit or final save.
afterEach(() => {
    releaseWriteHold()
    localStorage.removeItem(NOTIFICATION_CONSENT_STORAGE_KEY)
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

const storeWithSavedAnswer = (clearOnExit: boolean): AppStore => {
    const store = createTestStore()
    store.dispatch(setArchivedMentorResponses([{ id: 'saved' } as never]))
    store.dispatch(setSetting({ path: 'privacy.clearAiHistoryOnExit', value: clearOnExit }))
    return store
}

describe('runPostHydrationServices', () => {
    it.each([true, false])(
        'empties the answer cache of the local AI only with "clear on exit" on: %s (GH #678)',
        async (clearOnExit) => {
            clearPersistentCache.mockReset().mockImplementation(() => Promise.resolve())
            await runPostHydrationServices(storeWithSavedAnswer(clearOnExit))
            expect(clearPersistentCache).toHaveBeenCalledTimes(clearOnExit ? 1 : 0)
        },
    )

    it('still starts when the answer cache cannot be emptied', async () => {
        clearPersistentCache.mockReset().mockRejectedValue(new Error('blocked'))
        const store = storeWithSavedAnswer(true)

        await runPostHydrationServices(store)

        expect(mockSetAppReady).toHaveBeenCalledWith(true)
        expect(mockMqttInit).toHaveBeenCalledWith(store)
    })

    beforeEach(() => {
        vi.clearAllMocks()
        mockLoadPersistedPassword.mockReset()
        mockLoadPersistedPassword.mockResolvedValue(undefined)
        platformMocks.isTauri = false
        platformMocks.listen.mockReset()
        platformMocks.invoke.mockReset()
        platformMocks.order.length = 0
        document.body.removeAttribute('data-app-ready')
    })

    it('clears the saved AI answers on the loaded data when the setting is on (#678)', async () => {
        const store = storeWithSavedAnswer(true)

        await runPostHydrationServices(store)

        expect(store.getState().archives.archivedMentorResponses).toEqual([])
    })

    it('keeps the saved AI answers when the setting is off', async () => {
        const store = storeWithSavedAnswer(false)

        await runPostHydrationServices(store)

        expect(store.getState().archives.archivedMentorResponses).toHaveLength(1)
    })

    it('syncs reminder data without mutating background worker consent', async () => {
        const syncWorker = vi
            .spyOn(growReminderService, 'syncRemindersToWorker')
            .mockResolvedValue(undefined)
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(false)
        vi.stubGlobal('Notification', { permission: 'granted' })
        const store = createTestStore()
        const quietHours = store.getState().settings.settings.notifications.quietHours

        await runPostHydrationServices(store)
        expect(syncWorker).toHaveBeenCalledWith([], quietHours)
        expect(setWorkerConsent).not.toHaveBeenCalled()

        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
        store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
        expect(syncWorker).toHaveBeenLastCalledWith([], quietHours)

        store.dispatch(setSetting({ path: 'notifications.quietHours.start', value: '23:00' }))
        expect(syncWorker).toHaveBeenLastCalledWith([], expect.objectContaining({ start: '23:00' }))
        const beforePreferenceChange = syncWorker.mock.calls.length
        store.dispatch(setSetting({ path: 'notifications.problemDetected', value: false }))
        expect(syncWorker).toHaveBeenCalledTimes(beforePreferenceChange + 1)

        store.dispatch(setSetting({ path: 'notifications.enabled', value: false }))
        expect(syncWorker).toHaveBeenLastCalledWith(
            [],
            store.getState().settings.settings.notifications.quietHours,
        )
        expect(setWorkerConsent).not.toHaveBeenCalled()

        syncWorker.mockRestore()
    })

    it('replays current reminder consent when the service worker becomes ready later', async () => {
        let resolveReady: (registration: ServiceWorkerRegistration) => void = () => undefined
        const ready = new Promise<ServiceWorkerRegistration>((resolve) => {
            resolveReady = resolve
        })
        vi.stubGlobal('navigator', { serviceWorker: { ready } })
        vi.stubGlobal('Notification', { permission: 'granted' })

        const decisionId = beginNotificationConsentDecision()
        expect(decisionId).not.toBeNull()
        expect(commitNotificationConsentDecision(decisionId, true)).toBe(true)
        const store = createTestStore()
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
        store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
        const syncWorker = vi
            .spyOn(growReminderService, 'syncRemindersToWorker')
            .mockResolvedValue(undefined)
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(true)

        await runPostHydrationServices(store)
        expect(setWorkerConsent).not.toHaveBeenCalled()
        const initialSyncCount = syncWorker.mock.calls.length

        resolveReady({ active: {} } as ServiceWorkerRegistration)
        await vi.waitFor(() => expect(setWorkerConsent).toHaveBeenCalledWith(true, decisionId))
        await vi.waitFor(() => expect(syncWorker).toHaveBeenCalledTimes(initialSyncCount + 1))

        expect(setWorkerConsent.mock.invocationCallOrder[0]).toBeLessThan(
            syncWorker.mock.invocationCallOrder.at(-1) ?? Number.POSITIVE_INFINITY,
        )
    })

    it('replays a withdrawn consent decision when the service worker becomes ready later', async () => {
        let resolveReady: (registration: ServiceWorkerRegistration) => void = () => undefined
        const ready = new Promise<ServiceWorkerRegistration>((resolve) => {
            resolveReady = resolve
        })
        vi.stubGlobal('navigator', { serviceWorker: { ready } })
        vi.stubGlobal('Notification', { permission: 'granted' })

        const initialDecisionId = beginNotificationConsentDecision()
        expect(initialDecisionId).not.toBeNull()
        expect(commitNotificationConsentDecision(initialDecisionId, true)).toBe(true)
        const store = createTestStore()
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
        store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
        vi.spyOn(growReminderService, 'syncRemindersToWorker').mockResolvedValue(undefined)
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(true)

        await runPostHydrationServices(store)
        expect(setWorkerConsent).not.toHaveBeenCalled()

        const revokeDecisionId = beginNotificationConsentDecision()
        expect(revokeDecisionId).not.toBeNull()
        expect(commitNotificationConsentDecision(revokeDecisionId, false)).toBe(true)
        store.dispatch(setSetting({ path: 'notifications.enabled', value: false }))
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: false }))

        resolveReady({ active: {} } as ServiceWorkerRegistration)
        await vi.waitFor(() =>
            expect(setWorkerConsent).toHaveBeenCalledWith(false, revokeDecisionId),
        )
        expect(setWorkerConsent).not.toHaveBeenCalledWith(true, initialDecisionId)
        expect(mockGetNotificationPermissionState).not.toHaveBeenCalled()
    })

    it('does not replay an opt-in withdrawn while permission synchronization is pending', async () => {
        let resolveReady: (registration: ServiceWorkerRegistration) => void = () => undefined
        const ready = new Promise<ServiceWorkerRegistration>((resolve) => {
            resolveReady = resolve
        })
        let resolvePermission: (permission: NotificationPermission) => void = () => undefined
        mockGetNotificationPermissionState.mockImplementationOnce(
            () => new Promise<NotificationPermission>((resolve) => (resolvePermission = resolve)),
        )
        vi.stubGlobal('navigator', { serviceWorker: { ready } })
        vi.stubGlobal('Notification', { permission: 'granted' })

        const decisionId = beginNotificationConsentDecision()
        expect(decisionId).not.toBeNull()
        expect(commitNotificationConsentDecision(decisionId, true)).toBe(true)
        const store = createTestStore()
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: true }))
        store.dispatch(setSetting({ path: 'notifications.enabled', value: true }))
        const syncWorker = vi
            .spyOn(growReminderService, 'syncRemindersToWorker')
            .mockResolvedValue(undefined)
        const setWorkerConsent = vi
            .spyOn(growReminderService, 'setReminderWorkerConsent')
            .mockResolvedValue(true)

        await runPostHydrationServices(store)
        resolveReady({ active: {} } as ServiceWorkerRegistration)
        await vi.waitFor(() => expect(mockGetNotificationPermissionState).toHaveBeenCalledOnce())

        const revokeDecisionId = beginNotificationConsentDecision()
        expect(revokeDecisionId).not.toBeNull()
        expect(commitNotificationConsentDecision(revokeDecisionId, false)).toBe(true)
        store.dispatch(setSetting({ path: 'notifications.enabled', value: false }))
        store.dispatch(setSetting({ path: 'notifications.userOptedIn', value: false }))
        const syncCountAfterRevocation = syncWorker.mock.calls.length

        resolvePermission('granted')
        await new Promise((resolve) => setTimeout(resolve, 0))

        expect(setWorkerConsent).not.toHaveBeenCalledWith(true, decisionId)
        expect(syncWorker).toHaveBeenCalledTimes(syncCountAfterRevocation)
    })

    it('initializes blocking services before parallel imports', async () => {
        const store = createTestStore()
        const callOrder: string[] = []

        mockStrainInit.mockImplementation(async () => {
            callOrder.push('strain')
        })
        mockTtsInit.mockImplementation(() => {
            callOrder.push('tts')
        })
        mockInitWorkers.mockImplementation(async () => {
            callOrder.push('workers')
        })

        await runPostHydrationServices(store)

        expect(callOrder.indexOf('strain')).toBeLessThan(callOrder.indexOf('workers'))
        expect(callOrder.indexOf('tts')).toBeLessThan(callOrder.indexOf('workers'))
        expect(mockSetAppReady).toHaveBeenCalledWith(true)
        expect(document.body.getAttribute('data-app-ready')).toBe('true')
        expect(mockSetAiMode).toHaveBeenCalled()
        expect(mockMqttInit).toHaveBeenCalledWith(store)
        expect(mockProactiveInit).toHaveBeenCalledWith(store)
        expect(mockRequestNotification).not.toHaveBeenCalled()
        // The offline-model preload is opt-in (localAi.autoPreloadOnStartup,
        // default false), so boot must NOT start a multi-hundred-megabyte
        // download. See the dedicated cases below for both directions.
        expect(mockScheduleIdlePreload).not.toHaveBeenCalled()
        expect(mockStartBackgroundPrecomputation).toHaveBeenCalled()
        expect(mockSetAppReady).toHaveBeenCalledWith(true)
        expect(document.body.getAttribute('data-app-ready')).toBe('true')
    })

    it('loads the saved MQTT password before the IoT client can connect with it', async () => {
        const order: string[] = []
        let finishLoad: () => void = () => undefined
        mockLoadPersistedPassword.mockImplementation(
            () =>
                new Promise<void>((resolve) => {
                    finishLoad = () => {
                        order.push('load')
                        resolve()
                    }
                }),
        )
        mockMqttInit.mockImplementation(() => {
            order.push('init')
        })
        const started = runPostHydrationServices(createTestStore())
        await vi.waitFor(() => expect(mockLoadPersistedPassword).toHaveBeenCalled())
        expect(mockMqttInit).not.toHaveBeenCalled()
        finishLoad()
        await started
        expect(order).toEqual(['load', 'init'])
    })

    it('starts the IoT client after a bounded wait when the password load stalls', async () => {
        vi.useFakeTimers()
        try {
            mockLoadPersistedPassword.mockImplementation(() => new Promise<void>(() => undefined))
            const { IOT_START_WAIT_MS } = await import('./postHydration')
            const started = runPostHydrationServices(createTestStore())
            await vi.advanceTimersByTimeAsync(IOT_START_WAIT_MS - 1)
            expect(mockMqttInit).not.toHaveBeenCalled()
            await vi.advanceTimersByTimeAsync(1)
            await vi.waitFor(() => expect(mockMqttInit).toHaveBeenCalledOnce())
            await vi.runOnlyPendingTimersAsync()
            await started
        } finally {
            vi.useRealTimers()
        }
    })

    it('leaves no start-wait timer behind once the saved login is read in time', async () => {
        vi.useFakeTimers()
        try {
            const { IOT_START_WAIT_MS } = await import('./postHydration')
            await runPostHydrationServices(createTestStore())
            const before = vi.getTimerCount()
            await vi.advanceTimersByTimeAsync(IOT_START_WAIT_MS)
            // Only a timer this start left behind would fire and disappear here.
            expect(vi.getTimerCount()).toBe(before)
            expect(mockMqttInit).toHaveBeenCalledOnce()
        } finally {
            vi.useRealTimers()
        }
    })

    it('still starts the IoT client when the saved password cannot be loaded', async () => {
        mockLoadPersistedPassword.mockRejectedValue(new Error('decrypt failed'))
        const store = createTestStore()
        await runPostHydrationServices(store)
        expect(mockMqttInit).toHaveBeenCalledWith(store)
    })

    it.each([false, true])(
        'restores the saved Local-Only setting before any service starts (local-only: %s)',
        async (localOnly) => {
            const { isLocalOnlyMode, setLocalOnlyMode } =
                await import('@/services/localOnlyModeService')
            setLocalOnlyMode(!localOnly)
            const store = createTestStore()
            if (localOnly)
                store.dispatch(setSetting({ path: 'privacy.localOnlyMode', value: true }))
            await runPostHydrationServices(store)
            expect(isLocalOnlyMode()).toBe(localOnly)
        },
    )

    it('does not preload offline models when the opt-in is off (default)', async () => {
        const store = createTestStore()
        await runPostHydrationServices(store)
        expect(mockScheduleIdlePreload).not.toHaveBeenCalled()
    })

    it('preloads offline models once the user opts in', async () => {
        const store = createTestStore()
        store.dispatch(setSetting({ path: 'localAi.autoPreloadOnStartup', value: true }))
        await runPostHydrationServices(store)
        expect(mockScheduleIdlePreload).toHaveBeenCalled()
    })

    /** Holds a save open until the test releases it. */
    const saveGate = (() => {
        let held: Promise<void> | null = null
        let release: () => void = () => undefined
        return {
            hold: () => {
                held = new Promise<void>((resolve) => (release = resolve))
            },
            release: () => {
                release()
                held = null
            },
            wait: () => held ?? Promise.resolve(),
        }
    })()

    /** Collects the Tauri event listeners by event name. */
    const captureListeners = (onListen?: (event: string) => void) => {
        const listeners = new Map<string, () => Promise<void>>()
        platformMocks.listen.mockImplementation(
            async (event: string, callback: () => Promise<void>) => {
                onListen?.(event)
                listeners.set(event, callback)
                return () => {}
            },
        )
        return listeners
    }

    it('routes the Tauri before-quit flush through the coordinated persistence path', async () => {
        // The real store: the desktop save compares every slice a snapshot writes.
        const store = createAppStoreSync()
        const flushPersistedState = vi.fn().mockResolvedValue(true)
        platformMocks.isTauri = true
        const listeners = captureListeners()

        await runPostHydrationServices(store, flushPersistedState)
        await listeners.get('tauri://before-quit')?.()

        expect(platformMocks.listen).toHaveBeenCalledWith(
            'tauri://before-quit',
            expect.any(Function),
        )
        expect(flushPersistedState).toHaveBeenCalledOnce()
    })

    it('registers the quit listener before slower startup work and confirms only after the save', async () => {
        // The real store: the desktop save compares every slice a snapshot writes.
        const store = createAppStoreSync()
        const flushPersistedState = vi.fn(async () => {
            platformMocks.order.push('save')
            await saveGate.wait()
            return true
        })
        platformMocks.isTauri = true
        const listeners = captureListeners((event) => platformMocks.order.push(`listen ${event}`))
        mockStrainInit.mockImplementation(async () => {
            platformMocks.order.push('strains')
        })
        platformMocks.invoke.mockImplementation(async (command: string) => {
            platformMocks.order.push(command)
        })

        await runPostHydrationServices(store, flushPersistedState)
        // CodeAnt on #878: a quit during the slower startup steps found no listener.
        expect(platformMocks.order.indexOf('listen tauri://before-quit')).toBeLessThan(
            platformMocks.order.indexOf('strains'),
        )

        // The listener must wait for the save, not only start it (CodeRabbit on #878).
        platformMocks.order.length = 0
        saveGate.hold()
        const quitting = listeners.get('tauri://before-quit')?.()
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(platformMocks.order).toEqual(['save'])
        saveGate.release()
        await quitting
        expect(platformMocks.order).toEqual(['save', 'confirm_quit'])
    })

    it('saves once more right before an install restarts the app, then lets update.rs go on', async () => {
        // CodeRabbit and CodeAnt on #878: an edit made while the install ran was in no
        // earlier save. update.rs now waits for this confirmation before the restart.
        // The real store: the desktop save compares every slice a snapshot writes.
        const store = createAppStoreSync()
        const flushPersistedState = vi.fn(async () => {
            platformMocks.order.push('save')
            await saveGate.wait()
            return true
        })
        platformMocks.isTauri = true
        const listeners = captureListeners()
        platformMocks.invoke.mockImplementation(async (command: string) => {
            platformMocks.order.push(command)
        })

        await runPostHydrationServices(store, flushPersistedState)
        const finalSave = listeners.get('cannaguide://save-before-restart')
        expect(finalSave).toBeDefined()
        platformMocks.order.length = 0
        saveGate.hold()
        const saving = finalSave?.()
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(platformMocks.order).toEqual(['save'])
        saveGate.release()
        await saving
        expect(platformMocks.order).toEqual(['save', 'confirm_final_save'])
    })
})
