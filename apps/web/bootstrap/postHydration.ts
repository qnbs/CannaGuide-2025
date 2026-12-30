import type { AppStore, RootState } from '@/stores/store'
import { selectActivePlants } from '@/stores/selectors'
import type { Plant } from '@/types'
import type { SupportedLocale } from '@/i18n'
import { changeAppLanguage, isSupportedLocale } from '@/i18n'
import { getUISnapshot } from '@/stores/useUIStore'
import { strainService } from '@/services/strainService'
import { initializeSimulation } from '@/stores/slices/simulationSlice'
import { ttsService } from '@/services/ttsService'
import { growReminderService } from '@/services/growReminderService'
import { setSetting } from '@/stores/slices/settingsSlice'
import { clearArchives } from '@/stores/slices/archivesSlice'
import { platform } from '@/services/platformService'
import { getNotificationPermissionState } from '@/services/nativeBridgeService'
import {
    getNotificationConsentState,
    NOTIFICATION_CONSENT_STORAGE_KEY,
    seedNotificationConsentState,
} from '@/services/notificationConsentFence'
import type { FlushPersistedState } from './persistence'

/**
 * Desktop (Tauri) only: the quit handshake, the save used by quit and update install,
 * the Local-Only stop for a running update download, and the startup update check.
 */
const setUpDesktopLifecycle = async (
    hydratedStore: AppStore,
    flushPersistedState?: FlushPersistedState,
): Promise<void> => {
    const { platform } = await import('@/services/platformService')
    if (!platform.isTauri) return
    const [lifecycle, { isLocalOnlyMode, onLocalOnlyModeChange }] = await Promise.all([
        import('@/services/desktopLifecycleService'),
        import('@/services/localOnlyModeService'),
    ])
    // Quit and install save again while changes keep arriving, with different rules for
    // a store that never settles: a quit accepts the last save (its fallback ends the
    // app anyway), an install refuses rather than restart over an unsaved edit.
    // Only the state a save writes counts: a runtime-only slice changing must not
    // read as "unsettled" (CodeAnt on #878).
    const { persistedSnapshotInputs, sameSnapshotInputs } =
        await import('@/services/persistedSnapshotFormat')
    const getState = (): readonly unknown[] =>
        persistedSnapshotInputs(hydratedStore.getState() as RootState)
    const isSame = sameSnapshotInputs
    const quitFlush = flushPersistedState
        ? lifecycle.flushUntilStable(flushPersistedState, getState, { isSame })
        : undefined
    // The final save before an update restart: the new version is already in place,
    // so it cannot refuse; it saves for more rounds than a quit (update.rs waits up to
    // 10 s for it) to leave as little as possible unsaved (CodeAnt on #878).
    const finalFlush = flushPersistedState
        ? lifecycle.flushUntilStable(flushPersistedState, getState, { isSame, maxRounds: 8 })
        : undefined
    lifecycle.registerPersistFlush(
        flushPersistedState
            ? lifecycle.flushUntilStable(flushPersistedState, getState, {
                  maxRounds: 5,
                  whenUnsettled: 'refuse',
                  isSame,
              })
            : undefined,
    )
    try {
        const { listen } = await import('@tauri-apps/api/event')
        // The app holds every user quit until this confirms that the save has
        // finished (src-tauri/src/lib.rs request_quit), not a fixed delay.
        await listen('tauri://before-quit', () =>
            lifecycle.flushThenConfirmQuit(quitFlush).catch((err: unknown) => {
                console.debug('[Tauri] quit confirmation failed:', err)
            }),
        )
        // Right before an install ends the process, update.rs asks for one more save,
        // so an edit made while the install ran is not lost to the restart.
        await listen(lifecycle.SAVE_BEFORE_RESTART_EVENT, () =>
            lifecycle.flushThenConfirmFinalSave(finalFlush).catch((err: unknown) => {
                console.debug('[Tauri] final save confirmation failed:', err)
            }),
        )
    } catch (err) {
        console.debug('[Tauri] before-quit listener setup failed:', err)
    }
    // update.rs mirrors Local-Only: it refuses checks and downloads while the mode is
    // on, and turning it on stops a running download, not only the next one.
    const syncNative = (enabled: boolean): void => {
        lifecycle.syncNativeLocalOnly(enabled).catch((err: unknown) => {
            console.debug('[Tauri] Local-Only sync to the updater failed:', err)
        })
    }
    syncNative(isLocalOnlyMode())
    onLocalOnlyModeChange(syncNative)
    const { getT } = await import('@/i18n')
    lifecycle.scheduleStartupUpdateCheck({
        updater: lifecycle.desktopUpdater,
        isDesktop: () => platform.isTauri,
        isLocalOnly: isLocalOnlyMode,
        isOnline: () => navigator.onLine,
        onAvailable: (info) => {
            getUISnapshot().addNotification({
                message: getT()('settingsView.about.update.notification', {
                    version: info.version,
                }),
                type: 'info',
            })
        },
    })
}

