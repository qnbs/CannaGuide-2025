import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    schedule: vi.fn(),
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    continueSaving: vi.fn(),
    migrate: vi.fn((snapshot: string) => `migrated:${snapshot}`),
    suspendPersistence: vi.fn(),
    resumePersistence: vi.fn(),
    runExclusive: vi.fn(),
    commitRecoveryEpoch: vi.fn(),
    clearFailureMarkers: vi.fn(),
    lockDepth: 0,
    removalsOutsideExclusiveLock: [] as string[],
}))

vi.mock('@/bootstrap/persistenceCoordinator', () => ({
    schedulePersistenceWrite: mocks.schedule,
    suspendPersistenceForRecovery: mocks.suspendPersistence,
    runWithExclusiveRecoveryLock: mocks.runExclusive,
    commitRecoveryEpoch: mocks.commitRecoveryEpoch,
}))
vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: mocks.getItem,
        setItem: mocks.setItem,
        removeItem: mocks.removeItem,
    },
}))
// The real replaceSnapshot is tested in stores/snapshotRevision.test.ts; here it
// stands for the primary write.
vi.mock('@/stores/snapshotRevision', () => ({
    updateSnapshot: async (update: (current: string | null) => string | null) => {
        const updated = update(await mocks.getItem('primary'))
        if (updated !== null) await mocks.setItem('primary', updated)
    },
    replaceSnapshot: (value: string | null) => {
        mocks.continueSaving(false)
        return value === null ? mocks.removeItem('primary') : mocks.setItem('primary', value)
    },
    repairSnapshot: (value: string) => {
        mocks.continueSaving(true)
        return mocks.setItem('primary', value)
    },
}))
vi.mock('@/services/migration/persistedSnapshot', () => ({
    migratePersistedSnapshot: mocks.migrate,
}))
vi.mock('@/services/persistenceFailureMarker', () => ({
    clearAllSnapshotSaveFailures: mocks.clearFailureMarkers,
}))
vi.mock('@/constants', () => ({
    REDUX_STATE_KEY: 'primary',
    REDUX_STATE_BACKUP_KEY: 'backup',
    REDUX_STATE_QUARANTINE_KEY: 'quarantine',
    REDUX_STATE_ROLLBACK_KEY: 'rollback',
}))

