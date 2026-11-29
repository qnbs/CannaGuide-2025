import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppStore } from '@/stores/store'
import {
    REDUX_STATE_BACKUP_KEY,
    REDUX_STATE_KEY,
    REDUX_STATE_QUARANTINE_KEY,
    REDUX_STATE_ROLLBACK_KEY,
} from '@/constants'
import { clearArchives, type ArchivesState } from '@/stores/slices/archivesSlice'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import {
    AI_HISTORY_CLEAR_PENDING_KEY,
    getAiHistoryClearPhase,
    isAiHistoryClearOptOutForCurrentRequest,
    markAiHistoryClearOptOutAfterRequest,
    markAiHistoryClearPending,
} from '@/services/aiHistoryRetention'
import { PlantStage } from '@/types'
import { setUncheckedWritePermit } from '@/stores/snapshotRevision'
import { setupPersistedStateSync } from './persistence'
import { runWithExclusiveRecoveryLock } from './persistenceCoordinator'
const { persistedItems, storageSetItem, persistenceControl } = vi.hoisted(() => {
    const items = new Map<string, string>()
    return {
        persistedItems: items,
        persistenceControl: { stopped: false, suspended: false },
        storageSetItem: vi.fn(async (key: string, value: string) => {
            items.set(key, value)
        }),
    }
})

// A synthetic canary, never a real key (#654).
const RECOVERY_KEYS = [REDUX_STATE_BACKUP_KEY, REDUX_STATE_QUARANTINE_KEY, REDUX_STATE_ROLLBACK_KEY]

vi.mock('./persistenceCoordinator', () => ({
    isPersistenceUnavailable: () => persistenceControl.stopped || persistenceControl.suspended,
    schedulePersistenceWrite: vi.fn(
        async (write: (isBlocked: () => boolean) => Promise<unknown>) => {
            if (persistenceControl.stopped || persistenceControl.suspended) return false
            return (await write(() => false)) !== false
        },
    ),
    runWithExclusiveRecoveryLock: vi.fn(async (operation: () => Promise<unknown>) => operation()),
}))
vi.mock('@/services/dbService', () => ({
    dbService: {
        optimizeSimulationForPersistence: vi.fn(async (simulation: unknown) => simulation),
    },
}))
vi.mock('@/services/workerBus', () => ({ workerBus: { dispose: vi.fn() } }))
vi.mock('@/stores/useUIStore', () => ({ getUISnapshot: () => ({}) }))
vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: vi.fn(async (key: string) => persistedItems.get(key) ?? null),
        setItem: storageSetItem,
        removeItem: vi.fn(async (key: string) => {
            persistedItems.delete(key)
        }),
        setItemIfRevision: vi.fn(
            async (
                key: string,
                value: string,
                revisionKey: string,
                _expected: string | null,
                next: string,
            ) => {
                await storageSetItem(key, value)
                persistedItems.set(revisionKey, next)
                return true
            },
        ),
    },
}))
vi.mock('@/services/settingsSecretStores', () => ({
    pendingLegacySecretPaths: vi.fn(() => []),
}))

const storeWithAiArchives = (
    clearOnExit = true,
): AppStore & {
    replaceArchives: (archives: ArchivesState) => void
} => {
    let state: {
        settings: { version: number; settings: Record<string, unknown> }
        simulation: { plants: Record<string, unknown> }
        nutrientPlanner: Record<string, unknown>
        sandbox: Record<string, unknown>
        archives: ArchivesState
    } = {
        settings: {
            version: 5,
            settings: {
                tts: { cloudTtsEnabled: false, cloudTtsApiKey: null },
                voiceControl: { porcupineAccessKey: null },
                data: { persistenceIntervalMs: 1500 },
                privacy: { clearAiHistoryOnExit: clearOnExit },
            },
        },
        simulation: { plants: {} },
        nutrientPlanner: {},
        sandbox: {},
        archives: {
            archivedMentorResponses: [
                {
                    id: 'mentor-1',
                    createdAt: 1,
                    query: 'test query',
                    title: 'Saved mentor reply',
                    content: 'Saved mentor content',
                },
            ],
            archivedAdvisorResponses: {
                'plant-1': [
                    {
                        id: 'advisor-1',
                        createdAt: 1,
                        plantId: 'plant-1',
                        plantStage: PlantStage.Vegetative,
                        query: 'test query',
                        title: 'Saved advisor reply',
                        content: 'Saved advisor content',
                    },
                ],
            },
        },
    }
    return {
        getState: () => state,
        dispatch: vi.fn((action: ReturnType<typeof clearArchives>) => {
            if (clearArchives.match(action)) {
                state = {
                    ...state,
                    archives: { archivedMentorResponses: [], archivedAdvisorResponses: {} },
                }
            }
            return action
        }),
        replaceArchives: (archives: ArchivesState) => {
            state = { ...state, archives }
        },
        subscribe: vi.fn(),
    } as unknown as AppStore & { replaceArchives: (archives: ArchivesState) => void }
}