/** How long the start waits for the saved MQTT login before the IoT client goes on. */
export const IOT_START_WAIT_MS = 5000

const replayReminderConsentWhenWorkerReady = async (): Promise<boolean> => {
    const consent = getNotificationConsentState()
    if (!consent) return false
    if (!consent.userOptedIn) {
        await growReminderService.setReminderWorkerConsent(false, consent.decisionId)
        return false
    }

    const permissionGranted = (await getNotificationPermissionState()) === 'granted'
    const currentConsent = getNotificationConsentState()
    if (!currentConsent) return false
    if (!currentConsent.userOptedIn) {
        await growReminderService.setReminderWorkerConsent(false, currentConsent.decisionId)
        return false
    }

    if (!permissionGranted) {
        await growReminderService.setReminderWorkerConsent(false, currentConsent.decisionId)
        return false
    }

    return growReminderService.setReminderWorkerConsent(true, currentConsent.decisionId)
}

const syncGrowReminderWorkerState = (hydratedStore: AppStore): void => {
    let previousPlants: RootState['simulation']['plants']['entities'] | undefined
    let previousNotifications: RootState['settings']['settings']['notifications'] | undefined
    let previousPermission: boolean | undefined
    let sharedConsentInitialized = false

    const sync = (): void => {
        const state = hydratedStore.getState() as RootState
        const notificationPermissionGranted =
            typeof Notification !== 'undefined' && Notification.permission === 'granted'
        const notifications = state.settings.settings.notifications
        const plants = state.simulation.plants.entities
        if (!sharedConsentInitialized) {
            seedNotificationConsentState(
                notifications.enabled === true && notifications.userOptedIn === true,
            )
            sharedConsentInitialized = true
        }
        if (
            plants === previousPlants &&
            notifications === previousNotifications &&
            notificationPermissionGranted === previousPermission
        ) {
            return
        }
        previousPlants = plants
        previousNotifications = notifications
        previousPermission = notificationPermissionGranted

        const userOptedIn =
            notificationPermissionGranted &&
            notifications.enabled === true &&
            notifications.userOptedIn === true
        const reminders = userOptedIn
            ? growReminderService.filterEnabledReminders(
                  growReminderService.buildReminders(selectActivePlants(state)),
                  state.settings.settings,
              )
            : []

        void growReminderService
            .syncRemindersToWorker(reminders, notifications.quietHours)
            .catch((error: unknown) => {
                console.debug('[SW] Could not sync reminder data:', error)
            })
    }

    sync()
    hydratedStore.subscribe(sync)

    if (!platform.isTauri && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        void navigator.serviceWorker.ready
            .then(async () => {
                if (!(await replayReminderConsentWhenWorkerReady())) return
                previousPlants = undefined
                previousNotifications = undefined
                previousPermission = undefined
                sync()
            })
            .catch((error: unknown) => {
                console.debug('[SW] Could not replay reminder consent:', error)
            })
    }

    window.addEventListener('storage', (event) => {
        if (event.key !== NOTIFICATION_CONSENT_STORAGE_KEY) return
        const consent = getNotificationConsentState()
        if (!consent) return

        if (!consent.userOptedIn) {
            hydratedStore.dispatch(setSetting({ path: 'notifications.enabled', value: false }))
            hydratedStore.dispatch(setSetting({ path: 'notifications.userOptedIn', value: false }))
            return
        }

        void getNotificationPermissionState().then((permission) => {
            if (getNotificationConsentState()?.decisionId !== consent.decisionId) return
            const enabled = permission === 'granted'
            if (!enabled) {
                void growReminderService.setReminderWorkerConsent(false, consent.decisionId)
            }
            hydratedStore.dispatch(setSetting({ path: 'notifications.enabled', value: enabled }))
            hydratedStore.dispatch(
                setSetting({ path: 'notifications.userOptedIn', value: enabled }),
            )
        })
    })
}

/** The local AI keeps its answers for up to 30 days in a database of its own (#678). */
const clearLocalAiAnswers = async (): Promise<void> => {
    try {
        const { clearPersistentCache } = await import('@/services/local-ai/cache/cacheService')
        await clearPersistentCache()
    } catch (error) {
        console.debug('[PostHydration] The local AI answers could not be cleared:', error)
    }
}

/**
 * "Clear AI History on Exit" (#678): every start follows an exit, and only the loaded
 * store holds the saved answers, so the setting is honoured here.
 */
const clearAiHistoryIfAsked = async (hydratedStore: AppStore): Promise<void> => {
    const { privacy } = hydratedStore.getState().settings.settings
    if (!privacy?.clearAiHistoryOnExit) return
    hydratedStore.dispatch(clearArchives())
    await clearLocalAiAnswers()
}