describe('persistedStateService', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mocks.schedule.mockImplementation(async (write: () => Promise<void>) => {
            await write()
            return true
        })
        mocks.resumePersistence.mockReset()
        mocks.suspendPersistence.mockResolvedValue(mocks.resumePersistence)
        mocks.runExclusive.mockImplementation(async (operation: () => Promise<unknown>) => {
            mocks.lockDepth += 1
            try {
                return await operation()
            } finally {
                mocks.lockDepth -= 1
            }
        })
        mocks.commitRecoveryEpoch.mockReturnValue(true)
        mocks.lockDepth = 0
        mocks.removalsOutsideExclusiveLock = []
        mocks.removeItem.mockImplementation(async (key) => {
            if (mocks.lockDepth === 0) mocks.removalsOutsideExclusiveLock.push(String(key))
        })
    })

    it('validates and coordinates primary replacement', async () => {
        const { replacePrimaryPersistedSnapshot } = await import('./persistedStateService')

        await expect(replacePrimaryPersistedSnapshot('{"version":1}')).resolves.toBe(true)
        expect(mocks.setItem).toHaveBeenCalledWith('primary', 'migrated:{"version":1}')
        expect(mocks.clearFailureMarkers).toHaveBeenCalledOnce()
        expect(mocks.setItem.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.clearFailureMarkers.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
    })

    it('does not keep this page saving after a replacement the caller reloads for', async () => {
        const { replacePrimaryPersistedSnapshot } = await import('./persistedStateService')

        await replacePrimaryPersistedSnapshot('{"version":1}')

        expect(mocks.continueSaving).toHaveBeenCalledWith(false)
    })

    it('keeps failure markers when an imported snapshot cannot be written', async () => {
        const { replacePrimaryPersistedSnapshot } = await import('./persistedStateService')
        const quota = new DOMException('State quota exceeded', 'QuotaExceededError')
        mocks.setItem.mockRejectedValueOnce(quota)

        await expect(replacePrimaryPersistedSnapshot('{"version":1}')).rejects.toBe(quota)

        expect(mocks.clearFailureMarkers).not.toHaveBeenCalled()
    })

    it('keeps this page saving after the repair at start, which does not reload', async () => {
        const { tryRepairPrimaryPersistedSnapshot } = await import('./persistedStateService')

        await expect(tryRepairPrimaryPersistedSnapshot('{"version":1}')).resolves.toBe(true)

        expect(mocks.continueSaving).toHaveBeenCalledWith(true)
        expect(mocks.clearFailureMarkers).not.toHaveBeenCalled()
    })

    const createDependentWrite = (applyError?: Error) => {
        const order: string[] = []
        mocks.setItem.mockImplementation(async () => {
            order.push('primary')
        })
        return {
            order,
            write: {
                apply: vi.fn(async () => {
                    order.push('apply')
                    if (applyError) throw applyError
                }),
                revert: vi.fn(async () => {
                    order.push('revert')
                }),
            },
        }
    }

    it('fences stale writes and commits dependent data before the snapshot', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        const { order, write } = createDependentWrite()

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot', write),
        ).resolves.toEqual({ success: true, reloadRequired: true })

        expect(mocks.suspendPersistence).toHaveBeenCalledOnce()
        expect(mocks.runExclusive).toHaveBeenCalledOnce()
        expect(mocks.commitRecoveryEpoch).toHaveBeenCalledOnce()
        expect(mocks.clearFailureMarkers).toHaveBeenCalledOnce()
        expect(mocks.commitRecoveryEpoch.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.clearFailureMarkers.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
        expect(mocks.setItem).toHaveBeenCalledWith('primary', 'migrated:restored-snapshot')
        expect(order).toEqual(['apply', 'primary'])
        expect(mocks.resumePersistence).not.toHaveBeenCalled()
    })

    it('resumes persistence when a restore is fenced by another tab before writing', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        mocks.runExclusive.mockResolvedValueOnce(null)

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot'),
        ).resolves.toEqual({ success: false, reloadRequired: false })

        expect(mocks.setItem).not.toHaveBeenCalled()
        expect(mocks.resumePersistence).toHaveBeenCalledOnce()
    })

    it('leaves the current snapshot untouched when the dependent write fails', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        const quota = new DOMException('Image quota exceeded', 'QuotaExceededError')
        const { order, write } = createDependentWrite(quota)

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot', write),
        ).resolves.toEqual({ success: false, reloadRequired: false, error: quota })

        // Nothing was replaced, so the running app keeps its state and keeps saving.
        expect(order).toEqual(['apply'])
        expect(mocks.setItem).not.toHaveBeenCalled()
        expect(mocks.commitRecoveryEpoch).not.toHaveBeenCalled()
        expect(mocks.resumePersistence).toHaveBeenCalledOnce()
    })

    it('reverts the dependent write when the snapshot replacement fails', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        const { order, write } = createDependentWrite()
        const quota = new DOMException('State quota exceeded', 'QuotaExceededError')
        mocks.setItem.mockImplementationOnce(async () => {
            order.push('primary')
            throw quota
        })

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot', write),
        ).resolves.toEqual({ success: false, reloadRequired: false, error: quota })

        expect(order).toEqual(['apply', 'primary', 'revert'])
        expect(mocks.commitRecoveryEpoch).not.toHaveBeenCalled()
        expect(mocks.resumePersistence).toHaveBeenCalledOnce()
    })

    it('reports the snapshot failure, not the revert failure, when both fail', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        const { write } = createDependentWrite()
        const quota = new DOMException('State quota exceeded', 'QuotaExceededError')
        mocks.setItem.mockRejectedValueOnce(quota)
        write.revert.mockRejectedValueOnce(new Error('image database closed'))
        vi.spyOn(console, 'debug').mockImplementation(() => {})

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot', write),
        ).resolves.toEqual({ success: false, reloadRequired: false, error: quota })
        expect(mocks.resumePersistence).toHaveBeenCalledOnce()
    })

    it('keeps dependent data and requires reload once the snapshot is live', async () => {
        const { replacePrimaryPersistedSnapshotForRecovery } =
            await import('./persistedStateService')
        const { order, write } = createDependentWrite()
        mocks.commitRecoveryEpoch.mockReturnValueOnce(false).mockReturnValueOnce(true)

        await expect(
            replacePrimaryPersistedSnapshotForRecovery('restored-snapshot', write),
        ).resolves.toMatchObject({ success: false, reloadRequired: true })

        // The restored snapshot references the dependent data; removing it would
        // leave dangling references.
        expect(order).toEqual(['apply', 'primary'])
        expect(write.revert).not.toHaveBeenCalled()
        expect(mocks.resumePersistence).not.toHaveBeenCalled()
    })

    it.each([
        ['fenced', false],
        ['failed', new Error('storage unavailable')],
    ])('does not report a %s backup repair as successful', async (_case, outcome) => {
        const { tryRepairPrimaryPersistedSnapshot } = await import('./persistedStateService')
        vi.spyOn(console, 'debug').mockImplementation(() => {})
        if (outcome instanceof Error) {
            mocks.schedule.mockRejectedValueOnce(outcome)
        } else {
            mocks.schedule.mockResolvedValueOnce(outcome)
        }

        await expect(tryRepairPrimaryPersistedSnapshot('{"version":1}')).resolves.toBe(false)
    })

    it('coordinates primary removal', async () => {
        const { removePrimaryPersistedSnapshot } = await import('./persistedStateService')

        await expect(removePrimaryPersistedSnapshot()).resolves.toBe(true)
        expect(mocks.removeItem).toHaveBeenCalledWith('primary')
    })

    it('fences writers and removes every persisted snapshot under the recovery lock', async () => {
        const { resetPersistedStateSafely } = await import('./persistedStateService')
        mocks.commitRecoveryEpoch.mockImplementationOnce(() => {
            expect(mocks.lockDepth).toBe(1)
            return true
        })

        await expect(resetPersistedStateSafely()).resolves.toEqual({
            success: true,
            reloadRequired: true,
        })

        expect(mocks.removeItem.mock.calls.map(([key]) => key)).toEqual([
            'backup',
            'quarantine',
            'rollback',
            'primary',
        ])
        expect(mocks.removalsOutsideExclusiveLock).toEqual([])
        expect(mocks.commitRecoveryEpoch).toHaveBeenCalledOnce()
        expect(mocks.resumePersistence).not.toHaveBeenCalled()
    })

    it('keeps the primary snapshot when removing a recovery copy fails', async () => {
        const { resetPersistedStateSafely } = await import('./persistedStateService')
        const failure = new Error('backup removal failed')
        mocks.removeItem.mockImplementation(async (key) => {
            if (mocks.lockDepth === 0) mocks.removalsOutsideExclusiveLock.push(String(key))
            if (key === 'backup') throw failure
        })

        await expect(resetPersistedStateSafely()).resolves.toEqual({
            success: false,
            reloadRequired: true,
            error: failure,
        })

        expect(mocks.removeItem).toHaveBeenCalledExactlyOnceWith('backup')
        expect(mocks.removeItem).not.toHaveBeenCalledWith('primary')
    })

    it('preserves persisted copies when the exclusive recovery lock is unavailable', async () => {
        const { resetPersistedStateSafely } = await import('./persistedStateService')
        mocks.runExclusive.mockResolvedValueOnce(null)

        await expect(resetPersistedStateSafely()).resolves.toEqual({
            success: false,
            reloadRequired: false,
        })

        expect(mocks.removeItem).not.toHaveBeenCalled()
        expect(mocks.resumePersistence).toHaveBeenCalledOnce()
    })

    it('holds one coordinator operation across read-modify-write', async () => {
        const { updatePrimaryPersistedSnapshot } = await import('./persistedStateService')
        mocks.getItem.mockResolvedValueOnce('{"settings":{}}')
        mocks.migrate.mockReturnValueOnce('{"settings":{"changed":true}}')

        await expect(
            updatePrimaryPersistedSnapshot((state) => {
                state.settings = { changed: true }
            }),
        ).resolves.toBe(true)

        expect(mocks.schedule).toHaveBeenCalledOnce()
        expect(mocks.migrate).toHaveBeenCalledWith('{"settings":{"changed":true}}')
        expect(mocks.setItem).toHaveBeenCalledWith('primary', '{"settings":{"changed":true}}')
    })

    it('removes a corrupt target slice before canonical migration', async () => {
        const { updatePrimaryPersistedSnapshot } = await import('./persistedStateService')
        mocks.getItem.mockResolvedValueOnce(
            '{"version":6,"simulation":{"plants":[]},"notes":{"strainNotes":{}}}',
        )
        mocks.migrate.mockReturnValueOnce('migrated-without-simulation')

        await expect(
            updatePrimaryPersistedSnapshot((state) => {
                delete state.simulation
            }),
        ).resolves.toBe(true)

        expect(mocks.migrate).toHaveBeenCalledWith('{"version":6,"notes":{"strainNotes":{}}}')
        expect(mocks.setItem).toHaveBeenCalledWith('primary', 'migrated-without-simulation')
    })

    it('does not access IndexedDB when coordinated primary mutations are blocked', async () => {
        const {
            removePrimaryPersistedSnapshot,
            replacePrimaryPersistedSnapshot,
            updatePrimaryPersistedSnapshot,
        } = await import('./persistedStateService')
        mocks.schedule.mockResolvedValue(false)

        await expect(replacePrimaryPersistedSnapshot('{"version":1}')).resolves.toBe(false)
        await expect(removePrimaryPersistedSnapshot()).resolves.toBe(false)
        await expect(updatePrimaryPersistedSnapshot(() => {})).resolves.toBe(false)

        expect(mocks.getItem).not.toHaveBeenCalled()
        expect(mocks.setItem).not.toHaveBeenCalled()
        expect(mocks.removeItem).not.toHaveBeenCalled()
        expect(mocks.clearFailureMarkers).not.toHaveBeenCalled()
    })
})
