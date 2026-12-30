import { beforeEach, describe, expect, it, vi } from 'vitest'
import { exportAllData, resetAllData, resetSliceData } from '@/stores/slices/settingsSlice'
import { REDUX_STATE_PRE_UPGRADE_KEY } from '@/constants'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import { stopPersistenceForOwnershipLoss } from '@/bootstrap/persistenceCoordinator'
import {
    removePrimaryPersistedSnapshot,
    updatePrimaryPersistedSnapshot,
} from '@/services/persistedStateService'
import { fetchOpenRouterModels } from '@/services/ai/openRouterModelsService'
import { porcupineKeyService } from '@/services/porcupineKeyService'

const clearFailureMarkers = vi.hoisted(() => vi.fn())

vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: vi.fn(() => Promise.resolve(null)),
        setItem: vi.fn(() => Promise.resolve()),
        updateItem: vi.fn(() => Promise.resolve()),
        removeItem: vi.fn(() => Promise.resolve()),
    },
}))
vi.mock('@/bootstrap/persistenceCoordinator', () => ({
    stopPersistenceForOwnershipLoss: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/services/persistenceFailureMarker', () => ({
    clearAllSnapshotSaveFailures: clearFailureMarkers,
}))
vi.mock('@/services/persistedStateService', () => ({
    removePrimaryPersistedSnapshot: vi.fn(() => Promise.resolve(true)),
    updatePrimaryPersistedSnapshot: vi.fn(),
}))
vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: { clearAllProviderApiKeys: vi.fn(() => Promise.resolve()) },
}))
vi.mock('@/services/cloudTtsKeyService', () => ({
    cloudTtsKeyService: { clearApiKey: vi.fn(() => Promise.resolve()) },
}))
vi.mock('@/services/porcupineKeyService', () => ({
    porcupineKeyService: { clearApiKey: vi.fn(() => Promise.resolve()) },
}))

const reload = vi.fn()
const runReset = () => resetAllData()(vi.fn(), () => ({}), undefined)

describe('resetAllData (#711 review)', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { ...window.location, reload },
        })
    })

    it('deletes the startup backup, the rollback and the quarantine with the snapshot', async () => {
        const result = await runReset()
        expect(result.meta.requestStatus).toBe('fulfilled')
        const removed = vi.mocked(indexedDBStorage.removeItem).mock.calls.map(([key]) => key)
        expect(removed).toEqual(
            expect.arrayContaining([
                'cannaguide-redux-storage-backup',
                'cannaguide-redux-storage-recovery-rollback',
                'cannaguide-redux-storage-quarantine',
                'cannaguide-redux-storage-pre-upgrade',
                'geminiApiKey',
            ]),
        )
        expect(porcupineKeyService.clearApiKey).toHaveBeenCalled()
        expect(stopPersistenceForOwnershipLoss).toHaveBeenCalledOnce()
        expect(clearFailureMarkers).toHaveBeenCalledOnce()
        expect(vi.mocked(stopPersistenceForOwnershipLoss).mock.invocationCallOrder[0]).toBeLessThan(
            clearFailureMarkers.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
        expect(vi.mocked(indexedDBStorage.removeItem).mock.invocationCallOrder.at(-1)).toBeLessThan(
            clearFailureMarkers.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
        expect(clearFailureMarkers.mock.invocationCallOrder[0]).toBeLessThan(
            reload.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
        expect(vi.mocked(stopPersistenceForOwnershipLoss).mock.invocationCallOrder[0]).toBeLessThan(
            reload.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
        expect(reload).toHaveBeenCalled()
    })

    it('forgets the OpenRouter models and favorites, and nothing else in localStorage', async () => {
        for (const key of ['taskModels', 'favorites']) {
            localStorage.setItem(`cg.ai.provider.openrouter.${key}.v1`, '["any/model"]')
        }
        localStorage.setItem('unrelated', 'kept')

        await runReset()

        expect(Object.keys(localStorage)).toEqual(['unrelated'])
        localStorage.clear()
    })

    it('keeps a model catalog that was still loading from being stored after the reset', async () => {
        const answer = Promise.withResolvers<Response>()
        const request = vi.fn(() => answer.promise)
        vi.stubGlobal('fetch', request)
        const loading = fetchOpenRouterModels()
        await vi.waitFor(() => expect(request).toHaveBeenCalledOnce())

        await runReset()
        answer.resolve(Response.json({ data: [{ id: 'any/model', name: 'Any' }] }))

        await expect(loading).resolves.toHaveLength(1)
        expect(indexedDBStorage.setItem).not.toHaveBeenCalled()
        vi.unstubAllGlobals()
    })

    it('stops this page saving before a slice reset reloads it (#669)', async () => {
        vi.mocked(updatePrimaryPersistedSnapshot).mockResolvedValueOnce(true)

        const result = await resetSliceData('notes')(vi.fn(), () => ({}), null)

        expect(result.meta.requestStatus).toBe('fulfilled')
        expect(stopPersistenceForOwnershipLoss).toHaveBeenCalledOnce()
        expect(reload).toHaveBeenCalledOnce()
        expect(vi.mocked(stopPersistenceForOwnershipLoss).mock.invocationCallOrder[0]).toBeLessThan(
            reload.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
        )
    })

    it('removes the AI history from the pre-upgrade copy when that slice is reset', async () => {
        vi.mocked(updatePrimaryPersistedSnapshot).mockResolvedValueOnce(true)
        const copy = JSON.stringify({ archives: 'saved answer', notes: 'mine' })

        await resetSliceData('archives')(vi.fn(), () => ({}), null)

        const [key, update] = vi.mocked(indexedDBStorage.updateItem).mock.calls[0] ?? []
        expect(key).toBe(REDUX_STATE_PRE_UPGRADE_KEY)
        expect(update?.(copy)).toBe(JSON.stringify({ notes: 'mine' }))
        expect(reload).toHaveBeenCalledOnce()
    })

    it('changes nothing and fails when the AI history stays in the pre-upgrade copy', async () => {
        vi.mocked(indexedDBStorage.updateItem).mockRejectedValueOnce(
            new Error('QuotaExceededError'),
        )

        const result = await resetSliceData('archives')(vi.fn(), () => ({}), null)

        expect(result.meta.requestStatus).toBe('rejected')
        expect(updatePrimaryPersistedSnapshot).not.toHaveBeenCalled()
        expect(reload).not.toHaveBeenCalled()
    })

    it('keeps every copy when safe recovery blocks the reset', async () => {
        vi.mocked(removePrimaryPersistedSnapshot).mockResolvedValueOnce(false)
        const result = await runReset()
        expect(result.meta.requestStatus).toBe('rejected')
        expect(indexedDBStorage.removeItem).not.toHaveBeenCalled()
        expect(clearFailureMarkers).not.toHaveBeenCalled()
        expect(stopPersistenceForOwnershipLoss).not.toHaveBeenCalled()
        expect(reload).not.toHaveBeenCalled()
    })
})

// A synthetic canary, never a real key (#654).
const CANARY = 'sk_canary_0000000000000000000000000000'

const readBlob = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsText(blob)
    })

