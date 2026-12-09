import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { migrateLegacySecrets, replaceBackupWithSavedSnapshot } from './secrets'
import { mountHydratedApp } from './mountHydratedApp'
import {
    renderError,
    renderNewerSnapshotNotice,
    renderOtherTabNotice,
    renderStaleTabNotice,
    renderUnreadableStorageNotice,
    renderUnverifiedTabNotice,
} from './render'
import { NewerSnapshotError } from '@/services/migration/newerSnapshot'
import { UnreadableStorageError } from '@/services/unreadableStorage'
import { hydrateApplicationStores } from './store'
import { initializeCrdtLayer } from './crdt'
import { takeSetAsideNotice } from '@/services/snapshotQuarantine'
import {
    isRevisionChecked,
    setStaleSnapshotHandler,
    setUncheckedWritePermit,
    StaleSnapshotError,
    UnverifiedSnapshotError,
} from '@/stores/snapshotRevision'
import { setupPersistedStateSync } from './persistence'
import { applyLocalOnlyPrivacy } from './localOnlyPrivacy'
import { runPostHydrationServices } from './postHydration'
import { registerRecoveryListeners } from './recovery'
import {
    claimWriterRole,
    holdsWriterRole,
    releaseWriterRole,
    waitForWriterRole,
    watchForCacheRestore,
    type WriterRole,
} from './writerOwnership'
import { stopPersistenceForOwnershipLoss } from './persistenceCoordinator'

const flush = vi.fn().mockResolvedValue(true)
const order: string[] = []
const addNotification = vi.hoisted(() => vi.fn())
const markerState = vi.hoisted(() => ({
    markers: [] as {
        tabId: string
        token: string
        warningState: 'unpresented' | 'presented'
        ownerClosed: boolean
    }[],
}))
const pendingSaveFailureMarkers = vi.hoisted(() => vi.fn(() => markerState.markers))
const markSaveFailurePresented = vi.hoisted(() =>
    vi.fn((observed: (typeof markerState.markers)[number]) => {
        const index = markerState.markers.findIndex(
            (marker) => marker.tabId === observed.tabId && marker.token === observed.token,
        )
        if (index < 0) return
        if (markerState.markers[index]) markerState.markers[index]!.warningState = 'presented'
    }),
)
const activateFailureTab = vi.hoisted(() => vi.fn())
const locale = vi.hoisted(() => ({ value: 'browser' }))