export const runPostHydrationServices = async (
    hydratedStore: AppStore,
    flushPersistedState?: FlushPersistedState,
    onLocaleReady?: () => void | Promise<void>,
): Promise<void> => {
    // FIRST, before any service that can reach the network.
    //
    // localOnlyModeService keeps its state in a module variable initialised to
    // false, and its only writer is the `setSetting` listener in
    // listenerMiddleware. Hydration replays persisted state into the store but
    // dispatches no `privacy.localOnlyMode` action, so nothing ever told the
    // service. After every reload the flag read false while the user's setting
    // said true -- and isLocalOnlyMode() is exactly what cansativaService,
    // communityShareService and dailyStrainsService consult before going out. A
    // privacy setting the user had switched on was therefore inert for the whole
    // session, until they happened to toggle it again. No attacker required; the
    // setting simply was not restored.
    const { setLocalOnlyMode } = await import('@/services/localOnlyModeService')
    const localOnly =
        (hydratedStore.getState() as RootState).settings.settings.privacy?.localOnlyMode === true
    setLocalOnlyMode(localOnly)

    await clearAiHistoryIfAsked(hydratedStore)

    // Before any slower startup work: every desktop quit waits for this listener's
    // confirmation, so it has to exist as soon as there is state to save.
    await setUpDesktopLifecycle(hydratedStore, flushPersistedState)
    syncGrowReminderWorkerState(hydratedStore)

    await strainService.init()
    hydratedStore.dispatch(initializeSimulation())
    ttsService.init()

    const { setAiMode } = await import('@/services/aiService')
    setAiMode(hydratedStore.getState().settings.settings.aiMode ?? 'hybrid')

    const persistedLlmModel =
        (hydratedStore.getState() as RootState).settings.settings.localAi?.selectedLlmModelId ??
        'auto'
    if (persistedLlmModel !== 'auto') {
        const { setPreferredModelOverride } = await import('@/services/local-ai')
        setPreferredModelOverride(persistedLlmModel)
    }

    const persistedLang = (hydratedStore.getState() as RootState).settings.settings.general
        ?.language as SupportedLocale | undefined
    if (persistedLang && isSupportedLocale(persistedLang)) {
        try {
            await changeAppLanguage(persistedLang)
        } catch (err) {
            console.debug('[i18n] Could not apply the saved language', persistedLang, err)
        }
    }

    await onLocaleReady?.()

    // Shell is interactive once core store + i18n are ready; background services may still init.
    getUISnapshot().setAppReady(true)
    document.body.setAttribute('data-app-ready', 'true')

    const [
        { mqttClientService },
        { useIotStore },
        { proactiveCoachService },
        { localAiPreloadService, startBackgroundPrecomputation },
    ] = await Promise.all([
        import('@/services/mqttClientService'),
        import('@/stores/useIotStore'),
        import('@/services/proactiveCoachService'),
        import('@/services/local-ai'),
    ])

    // The saved password first: the client connects at once when IoT is enabled, and a
    // CONNECT with the still-empty password is refused for bad credentials, which since mqtt
    // 5.16 is not retried. The wait is bounded, so a stalled decryption cannot hold the client
    // or the workers back; a password that arrives later reconnects the client once.
    const savedLoginRead = useIotStore
        .getState()
        .loadPersistedPassword()
        .catch((err: unknown) => {
            console.debug('[IoT] Could not load the saved MQTT password:', err)
        })
    let startWait: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
        savedLoginRead,
        new Promise((resolve) => {
            startWait = setTimeout(resolve, IOT_START_WAIT_MS)
        }),
    ])
    clearTimeout(startWait)
    void mqttClientService.init(hydratedStore)

    const { initializeWorkerInfrastructure } = await import('./workers')
    await initializeWorkerInfrastructure(hydratedStore)

    proactiveCoachService.init(hydratedStore)

    // Opt-in only. This used to run unconditionally on every boot and fetch the
    // `standard` tier -- nine ONNX models, hundreds of MB from the HuggingFace
    // CDN -- with no setting, no consent and no metered-network check. Users who
    // want offline AI enable it in Settings, or preload once from the Local AI card.
    if ((hydratedStore.getState() as RootState).settings.settings.localAi?.autoPreloadOnStartup) {
        localAiPreloadService.scheduleIdlePreload()
    }

    const plantEntities = (hydratedStore.getState() as RootState).simulation.plants.entities
    const allPlants = Object.values(plantEntities).filter((p): p is Plant => p !== undefined)
    startBackgroundPrecomputation(allPlants)

    if (navigator.storage?.persist) {
        navigator.storage
            .persist()
            .then((granted) => {
                console.debug('[Storage] Persistent storage:', granted ? 'granted' : 'denied')
            })
            .catch(() => {
                // Non-fatal
            })
    }

    const { registerOfflineActionReplayListener } =
        await import('@/services/offlineActionReplayService')
    registerOfflineActionReplayListener(hydratedStore, flushPersistedState)
}