describe('exportAllData (#654)', () => {
    it('downloads the state without the Cloud TTS key', async () => {
        const createObjectURL = vi.fn((_blob: Blob) => 'blob:export')
        Object.defineProperty(URL, 'createObjectURL', {
            configurable: true,
            value: createObjectURL,
        })
        Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
        // A real initial state, because the export writes the persisted snapshot
        // format, with secrets added where they would sit in Redux.
        const { createAppStoreSync } = await import('@/stores/store')
        const { addGrow } = await import('@/stores/slices/growsSlice')
        const store = createAppStoreSync()
        store.dispatch(addGrow({ id: 'grow-export-sentinel', name: 'Tent', isActive: true }))
        const base = store.getState()
        const state = {
            ...base,
            settings: {
                ...base.settings,
                settings: {
                    ...base.settings.settings,
                    tts: { ...base.settings.settings.tts, cloudTtsApiKey: CANARY },
                    voiceControl: {
                        ...base.settings.settings.voiceControl,
                        porcupineAccessKey: 'pv_canary_0000000000000000000000000000',
                    },
                },
            },
        }
        await exportAllData()(vi.fn(), () => state as never, undefined)
        const json = await readBlob(createObjectURL.mock.calls[0]![0])
        expect(json).not.toContain(CANARY)
        expect(json).not.toContain('pv_canary_0000000000000000000000000000')
        // The real import path: the version gate, then the migration pipeline.
        const { isImportableSnapshot } = await import('@/services/persistedSnapshotFormat')
        const { parseAndMigratePersistedSnapshot } =
            await import('@/services/migration/persistedSnapshot')
        expect(isImportableSnapshot(JSON.parse(json))).toBe(true)
        const restored = parseAndMigratePersistedSnapshot(json)
        expect(restored.grows?.grows.ids).toContain('grow-export-sentinel')
        expect(restored.simulation?.plantSlots).toEqual(base.simulation.plantSlots)
        expect(click).toHaveBeenCalled()
        click.mockRestore()
    })
})