vi.mock('@/i18n', () => ({
    i18nPromise: Promise.resolve(),
    getT: () => (key: string) => `${locale.value}:${key}`,
}))
vi.mock('@/stores/useUIStore', () => ({
    getUISnapshot: () => ({ addNotification }),
}))
vi.mock('./recovery', () => ({ registerRecoveryListeners: vi.fn() }))
vi.mock('./render', () => ({
    renderError: vi.fn(),
    renderNewerSnapshotNotice: vi.fn(),
    renderOtherTabNotice: vi.fn(),
    renderStaleTabNotice: vi.fn(),
    renderUnreadableStorageNotice: vi.fn(),
    renderUnverifiedTabNotice: vi.fn(),
}))
vi.mock('./writerOwnership', () => ({
    claimWriterRole: vi.fn((): Promise<WriterRole> => Promise.resolve('writer')),
    holdsWriterRole: vi.fn(() => true),
    waitForWriterRole: vi.fn(),
    releaseWriterRole: vi.fn(() => {
        order.push('release')
    }),
    watchForCacheRestore: vi.fn(() => vi.fn()),
}))
const reportDesktopStartup = vi.hoisted(() => vi.fn(async (_outcome: unknown) => undefined))
vi.mock('@/services/desktopStartupReport', () => ({ reportDesktopStartup }))
vi.mock('./persistenceCoordinator', () => ({
    stopPersistenceForOwnershipLoss: vi.fn(() => {
        order.push('stop')
        return Promise.resolve()
    }),
}))
vi.mock('./store', () => ({ hydrateApplicationStores: vi.fn(async () => ({ hydratedStore: {} })) }))
vi.mock('./crdt', () => ({ initializeCrdtLayer: vi.fn() }))
vi.mock('./postHydration', () => ({
    runPostHydrationServices: vi.fn(
        async (_store: unknown, _flush: unknown, onLocaleReady?: () => void | Promise<void>) => {
            order.push('services')
            locale.value = 'saved'
            await onLocaleReady?.()
        },
    ),
}))
vi.mock('@/stores/snapshotRevision', () => {
    class StaleSnapshotError extends Error {}
    class UnverifiedSnapshotError extends StaleSnapshotError {}
    return {
        isRevisionChecked: vi.fn(() => true),
        setStaleSnapshotHandler: vi.fn(),
        setUncheckedWritePermit: vi.fn(),
        StaleSnapshotError,
        UnverifiedSnapshotError,
    }
})
vi.mock('@/services/snapshotQuarantine', () => ({ takeSetAsideNotice: vi.fn(() => false) }))
vi.mock('./localOnlyPrivacy', () => ({
    applyLocalOnlyPrivacy: vi.fn(() => Promise.resolve()),
}))
vi.mock('./secrets', () => ({
    migrateLegacySecrets: vi.fn(),
    replaceBackupWithSavedSnapshot: vi.fn(async () => {
        order.push('backup')
    }),
}))
vi.mock('@/services/persistenceFailureMarker', () => ({
    getPendingSnapshotSaveFailureMarkers: pendingSaveFailureMarkers,
    getPersistenceFailureMarkerTabId: () => 'active-tab',
    activatePersistenceFailureTab: activateFailureTab,
    markSnapshotSaveFailurePresented: markSaveFailurePresented,
}))
vi.mock('./persistence', () => ({
    setupPersistedStateSync: vi.fn(() => {
        order.push('sync')
        return () => {
            order.push('flush')
            return flush()
        }
    }),
}))

describe('mountHydratedApp legacy key migration (#654, #711 review)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        order.length = 0
        markerState.markers = []
        locale.value = 'browser'
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
    })

    it('rewrites the stored snapshot and its backup at once after moving a key', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(true)
        await mountHydratedApp()
        expect(order).toEqual(['sync', 'flush', 'backup', 'services'])
    })

    it('keeps the backup when the rewrite could not be saved', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(true)
        flush.mockResolvedValueOnce(false)
        await mountHydratedApp()
        expect(order).toEqual(['sync', 'flush', 'services'])
    })

    it('a failing backup refresh does not stop the start', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(true)
        vi.mocked(replaceBackupWithSavedSnapshot).mockRejectedValueOnce(new Error('quota'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
        await mountHydratedApp()
        expect(order).toEqual(['sync', 'flush', 'services'])
    })

    it('does not force a save when nothing was moved', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
        await mountHydratedApp()
        expect(order).toEqual(['sync', 'services'])
    })

    it('warns when the previous session had an observed snapshot save failure', async () => {
        const marker = {
            tabId: 'tab-a',
            token: 'opaque-token',
            warningState: 'unpresented' as const,
            ownerClosed: false,
        }
        markerState.markers = [marker]
        vi.mocked(migrateLegacySecrets).mockResolvedValue(true)

        await mountHydratedApp()
        await vi.waitFor(() =>
            expect(addNotification).toHaveBeenCalledWith({
                message: 'saved:common.previousSaveFailed',
                type: 'error',
            }),
        )
        expect(vi.mocked(setupPersistedStateSync).mock.calls[0]?.[3]).toEqual([marker])
        expect(markSaveFailurePresented).toHaveBeenCalledWith(marker)
    })

    it('does not warn when no previous save failure is pending', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)

        await mountHydratedApp()

        expect(addNotification).not.toHaveBeenCalled()
    })

    it('retires a closed-session marker only after its warning has been presented', async () => {
        markerState.markers = [
            {
                tabId: 'closed-tab',
                token: 'closed-token',
                warningState: 'unpresented',
                ownerClosed: true,
            },
        ]
        const marker = markerState.markers[0]!

        await mountHydratedApp()
        await vi.waitFor(() =>
            expect(addNotification).toHaveBeenCalledWith({
                message: 'saved:common.previousSaveFailed',
                type: 'error',
            }),
        )

        expect(markSaveFailurePresented).toHaveBeenCalledWith(marker)
        expect(markerState.markers).toEqual([{ ...marker, warningState: 'presented' }])

        addNotification.mockClear()
        await mountHydratedApp()
        expect(addNotification).not.toHaveBeenCalled()
    })

    it('a failing migration does not stop the start and forces no save', async () => {
        vi.mocked(migrateLegacySecrets).mockRejectedValue(new Error('crypto unavailable'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
        await mountHydratedApp()
        expect(order).toEqual(['sync', 'services'])
    })
})

