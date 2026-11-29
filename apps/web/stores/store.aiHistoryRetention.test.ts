import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => {
    const data = new Map<string, string>()
    const failSet = new Set<string>()
    return {
        data,
        reads: [] as string[],
        beforeRead: new Map<string, () => void>(),
        failGet: new Set<string>(),
        failSet,
        writeFails: (...names: string[]) => names.some((name) => failSet.has(name)),
        isCurrent: (revisionName: string, expected: string | null) =>
            (data.get(revisionName) ?? null) === expected,
        put: (name: string, value: string | null) => {
            if (value === null) data.delete(name)
            else data.set(name, value)
        },
    }
})

vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: (key: string) => {
            db.reads.push(key)
            db.beforeRead.get(key)?.()
            return db.failGet.has(key)
                ? Promise.reject(new Error('read failed'))
                : Promise.resolve(db.data.get(key) ?? null)
        },
        setItem: (key: string, value: string) => {
            if (db.failSet.has(key)) return Promise.reject(new Error('QuotaExceededError'))
            db.data.set(key, value)
            return Promise.resolve()
        },
        removeItem: (key: string) => {
            db.data.delete(key)
            return Promise.resolve()
        },
        replaceItemRotatingRevision: (
            name: string,
            value: string | null,
            revisionName: string,
            next: string,
            expected: string | null,
            onlyIfExpected = false,
        ) => {
            if (db.writeFails(name, revisionName)) {
                return Promise.reject(new Error('QuotaExceededError'))
            }
            const wasCurrent = db.isCurrent(revisionName, expected)
            if (onlyIfExpected && !wasCurrent) return Promise.resolve(false)
            db.put(name, value)
            db.data.set(revisionName, next)
            return Promise.resolve(wasCurrent)
        },
        setItemIfRevision: (
            name: string,
            value: string,
            revisionName: string,
            expected: string | null,
            next: string,
        ) => {
            if (db.writeFails(name, revisionName)) {
                return Promise.reject(new Error('QuotaExceededError'))
            }
            if (!db.isCurrent(revisionName, expected)) return Promise.resolve(false)
            db.put(name, value)
            db.data.set(revisionName, next)
            return Promise.resolve(true)
        },
    },
}))
vi.mock('@/services/voiceOrchestratorService', () => ({
    voiceOrchestratorService: { init: vi.fn() },
}))
vi.mock('@/services/uiStateBridge', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/services/uiStateBridge')>()),
    initUIStateBridgeFull: vi.fn(),
}))
vi.mock('./listenerMiddleware', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./listenerMiddleware')>()),
    initFilterUrlSync: vi.fn(),
    initOnboardingSubscription: vi.fn(),
}))
vi.mock('@/services/dbService', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/services/dbService')>()
    return {
        ...actual,
        dbService: {
            ...actual.dbService,
            optimizeSimulationForPersistence: (simulation: unknown) => Promise.resolve(simulation),
        },
    }
})

import {
    APP_VERSION,
    REDUX_STATE_BACKUP_KEY,
    REDUX_STATE_KEY,
    REDUX_STATE_QUARANTINE_KEY,
    REDUX_STATE_REVISION_KEY,
    SLICE_SCHEMA_VERSIONS,
} from '@/constants'
import { PlantStage } from '@/types'
import { createAppStore, getStartupHydration } from './store'
import { NewerSnapshotError } from '@/services/migration/newerSnapshot'
import {
    AI_HISTORY_CLEAR_PENDING_KEY,
    commitAiHistoryClearOptOutAfterSnapshot,
    getAiHistoryClearMarker,
    getAiHistoryClearPhase,
    markAiHistoryClearPending,
    markAiHistoryClearOptOutAfterRequest,
} from '@/services/aiHistoryRetention'