const savedSnapshot = (): string => {
    const call = [...vi.mocked(indexedDBStorage.setItem).mock.calls]
        .reverse()
        .find(([key]) => key === REDUX_STATE_KEY)
    expect(call).toBeDefined()
    return String(call?.[1])
}

describe('AI archive cleanup on app exit (#678)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        persistedItems.clear()
        persistenceControl.stopped = false
        persistenceControl.suspended = false
        localStorage.clear()
        sessionStorage.clear()
        setUncheckedWritePermit(() => true)
    })

    it('clears archived Mentor and Advisor replies before the pagehide snapshot is written', async () => {
        const store = storeWithAiArchives()
        const fallback = JSON.stringify({
            version: 5,
            simulation: { selectedPlantId: 'plant-1' },
            archives: {
                archivedMentorResponses: [{ id: 'mentor-old' }],
                archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-old' }] },
            },
        })
        for (const key of RECOVERY_KEYS) {
            persistedItems.set(key, fallback)
        }
        setupPersistedStateSync(store)

        window.dispatchEvent(new Event('pagehide'))
        await vi.waitFor(() => expect(indexedDBStorage.setItem).toHaveBeenCalled())

        expect(store.dispatch).toHaveBeenCalledWith(clearArchives())
        const snapshot = JSON.parse(savedSnapshot()) as {
            archives: {
                archivedMentorResponses: unknown[]
                archivedAdvisorResponses: Record<string, unknown[]>
            }
        }
        expect(snapshot.archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        for (const key of RECOVERY_KEYS) {
            expect(JSON.parse(persistedItems.get(key) ?? '{}').archives).toEqual({
                archivedMentorResponses: [],
                archivedAdvisorResponses: {},
            })
        }
        await vi.waitFor(() =>
            expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull(),
        )
    })

    it('preserves opaque recovery bytes while clearing the completed cleanup marker', async () => {
        const store = storeWithAiArchives()
        persistedItems.set(REDUX_STATE_QUARANTINE_KEY, '{unrecognized recovery bytes')
        setupPersistedStateSync(store)

        window.dispatchEvent(new Event('pagehide'))

        await vi.waitFor(() =>
            expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull(),
        )
        expect(persistedItems.get(REDUX_STATE_QUARANTINE_KEY)).toBe('{unrecognized recovery bytes')
    })

    it('does not authorize an opt-out until its disabled-setting snapshot commits', async () => {
        const marker = markAiHistoryClearPending('revision-before-opt-out')
        if (marker === null) throw new Error('Expected an active clear marker')
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)

        vi.mocked(indexedDBStorage.setItem).mockRejectedValueOnce(new Error('storage unavailable'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
        const flush = setupPersistedStateSync(storeWithAiArchives(false))

        await expect(flush()).resolves.toBe(false)

        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('retires a failed startup marker after a later opt-out snapshot saves new archives', async () => {
        const marker = markAiHistoryClearPending('revision-before-opt-out')
        if (marker === null) throw new Error('Expected an active clear marker')
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        const store = storeWithAiArchives(false)
        vi.mocked(indexedDBStorage.setItem).mockRejectedValueOnce(
            new Error('transient snapshot failure'),
        )
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
        const flush = setupPersistedStateSync(store)

        await expect(flush()).resolves.toBe(false)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)

        await expect(flush()).resolves.toBe(true)

        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses[0]?.id).toBe('mentor-1')
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('does not retire active cleanup from an older save when the current primary has archives', async () => {
        const store = storeWithAiArchives()
        store.replaceArchives({ archivedMentorResponses: [], archivedAdvisorResponses: {} })
        markAiHistoryClearPending('revision-before-clear')
        const getItem = vi.mocked(indexedDBStorage.getItem)
        const savedImplementation = getItem.getMockImplementation()
        let returnedNewerPrimary = false
        getItem.mockImplementation(async (key) => {
            if (key === REDUX_STATE_KEY && !returnedNewerPrimary) {
                returnedNewerPrimary = true
                return JSON.stringify({
                    version: 5,
                    archives: {
                        archivedMentorResponses: [{ id: 'newer-tab-reply' }],
                        archivedAdvisorResponses: {},
                    },
                })
            }
            return (await savedImplementation?.(key)) ?? null
        })
        const flush = setupPersistedStateSync(store)

        await expect(flush()).resolves.toBe(true)

        expect(getAiHistoryClearPhase()).toBe('active')
        getItem.mockImplementation(savedImplementation ?? (async () => null))
    })

    it('does not clear active archives when the durable retry marker cannot be written', async () => {
        const store = storeWithAiArchives()
        const savedSetItem = Storage.prototype.setItem
        const failedMarkerWrite = vi
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(function (this: Storage, key: string, value: string) {
                if (
                    key === AI_HISTORY_CLEAR_PENDING_KEY ||
                    key.startsWith(`${AI_HISTORY_CLEAR_PENDING_KEY}.request.`)
                ) {
                    throw new Error('storage unavailable')
                }
                savedSetItem.call(this, key, value)
            })
        setupPersistedStateSync(store)

        window.dispatchEvent(new Event('pagehide'))
        await vi.waitFor(() => expect(indexedDBStorage.setItem).toHaveBeenCalled())

        expect(store.dispatch).not.toHaveBeenCalledWith(clearArchives())
        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses).toHaveLength(1)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
        failedMarkerWrite.mockRestore()
    })

    it('does not clear archives when pagehide enters the back-forward cache', async () => {
        const store = storeWithAiArchives()
        setupPersistedStateSync(store)
        const event = new Event('pagehide') as PageTransitionEvent
        Object.defineProperty(event, 'persisted', { value: true })

        window.dispatchEvent(event)
        await vi.waitFor(() => expect(indexedDBStorage.setItem).toHaveBeenCalled())

        expect(store.dispatch).not.toHaveBeenCalledWith(clearArchives())
        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses).toHaveLength(1)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('does not start shared AI archive cleanup after the tab loses writer ownership', async () => {
        const replacementStore = storeWithAiArchives(false)
        const replacementSave = setupPersistedStateSync(replacementStore)
        await expect(replacementSave()).resolves.toBe(true)
        const replacementSnapshot = persistedItems.get(REDUX_STATE_KEY)
        expect(replacementSnapshot).toBeDefined()

        persistenceControl.stopped = true
        const staleStore = storeWithAiArchives()
        setupPersistedStateSync(staleStore)

        window.dispatchEvent(new Event('pagehide'))
        await Promise.resolve()

        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
        expect(staleStore.dispatch).not.toHaveBeenCalledWith(clearArchives())
        expect(persistedItems.get(REDUX_STATE_KEY)).toBe(replacementSnapshot)
    })

    it('does not request archive cleanup while a full reset suspends persistence', async () => {
        persistenceControl.suspended = true
        const store = storeWithAiArchives()
        setupPersistedStateSync(store)

        window.dispatchEvent(new Event('pagehide'))
        await Promise.resolve()

        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
        expect(store.dispatch).not.toHaveBeenCalledWith(clearArchives())
        expect(indexedDBStorage.setItem).not.toHaveBeenCalled()
    })

    it.each([
        { description: 'recovery-only cleanup', optOutAfterRequest: false },
        { description: 'an active request with a saved opt-out', optOutAfterRequest: true },
    ])('preserves new archives while finishing $description', async ({ optOutAfterRequest }) => {
        const store = storeWithAiArchives(false)
        if (optOutAfterRequest) {
            const marker = markAiHistoryClearPending('revision-before-opt-out')
            if (marker === null) throw new Error('Expected an active clear marker')
            expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        } else {
            localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')
        }
        persistedItems.set(
            REDUX_STATE_BACKUP_KEY,
            JSON.stringify({
                version: 5,
                archives: {
                    archivedMentorResponses: [{ id: 'old-mentor' }],
                    archivedAdvisorResponses: { old: [{ id: 'old-advisor' }] },
                },
            }),
        )
        const flush = setupPersistedStateSync(store)

        await expect(flush()).resolves.toBe(true)

        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses[0]?.id).toBe('mentor-1')
        expect(JSON.parse(persistedItems.get(REDUX_STATE_BACKUP_KEY) ?? '{}').archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('keeps active cleanup pending when the setting was disabled before its request', async () => {
        const store = storeWithAiArchives(false)
        const marker = markAiHistoryClearPending('revision-after-prior-opt-out')
        if (marker === null) throw new Error('Expected an active clear marker')
        const flush = setupPersistedStateSync(store)

        await expect(flush()).resolves.toBe(true)

        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses[0]?.id).toBe('mentor-1')
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
    })

    it('does not reuse startup cleanup allowance after new archives are added', async () => {
        const store = storeWithAiArchives()
        store.dispatch(clearArchives())
        const marker = markAiHistoryClearPending()
        if (marker === null) throw new Error('Expected an active clear marker')
        const flush = setupPersistedStateSync(store)
        store.replaceArchives({
            archivedMentorResponses: [
                { id: 'mentor-new', createdAt: 2, query: 'new', title: 'New', content: 'New' },
            ],
            archivedAdvisorResponses: {},
        })

        await expect(flush()).resolves.toBe(true)

        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses[0]?.id).toBe(
            'mentor-new',
        )
        expect(getAiHistoryClearPhase()).toBe('active')
    })

    it('keeps the recovery retry marker when recovery locking is unavailable', async () => {
        const store = storeWithAiArchives()
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')
        vi.mocked(runWithExclusiveRecoveryLock).mockResolvedValueOnce(null)
        const flush = setupPersistedStateSync(store)

        await expect(flush()).resolves.toBe(true)

        expect(getAiHistoryClearPhase()).toBe('recovery')
    })

    it('keeps the retry marker when a recognized recovery copy cannot be rewritten', async () => {
        const original = JSON.stringify({
            version: 5,
            archives: {
                archivedMentorResponses: [{ id: 'old-mentor' }],
                archivedAdvisorResponses: {},
            },
        })
        persistedItems.set(REDUX_STATE_BACKUP_KEY, original)
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')
        const setItem = vi.mocked(indexedDBStorage.setItem)
        const savedImplementation = setItem.getMockImplementation()
        setItem.mockImplementation(async (key, value) => {
            if (key === REDUX_STATE_BACKUP_KEY) throw new Error('recovery write failed')
            await savedImplementation?.(key, value)
        })
        const flush = setupPersistedStateSync(storeWithAiArchives(false))

        await expect(flush()).resolves.toBe(true)

        expect(persistedItems.get(REDUX_STATE_BACKUP_KEY)).toBe(original)
        expect(getAiHistoryClearPhase()).toBe('recovery')
        setItem.mockImplementation(savedImplementation ?? (async () => undefined))
    })

    it('keeps the retry marker when recovery-copy read-back does not match', async () => {
        const original = JSON.stringify({
            version: 5,
            archives: {
                archivedMentorResponses: [{ id: 'old-mentor' }],
                archivedAdvisorResponses: {},
            },
        })
        persistedItems.set(REDUX_STATE_BACKUP_KEY, original)
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')
        const getItem = vi.mocked(indexedDBStorage.getItem)
        const savedImplementation = getItem.getMockImplementation()
        let backupReads = 0
        getItem.mockImplementation(async (key) => {
            if (key === REDUX_STATE_BACKUP_KEY && backupReads++ > 0) return '{stale read-back}'
            return (await savedImplementation?.(key)) ?? null
        })
        const flush = setupPersistedStateSync(storeWithAiArchives(false))

        await expect(flush()).resolves.toBe(true)

        expect(persistedItems.get(REDUX_STATE_BACKUP_KEY)).not.toBe(original)
        expect(getAiHistoryClearPhase()).toBe('recovery')
        getItem.mockImplementation(savedImplementation ?? (async () => null))
    })

    it('saves on the document hidden event without clearing archived replies', async () => {
        const store = storeWithAiArchives()
        setupPersistedStateSync(store)
        const visibilityState = vi
            .spyOn(document, 'visibilityState', 'get')
            .mockReturnValue('hidden')

        document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
        await vi.waitFor(() => expect(indexedDBStorage.setItem).toHaveBeenCalled())

        expect(store.dispatch).not.toHaveBeenCalledWith(clearArchives())
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
        expect(JSON.parse(savedSnapshot()).archives.archivedMentorResponses).toHaveLength(1)
        visibilityState.mockRestore()
    })

    it('retains the retry marker when the primary snapshot write fails', async () => {
        const store = storeWithAiArchives()
        store.dispatch(clearArchives())
        const marker = markAiHistoryClearPending()
        if (marker === null) throw new Error('Expected an active clear marker')
        const flush = setupPersistedStateSync(store)
        vi.mocked(indexedDBStorage.setItem).mockRejectedValueOnce(new Error('write failed'))
        vi.spyOn(console, 'error').mockImplementation(() => undefined)

        await expect(flush()).resolves.toBe(false)

        expect(getAiHistoryClearPhase()).toBe('active')
    })
})