describe('mountHydratedApp in a tab that is not the writer (GH #669)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        order.length = 0
    })

    it('shows the notice and starts no store, recovery handler or save', async () => {
        vi.mocked(claimWriterRole).mockResolvedValueOnce('reader')

        await mountHydratedApp()

        expect(renderOtherTabNotice).toHaveBeenCalledOnce()
        expect(hydrateApplicationStores).not.toHaveBeenCalled()
        expect(registerRecoveryListeners).not.toHaveBeenCalled()
        expect(order).toEqual([])
    })

    it('reloads the reader once the writer has closed', async () => {
        vi.mocked(claimWriterRole).mockResolvedValueOnce('reader')
        const reload = vi.fn()
        vi.stubGlobal('location', { reload })

        await mountHydratedApp()
        const reloadReader = vi.mocked(renderOtherTabNotice).mock.calls[0]?.[0]
        const onAvailable = vi.mocked(waitForWriterRole).mock.calls[0]?.[0]
        reloadReader?.()
        onAvailable?.()

        expect(reload).toHaveBeenCalledTimes(2)
        vi.unstubAllGlobals()
    })

    it.each(['writer', 'unsupported'] as const)('starts normally as %s', async (role) => {
        vi.mocked(claimWriterRole).mockResolvedValueOnce(role)
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)

        await mountHydratedApp()

        expect(renderOtherTabNotice).not.toHaveBeenCalled()
        expect(order).toEqual(['sync', 'services'])
    })

    it('says once, in the saved language, that saved data was set aside at this start (#666)', async () => {
        vi.mocked(takeSetAsideNotice).mockReturnValueOnce(true)

        await mountHydratedApp()

        await vi.waitFor(() =>
            expect(addNotification).toHaveBeenCalledWith({
                message: 'saved:common.dataSetAside',
                type: 'error',
            }),
        )
    })

    it('gives the writer role up when the start fails, so other tabs are not blocked', async () => {
        vi.mocked(hydrateApplicationStores).mockRejectedValueOnce(new Error('hydration failed'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)

        await mountHydratedApp()

        expect(releaseWriterRole).toHaveBeenCalledOnce()
        expect(renderError).toHaveBeenCalledOnce()
    })

    it('shows the newer-version notice and saves nothing over a newer build snapshot (#666)', async () => {
        vi.mocked(hydrateApplicationStores).mockRejectedValueOnce(new NewerSnapshotError(99, []))

        await mountHydratedApp()

        expect(renderNewerSnapshotNotice).toHaveBeenCalledOnce()
        expect(renderError).not.toHaveBeenCalled()
        expect(order).toEqual(['stop', 'release'])
        expect(setupPersistedStateSync).not.toHaveBeenCalled()
    })

    it('shows the unreadable-storage notice, saves nothing and reports its own outcome (GH #987)', async () => {
        const storeError = Object.assign(new Error('Unable to establish IDB database file'), {
            name: 'UnknownError',
        })
        vi.mocked(hydrateApplicationStores).mockRejectedValueOnce(
            new UnreadableStorageError(storeError),
        )

        await mountHydratedApp()

        expect(renderUnreadableStorageNotice).toHaveBeenCalledOnce()
        expect(renderError).not.toHaveBeenCalled()
        expect(renderNewerSnapshotNotice).not.toHaveBeenCalled()
        expect(order).toEqual(['stop', 'release'])
        expect(setupPersistedStateSync).not.toHaveBeenCalled()
        expect(initializeCrdtLayer).not.toHaveBeenCalled()
        // The report names the store's error class and is never "started".
        expect(reportDesktopStartup).toHaveBeenCalledWith('storage-unreadable', storeError)
        expect(reportDesktopStartup).not.toHaveBeenCalledWith('started')
    })

    it('stops saving before it hands the role on, so a stale tab cannot overwrite the next', async () => {
        vi.mocked(hydrateApplicationStores).mockRejectedValueOnce(new Error('hydration failed'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)

        await mountHydratedApp()

        expect(order).toEqual(['stop', 'release'])
    })

    it('stops watching for a cache restore once the start has failed', async () => {
        const stopWatching = vi.fn()
        vi.mocked(watchForCacheRestore).mockReturnValueOnce(stopWatching)
        vi.mocked(hydrateApplicationStores).mockRejectedValueOnce(new Error('hydration failed'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)

        await mountHydratedApp()

        expect(stopWatching).toHaveBeenCalledOnce()
    })

    it('starts over when a writer tab is restored from the back/forward cache', async () => {
        const reload = vi.fn()
        vi.stubGlobal('location', { reload })
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)

        await mountHydratedApp()
        const onRestore = vi.mocked(watchForCacheRestore).mock.calls[0]?.[0]
        order.length = 0
        onRestore?.()

        expect(stopPersistenceForOwnershipLoss).toHaveBeenCalledOnce()
        // No longer the writer before the reload, so no unchecked write is permitted.
        expect(order).toEqual(['stop', 'release'])
        expect(reload).toHaveBeenCalledOnce()
        vi.unstubAllGlobals()
    })

    it.each(['reader', 'unsupported'] as const)(
        'does not watch for a cache restore as %s',
        async (role) => {
            vi.mocked(claimWriterRole).mockResolvedValueOnce(role)

            await mountHydratedApp()

            expect(watchForCacheRestore).not.toHaveBeenCalled()
        },
    )

    it('stops saving, gives the role up and asks for a reload when a save is refused as stale', async () => {
        const reload = vi.fn()
        vi.stubGlobal('location', { reload })
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
        await mountHydratedApp()
        const onStale = vi.mocked(setupPersistedStateSync).mock.calls[0]?.[1]
        order.length = 0

        onStale?.(new StaleSnapshotError())
        onStale?.(new StaleSnapshotError())

        expect(order).toEqual(['stop', 'release'])
        expect(renderStaleTabNotice).toHaveBeenCalledOnce()
        vi.mocked(renderStaleTabNotice).mock.calls[0]?.[0]()
        expect(reload).toHaveBeenCalledOnce()
        vi.unstubAllGlobals()
    })

    it('starts no services on a page whose save was refused as stale', async () => {
        vi.stubGlobal('location', { reload: vi.fn() })
        vi.mocked(migrateLegacySecrets).mockResolvedValue(true)
        vi.mocked(setupPersistedStateSync).mockImplementationOnce((_store, onStale) => () => {
            onStale?.(new StaleSnapshotError())
            return Promise.resolve(false)
        })

        await mountHydratedApp()

        expect(renderStaleTabNotice).toHaveBeenCalledOnce()
        expect(runPostHydrationServices).not.toHaveBeenCalled()
        // The saved Local-Only setting still applies on the stale page.
        expect(applyLocalOnlyPrivacy).toHaveBeenCalledOnce()
        vi.unstubAllGlobals()
    })

    it('starts the services again on the next start after a stale one', async () => {
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)

        await mountHydratedApp()

        expect(runPostHydrationServices).toHaveBeenCalledOnce()
        expect(applyLocalOnlyPrivacy).not.toHaveBeenCalled()
    })

    it('registers the stale handler for writes that have no caller to handle them', async () => {
        vi.stubGlobal('location', { reload: vi.fn() })
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
        await mountHydratedApp()
        const handler = vi.mocked(setStaleSnapshotHandler).mock.calls[0]?.[0]
        order.length = 0

        handler?.()

        expect(order).toEqual(['stop', 'release'])
        expect(renderStaleTabNotice).toHaveBeenCalledOnce()
        vi.unstubAllGlobals()
    })
})