const legacyPlant = () => ({
    id: 'plant-1',
    name: 'Legacy Plant',
    stage: PlantStage.Vegetative,
    createdAt: 1,
    lastUpdated: 1,
    strain: {
        id: 'strain-1',
        name: 'Legacy Strain',
        type: 'Hybrid',
        thc: 20,
        cbd: 1,
        floweringTime: 56,
        floweringType: 'Photoperiod',
        agronomic: { difficulty: 'Medium', yield: 'Medium', height: 'Medium' },
        geneticModifiers: {
            pestResistance: 1,
            nutrientUptakeRate: 1,
            stressTolerance: 1,
            rue: 1,
            vpdTolerance: { min: 0.8, max: 1.6 },
            transpirationFactor: 1,
            stomataSensitivity: 1,
        },
    },
})

/** A snapshot saved under an older simulation schema, with one plant in it. */
const olderSnapshotWithPlant = (): string =>
    JSON.stringify({
        version: 5,
        _sliceVersions: { simulation: SLICE_SCHEMA_VERSIONS.simulation - 1 },
        simulation: {
            plants: { ids: ['plant-1'], entities: { 'plant-1': legacyPlant() } },
            plantSlots: ['plant-1', null, null],
            selectedPlantId: null,
            vpdProfiles: {},
            isCatchingUp: false,
        },
    })

/** A legacy-shaped user-strains slice that the shape guards cannot keep. */
const unreadableSnapshot = (): string =>
    JSON.stringify({
        version: 5,
        _sliceVersions: { userStrains: 0 },
        userStrains: [{ id: 'mine-1', name: 'My Cross' }],
    })

type RevisionBoundClearFixture = {
    revision: string
    primary: string
    marker: string
    backup?: string
}

const setRevisionBoundClearFixture = (fixture: RevisionBoundClearFixture): void => {
    db.data.set(REDUX_STATE_REVISION_KEY, fixture.revision)
    db.data.set(REDUX_STATE_KEY, fixture.primary)
    if (fixture.backup !== undefined) db.data.set(REDUX_STATE_BACKUP_KEY, fixture.backup)
    localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, fixture.marker)
}

type ArchiveSnapshotFixture = {
    clearAiHistoryOnExit: boolean
    archiveId: string
}

const snapshotWithArchivedMentorResponse = ({
    clearAiHistoryOnExit,
    archiveId,
}: ArchiveSnapshotFixture): string => {
    const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
    snapshot.settings = {
        version: APP_VERSION,
        settings: { privacy: { clearAiHistoryOnExit } },
    }
    snapshot.archives = {
        archivedMentorResponses: [{ id: archiveId }],
        archivedAdvisorResponses: {},
    }
    return JSON.stringify(snapshot)
}

describe('createAppStore with a persisted slice of another schema version', () => {
    beforeEach(() => {
        db.data.clear()
        db.reads.length = 0
        db.beforeRead.clear()
        db.failGet.clear()
        db.failSet.clear()
        localStorage.clear()
        vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        vi.spyOn(console, 'debug').mockImplementation(() => undefined)
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
    })

    it('hides saved archives on startup when a previous close could not finish saving', async () => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-1', title: 'Private saved reply' }],
            archivedAdvisorResponses: {
                'plant-1': [{ id: 'advisor-1', title: 'Private saved reply' }],
            },
        }
        const exitRevision = 'revision-before-interrupted-close'
        db.data.set(REDUX_STATE_KEY, JSON.stringify(snapshot))
        db.data.set(REDUX_STATE_REVISION_KEY, exitRevision)
        const marker = markAiHistoryClearPending(exitRevision, 'closing-tab')
        if (marker === null) throw new Error('Expected an active clear marker')

        const store = await createAppStore()

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(getStartupHydration()).toBe('snapshot')
        expect(store.getState().simulation.plants.ids).toEqual(['plant-1'])
        expect(JSON.parse(db.data.get(REDUX_STATE_BACKUP_KEY) ?? '{}').archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('honors an active exit request when the saved setting change was not written', async () => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.settings = {
            version: APP_VERSION,
            settings: { privacy: { clearAiHistoryOnExit: false } },
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-private' }],
            archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
        }
        const exitRevision = 'revision-before-interrupted-opt-in'
        db.data.set(REDUX_STATE_KEY, JSON.stringify(snapshot))
        db.data.set(REDUX_STATE_REVISION_KEY, exitRevision)
        const marker = markAiHistoryClearPending(exitRevision, 'closing-tab')
        if (marker === null) throw new Error('Expected an active clear marker')

        const store = await createAppStore()

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(JSON.parse(db.data.get(REDUX_STATE_BACKUP_KEY) ?? '{}').archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('preserves archives for an ambiguous legacy marker from a hidden tab', async () => {
        db.data.set(
            REDUX_STATE_KEY,
            snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: true,
                archiveId: 'mentor-after-hidden-tab',
            }),
        )
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '1')

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-after-hidden-tab' },
        ])
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('retains an active cleanup marker when the snapshot revision cannot be verified', async () => {
        const marker = '1:uncertain-clear:revision-before-close:closing-tab'
        db.data.set(
            REDUX_STATE_KEY,
            snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: true,
                archiveId: 'mentor-pending-verification',
            }),
        )
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, marker)
        db.failGet.add(REDUX_STATE_REVISION_KEY)

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-pending-verification' },
        ])
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('keeps cleanup pending and sanitizes a versionless legacy backup after a corrupt primary', async () => {
        const marker = '1:legacy-backup-clear:revision-before-close:closing-tab'
        const backup = JSON.stringify({
            archives: {
                archivedMentorResponses: [{ id: 'mentor-private' }],
                archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
            },
        })
        setRevisionBoundClearFixture({
            revision: 'revision-before-close',
            primary: unreadableSnapshot(),
            backup,
            marker,
        })

        const store = await createAppStore()

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(JSON.parse(db.data.get(REDUX_STATE_BACKUP_KEY) ?? '{}').archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).not.toBeNull()
    })

    it('retains an exit request when the newer primary cannot be read by this build', async () => {
        const marker = '1:older-clear-request:older-revision:closing-tab'
        setRevisionBoundClearFixture({
            revision: 'newer-revision',
            primary: JSON.stringify({ version: APP_VERSION + 1, futureData: true }),
            marker,
        })

        await expect(createAppStore()).rejects.toBeInstanceOf(NewerSnapshotError)

        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('defers cleanup when an active exit marker has no starting revision', async () => {
        const marker = markAiHistoryClearPending(undefined, 'closing-tab')
        if (marker === null) throw new Error('Expected an active clear marker')
        db.data.set(
            REDUX_STATE_KEY,
            snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: true,
                archiveId: 'mentor-from-newer-snapshot',
            }),
        )
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, marker)

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-from-newer-snapshot' },
        ])
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('preserves the new archives when the user opts out after an exit request', async () => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.settings = {
            version: APP_VERSION,
            settings: { privacy: { clearAiHistoryOnExit: false } },
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-after-opt-out' }],
            archivedAdvisorResponses: {},
        }
        const serializedSnapshot = JSON.stringify(snapshot)
        db.data.set(REDUX_STATE_REVISION_KEY, 'revision-after-request')
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '1:request-1:revision-before-request')
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        db.data.set(REDUX_STATE_KEY, serializedSnapshot)
        expect(commitAiHistoryClearOptOutAfterSnapshot()).toBe(true)

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-after-opt-out' },
        ])
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(
            '2:request-1:revision-before-request',
        )
    })

    it('binds startup opt-out to the request whose revision was validated', async () => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.settings = {
            version: APP_VERSION,
            settings: { privacy: { clearAiHistoryOnExit: false } },
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-kept-by-opt-out' }],
            archivedAdvisorResponses: {},
        }
        const revision = 'revision-before-opt-out'
        db.data.set(REDUX_STATE_REVISION_KEY, revision)
        db.data.set(REDUX_STATE_KEY, JSON.stringify(snapshot))
        const validatedMarker = markAiHistoryClearPending(revision, 'closing-tab')
        if (validatedMarker === null) throw new Error('Expected an active clear marker')
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        expect(commitAiHistoryClearOptOutAfterSnapshot()).toBe(true)

        let revisionReads = 0
        db.beforeRead.set(REDUX_STATE_REVISION_KEY, () => {
            revisionReads += 1
            if (revisionReads === 2) markAiHistoryClearPending(revision, 'stale-tab')
        })

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-kept-by-opt-out' },
        ])
    })

    it('ignores an active exit marker whose snapshot revision was superseded by another tab', async () => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.settings = {
            version: APP_VERSION,
            settings: { privacy: { clearAiHistoryOnExit: false } },
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-saved-by-newer-tab' }],
            archivedAdvisorResponses: {},
        }
        const serializedSnapshot = JSON.stringify(snapshot)
        setRevisionBoundClearFixture({
            revision: 'revision-saved-by-newer-tab',
            primary: serializedSnapshot,
            marker: '1:stale-exit-request:revision-before-newer-tab',
        })

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-saved-by-newer-tab' },
        ])
        expect(db.data.get(REDUX_STATE_KEY)).toBe(serializedSnapshot)
        expect(db.data.get(REDUX_STATE_BACKUP_KEY)).toBe(serializedSnapshot)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('validates other pending clear requests after retiring a stale request', async () => {
        const currentMarker = markAiHistoryClearPending('current-revision', 'current-tab')
        const staleMarker = markAiHistoryClearPending('older-revision', 'stale-tab')
        if (currentMarker === null || staleMarker === null) {
            throw new Error('Expected both pending clear requests')
        }
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        snapshot.settings = {
            version: APP_VERSION,
            settings: { privacy: { clearAiHistoryOnExit: true } },
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-pending-clear' }],
            archivedAdvisorResponses: {},
        }
        db.data.set(REDUX_STATE_REVISION_KEY, 'current-revision')
        db.data.set(REDUX_STATE_KEY, JSON.stringify(snapshot))
        expect(getAiHistoryClearMarker()).toBe(staleMarker)

        const store = await createAppStore()

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(getAiHistoryClearMarker()).toBe(currentMarker)
    })

    it('preserves recovery copies when a stale marker cannot be verified against a corrupt primary', async () => {
        const unreadablePrimary = '{"broken":'
        const backup = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        backup.archives = {
            archivedMentorResponses: [{ id: 'mentor-newer-recovery-copy' }],
            archivedAdvisorResponses: {},
        }
        const serializedBackup = JSON.stringify(backup)
        setRevisionBoundClearFixture({
            revision: 'revision-saved-by-newer-tab',
            primary: unreadablePrimary,
            backup: serializedBackup,
            marker: '1:stale-exit-request:revision-before-newer-tab',
        })

        await expect(createAppStore()).rejects.toThrow(
            'Cannot restore a backup while an AI archive cleanup request is unverified',
        )

        expect(db.data.get(REDUX_STATE_KEY)).toBe(unreadablePrimary)
        expect(db.data.get(REDUX_STATE_BACKUP_KEY)).toBe(serializedBackup)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).not.toBeNull()
        expect(unreadablePrimary).not.toBe(serializedBackup)
    })

    it('keeps an exit marker when this tab committed an in-flight pre-clear snapshot', async () => {
        setRevisionBoundClearFixture({
            revision: 'closing-tab-saved-in-flight',
            primary: snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: true,
                archiveId: 'mentor-from-in-flight-save',
            }),
            marker: '1:closing-tab-exit-request:revision-before-pagehide:closing-tab',
        })

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([])
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).not.toBeNull()
    })

    it('retains cleanup when a newer archive-free snapshot has empty Advisor buckets', async () => {
        const primary = JSON.parse(
            snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: true,
                archiveId: 'unused-mentor-entry',
            }),
        ) as Record<string, unknown>
        primary.archives = {
            archivedMentorResponses: [],
            archivedAdvisorResponses: { 'plant-1': [] },
        }
        const serializedPrimary = JSON.stringify(primary)
        const backup = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        backup.archives = {
            archivedMentorResponses: [{ id: 'mentor-private' }],
            archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
        }
        const serializedBackup = JSON.stringify(backup)
        const marker = '1:closing-tab-exit-request:revision-before-replacement:closing-tab'
        setRevisionBoundClearFixture({
            revision: 'replacement-after-exit-request',
            primary: serializedPrimary,
            backup: serializedBackup,
            marker,
        })
        db.failSet.add(REDUX_STATE_BACKUP_KEY)

        const store = await createAppStore()

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(db.data.get(REDUX_STATE_BACKUP_KEY)).toBe(serializedBackup)
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe(marker)
    })

    it('preserves imported archives when a prior tab leaves an active exit marker', async () => {
        setRevisionBoundClearFixture({
            revision: 'replacement-imported-snapshot',
            primary: snapshotWithArchivedMentorResponse({
                clearAiHistoryOnExit: false,
                archiveId: 'mentor-from-import',
            }),
            marker: '1:closing-tab-exit-request:revision-before-import:closing-tab',
        })

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-from-import' },
        ])
        expect(db.data.get(REDUX_STATE_KEY)).toContain('mentor-from-import')
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('clears archives when recovery falls back to an unsanitized backup', async () => {
        const backup = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        backup.archives = {
            archivedMentorResponses: [{ id: 'mentor-private' }],
            archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
        }
        db.data.set(REDUX_STATE_KEY, unreadableSnapshot())
        db.data.set(REDUX_STATE_BACKUP_KEY, JSON.stringify(backup))
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')

        const store = await createAppStore()

        expect(getStartupHydration()).toBe('backup')
        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(getAiHistoryClearPhase()).toBe('recovery')
    })

    it('repairs the primary from an archive-free backup while recovery cleanup is pending', async () => {
        const backup = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        backup.archives = {
            archivedMentorResponses: [{ id: 'mentor-private' }],
            archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
        }
        db.data.set(REDUX_STATE_KEY, unreadableSnapshot())
        db.data.set(REDUX_STATE_BACKUP_KEY, JSON.stringify(backup))
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2:request-1')

        const store = await createAppStore()
        const repairedPrimary = JSON.parse(db.data.get(REDUX_STATE_KEY) ?? 'null') as {
            archives: { archivedMentorResponses: unknown[]; archivedAdvisorResponses: object }
        }

        expect(store.getState().archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(repairedPrimary.archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBe('2:request-1')
    })

    it('preserves persisted snapshots when pending cleanup cannot recognize a backup', async () => {
        const unreadablePrimary = unreadableSnapshot()
        const unrecognizedBackup = JSON.stringify({
            version: APP_VERSION,
            archives: { archivedMentorResponses: 'unknown-shape' },
        })
        db.data.set(REDUX_STATE_KEY, unreadablePrimary)
        db.data.set(REDUX_STATE_BACKUP_KEY, unrecognizedBackup)
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2:request-1')

        await expect(createAppStore()).rejects.toThrow(
            'Cannot discard the unreadable primary while saved AI archive cleanup is pending',
        )

        expect(db.data.get(REDUX_STATE_KEY)).toBe(unreadablePrimary)
        expect(db.data.get(REDUX_STATE_BACKUP_KEY)).toBe(unrecognizedBackup)
        expect(db.data.has(REDUX_STATE_QUARANTINE_KEY)).toBe(false)
    })

    it.each([
        { description: 'the setting was disabled', settingDisabled: true },
        { description: 'only recovery copies remain', settingDisabled: false },
    ])('preserves current primary archives when $description', async ({ settingDisabled }) => {
        const snapshot = JSON.parse(olderSnapshotWithPlant()) as Record<string, unknown>
        if (settingDisabled) {
            snapshot.settings = {
                version: APP_VERSION,
                settings: { privacy: { clearAiHistoryOnExit: false } },
            }
        }
        snapshot.archives = {
            archivedMentorResponses: [{ id: 'mentor-new', title: 'New saved reply' }],
            archivedAdvisorResponses: {},
        }
        db.data.set(REDUX_STATE_KEY, JSON.stringify(snapshot))
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')

        const store = await createAppStore()

        expect(store.getState().archives.archivedMentorResponses).toEqual([
            { id: 'mentor-new', title: 'New saved reply' },
        ])
        expect(getAiHistoryClearPhase()).toBe('recovery')
    })
})