describe('mountHydratedApp without a revision check (GH #669)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        order.length = 0
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
        vi.stubGlobal('location', { reload: vi.fn() })
    })

    afterEach(() => vi.unstubAllGlobals())

    it('registers the writer lock as the only permit for writes without the check', async () => {
        await mountHydratedApp()

        expect(setUncheckedWritePermit).toHaveBeenCalledWith(holdsWriterRole)
    })

    it('stops before the first edit when it holds no writer lock either', async () => {
        vi.mocked(isRevisionChecked).mockReturnValueOnce(false)
        vi.mocked(holdsWriterRole).mockReturnValueOnce(false)

        await mountHydratedApp()

        expect(renderUnverifiedTabNotice).toHaveBeenCalledOnce()
        expect(renderStaleTabNotice).not.toHaveBeenCalled()
        expect(setupPersistedStateSync).not.toHaveBeenCalled()
        expect(runPostHydrationServices).not.toHaveBeenCalled()
        expect(order).toEqual(['stop', 'release'])
    })

    it('starts normally while it holds the writer lock', async () => {
        vi.mocked(isRevisionChecked).mockReturnValueOnce(false)
        vi.mocked(holdsWriterRole).mockReturnValueOnce(true)

        await mountHydratedApp()

        expect(renderUnverifiedTabNotice).not.toHaveBeenCalled()
        expect(order).toEqual(['sync', 'services'])
    })

    it('shows the unverified notice, not the stale one, for a save refused for lack of a check', async () => {
        await mountHydratedApp()
        const onRefused = vi.mocked(setupPersistedStateSync).mock.calls[0]?.[1]
        order.length = 0

        onRefused?.(new UnverifiedSnapshotError())

        expect(order).toEqual(['stop', 'release'])
        expect(renderUnverifiedTabNotice).toHaveBeenCalledOnce()
        expect(renderStaleTabNotice).not.toHaveBeenCalled()
    })
})

describe('the desktop startup report from the mount (CodeRabbit on #881)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        order.length = 0
        vi.mocked(migrateLegacySecrets).mockResolvedValue(false)
        vi.stubGlobal('location', { reload: vi.fn() })
    })

    afterEach(() => vi.unstubAllGlobals())

    const reportedOutcome = (): unknown => {
        const outcome = reportDesktopStartup.mock.calls.at(-1)?.[0]
        return typeof outcome === 'function' ? (outcome as () => unknown)() : outcome
    }

    it('reports started when no save was refused', async () => {
        await mountHydratedApp()
        expect(reportedOutcome()).toBe('started')
    })

    it('reports unverified, not stale, for a save that could not check its revision', async () => {
        await mountHydratedApp()
        const onStale = vi.mocked(setupPersistedStateSync).mock.calls[0]?.[1]
        onStale?.(new UnverifiedSnapshotError())
        expect(renderUnverifiedTabNotice).toHaveBeenCalledOnce()
        expect(reportedOutcome()).toBe('unverified')
    })

    it('reports stale for a save refused because another tab saved newer data', async () => {
        await mountHydratedApp()
        const onStale = vi.mocked(setupPersistedStateSync).mock.calls[0]?.[1]
        onStale?.(new StaleSnapshotError())
        expect(reportedOutcome()).toBe('stale')
    })
})
