import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mock y-indexeddb (no real IndexedDB in test env)
// ---------------------------------------------------------------------------
// The defaults model a healthy store. Tests change `behavior` to model the failures
// y-indexeddb cannot report itself (GH #987): a read that never settles, an open that
// rejects, a database that opened but never synced.
const behavior = vi.hoisted(() => ({
    whenSynced: (): Promise<unknown> => Promise.resolve(),
    open: undefined as Promise<unknown> | undefined,
    opened: false,
    instances: 0,
    destroyed: 0,
}))

vi.mock('y-indexeddb', () => ({
    IndexeddbPersistence: class MockIndexeddbPersistence {
        whenSynced = behavior.whenSynced()
        _db = behavior.open
        db: object | null = behavior.opened ? {} : null
        constructor() {
            behavior.instances++
        }
        destroy(): void {
            behavior.destroyed++
        }
    },
}))

// Import AFTER mocks
const { crdtService, CrdtError, CrdtErrorCode } = await import('./crdtService')
const { CRDT_HYDRATION_TIMEOUT_MS } = await import('./crdtHydration')

const resetBehavior = (): void => {
    behavior.whenSynced = () => Promise.resolve()
    behavior.open = undefined
    behavior.opened = false
    behavior.instances = 0
    behavior.destroyed = 0
}

describe('CrdtError', () => {
    it('creates error with code and metadata', () => {
        const err = new CrdtError('test error', CrdtErrorCode.INIT_FAILED, 1024, 5)
        expect(err.name).toBe('CrdtError')
        expect(err.code).toBe(CrdtErrorCode.INIT_FAILED)
        expect(err.docSizeBytes).toBe(1024)
        expect(err.pendingOps).toBe(5)
        expect(err.message).toBe('test error')
    })

    it('defaults docSizeBytes and pendingOps to 0', () => {
        const err = new CrdtError('test', CrdtErrorCode.SYNC_ENCODE_FAILED)
        expect(err.docSizeBytes).toBe(0)
        expect(err.pendingOps).toBe(0)
    })
})

describe('CrdtErrorCode', () => {
    it('has all expected codes', () => {
        expect(CrdtErrorCode.INIT_FAILED).toBe('CRDT_INIT_FAILED')
        expect(CrdtErrorCode.SYNC_ENCODE_FAILED).toBe('CRDT_SYNC_ENCODE_FAILED')
        expect(CrdtErrorCode.SYNC_APPLY_FAILED).toBe('CRDT_SYNC_APPLY_FAILED')
        expect(CrdtErrorCode.STORAGE_QUOTA_EXCEEDED).toBe('CRDT_STORAGE_QUOTA_EXCEEDED')
        expect(CrdtErrorCode.BRIDGE_LOOP_DETECTED).toBe('CRDT_BRIDGE_LOOP_DETECTED')
    })
})

describe('crdtService', () => {
    beforeEach(async () => {
        vi.clearAllMocks()
        // Reset internal state by destroying
        await crdtService.destroy()
    })

    it('starts uninitialized and not in fallback mode', () => {
        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(false)
    })

    it('initializes successfully with mocked y-indexeddb', async () => {
        await crdtService.initialize()
        expect(crdtService.isInitialized()).toBe(true)
        expect(crdtService.isFallbackMode()).toBe(false)
    })

    it('provides Y.Doc and map accessors after init', async () => {
        await crdtService.initialize()
        const doc = crdtService.getDoc()
        expect(doc).toBeDefined()

        const plantsMap = crdtService.getPlantsMap()
        expect(plantsMap).toBeDefined()

        const scheduleMap = crdtService.getNutrientScheduleMap()
        expect(scheduleMap).toBeDefined()

        const readingsMap = crdtService.getNutrientReadingsMap()
        expect(readingsMap).toBeDefined()
    })

    it('encodes and applies sync payloads (round-trip)', async () => {
        await crdtService.initialize()

        // Add some data
        const plantsMap = crdtService.getPlantsMap()
        const yMap = new (await import('yjs')).Map<unknown>()
        yMap.set('name', 'Test Plant')
        plantsMap.set('p1', yMap as never)

        const payload = crdtService.encodeSyncPayload()
        expect(typeof payload).toBe('string')
        expect(payload.length).toBeGreaterThan(0)

        // Apply to self should not throw
        expect(() => crdtService.applySyncPayload(payload)).not.toThrow()
    })

    it('getDocSizeBytes returns a number', async () => {
        await crdtService.initialize()
        const size = crdtService.getDocSizeBytes()
        expect(typeof size).toBe('number')
        expect(size).toBeGreaterThan(0)
    })

    it('getDocSizeBytes returns 0 when not initialized', () => {
        expect(crdtService.getDocSizeBytes()).toBe(0)
    })

    it('benchmarkSync returns timing information', async () => {
        await crdtService.initialize()
        const result = crdtService.benchmarkSync()
        expect(result.encodeMs).toBeGreaterThanOrEqual(0)
        expect(result.applyMs).toBeGreaterThanOrEqual(0)
        expect(typeof result.docSizeBytes).toBe('number')
    })

    it('detectDivergence returns no-change for identical state', async () => {
        await crdtService.initialize()
        const Y = await import('yjs')
        const update = Y.encodeStateAsUpdate(crdtService.getDoc())
        const info = crdtService.detectDivergence(update)
        expect(info.localOnlyChanges).toBe(0)
        expect(info.remoteOnlyChanges).toBe(0)
        expect(info.conflictingKeys).toHaveLength(0)
    })

    it('base64 round-trip produces equivalent data', async () => {
        const { uint8ArrayToBase64, base64ToUint8Array } = await import('./crdtService')
        const original = new Uint8Array([0, 1, 2, 127, 128, 255])
        const encoded = uint8ArrayToBase64(original)
        const decoded = base64ToUint8Array(encoded)
        expect(decoded).toEqual(original)
    })

    it('getStorageUsage returns storage info', async () => {
        await crdtService.initialize()

        const usage = await crdtService.getStorageUsage()
        expect(usage).toBeDefined()
        expect(typeof usage.crdtBytes).toBe('number')
    })

    it('pruneOldHistory does not throw', async () => {
        await crdtService.initialize()
        // Should not throw even on empty doc
        expect(() => crdtService.pruneOldHistory()).not.toThrow()
    })

    it('destroy cleans up and allows re-initialization', async () => {
        await crdtService.initialize()
        expect(crdtService.isInitialized()).toBe(true)

        await crdtService.destroy()
        expect(crdtService.isInitialized()).toBe(false)

        // Can re-initialize
        await crdtService.initialize()
        expect(crdtService.isInitialized()).toBe(true)
    })

    // -- Differential encoding ------------------------------------------------

    describe('differential encoding', () => {
        it('encodeSyncPayload produces full state when no remoteStateVector set', async () => {
            await crdtService.initialize()
            const plantsMap = crdtService.getPlantsMap()
            const Y = await import('yjs')
            const yMap = new Y.Map<unknown>()
            yMap.set('name', 'Plant A')
            plantsMap.set('p-diff-1', yMap as never)

            // No remoteStateVector => full state
            expect(crdtService.getRemoteStateVector()).toBeNull()
            const fullPayload = crdtService.encodeSyncPayload()
            expect(fullPayload.length).toBeGreaterThan(0)
        })

        it('differential payload is smaller than or equal to full payload', async () => {
            await crdtService.initialize()
            const plantsMap = crdtService.getPlantsMap()
            const Y = await import('yjs')

            // Add initial data
            const yMap1 = new Y.Map<unknown>()
            yMap1.set('name', 'Plant Base')
            plantsMap.set('p-base', yMap1 as never)

            // Capture state vector after initial data
            const sv = Y.encodeStateVector(crdtService.getDoc())
            crdtService.setRemoteStateVector(sv)

            // Add a small change
            const yMap2 = new Y.Map<unknown>()
            yMap2.set('name', 'Plant New')
            plantsMap.set('p-new', yMap2 as never)

            // Differential encode (only the new change)
            const diffPayload = crdtService.encodeSyncPayload()

            // Differential should be smaller than or equal to a fresh full encode
            const freshFull = crdtService.encodeFullSyncPayload()
            expect(diffPayload.length).toBeLessThanOrEqual(freshFull.length)
        })

        it('setRemoteStateVector / getRemoteStateVector round-trips', async () => {
            await crdtService.initialize()
            expect(crdtService.getRemoteStateVector()).toBeNull()

            const Y = await import('yjs')
            const sv = Y.encodeStateVector(crdtService.getDoc())
            crdtService.setRemoteStateVector(sv)
            expect(crdtService.getRemoteStateVector()).toEqual(sv)

            crdtService.setRemoteStateVector(null)
            expect(crdtService.getRemoteStateVector()).toBeNull()
        })

        it('destroy resets remoteStateVector to null', async () => {
            await crdtService.initialize()
            const Y = await import('yjs')
            crdtService.setRemoteStateVector(Y.encodeStateVector(crdtService.getDoc()))
            expect(crdtService.getRemoteStateVector()).not.toBeNull()

            await crdtService.destroy()
            // After re-init, should be null
            await crdtService.initialize()
            expect(crdtService.getRemoteStateVector()).toBeNull()
        })
    })
})

// ---------------------------------------------------------------------------
// GH #987: y-indexeddb reports neither a failed open nor an unreadable store, so an
// unbounded `await whenSynced` stopped the whole start on one unreadable database.
// ---------------------------------------------------------------------------
describe('crdtService bounded hydration (GH #987)', () => {
    const neverSettles = (): Promise<unknown> => new Promise<unknown>(() => undefined)

    // Resolves each pending read on demand, newest last, so a test can finish an old one late.
    const pendingReads = (): Array<() => void> => {
        const finishers: Array<() => void> = []
        behavior.whenSynced = () =>
            new Promise<unknown>((resolve) => {
                finishers.push(() => resolve(undefined))
            })
        return finishers
    }

    beforeEach(async () => {
        vi.useFakeTimers()
        // The service is a singleton and destroy() keeps the fallback flag, so run one
        // healthy start (which clears the flag and its diagnostic), release it, and only then
        // zero the counters, so `destroyed` counts just what the test under way does.
        resetBehavior()
        await crdtService.destroy()
        await crdtService.initialize()
        await crdtService.destroy()
        resetBehavior()
    })

    afterEach(async () => {
        await crdtService.destroy()
        vi.useRealTimers()
        resetBehavior()
    })

    it('ends a read that never settles in fallback mode, never as initialized', async () => {
        behavior.whenSynced = neverSettles
        const started = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await started

        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(true)
        expect(crdtService.getInitDiagnostic()).toMatchObject({
            kind: 'timeout',
            phase: 'open',
            errorName: null,
        })
        expect(crdtService.getInitDiagnostic()?.elapsedMs).toBeGreaterThanOrEqual(
            CRDT_HYDRATION_TIMEOUT_MS,
        )
        // No document is exposed, so the bridge cannot seed one and write it over stored data.
        expect(() => crdtService.getDoc()).toThrow('Not initialized')
        expect(behavior.destroyed).toBe(1)
    })

    it('does not give up before the bound', async () => {
        behavior.whenSynced = neverSettles
        let settled = false
        const started = crdtService.initialize().then(() => {
            settled = true
        })

        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS - 1)
        expect(settled).toBe(false)
        await vi.advanceTimersByTimeAsync(1)
        await started
        expect(settled).toBe(true)
    })

    it('reports the read phase when the database opened but never synced', async () => {
        behavior.whenSynced = neverSettles
        behavior.opened = true
        const started = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await started

        expect(crdtService.getInitDiagnostic()).toMatchObject({ kind: 'timeout', phase: 'read' })
    })

    it('fails at once when the open rejects, naming only the error class', async () => {
        behavior.whenSynced = neverSettles
        behavior.open = Promise.reject(
            new Error('UnknownError: could not open "my private plant notes"'),
        )
        await crdtService.initialize() // no timer advance: the rejection ends the wait

        const diagnostic = crdtService.getInitDiagnostic()
        expect(diagnostic).toMatchObject({ kind: 'rejected', phase: 'open', errorName: 'UnknownError' })
        expect(JSON.stringify(diagnostic)).not.toContain('private')
        expect(crdtService.isFallbackMode()).toBe(true)
    })

    it('degrades instead of throwing when whenSynced itself rejects', async () => {
        behavior.whenSynced = () => Promise.reject(new Error('InvalidStateError: closing'))
        await expect(crdtService.initialize()).resolves.toBeUndefined()

        expect(crdtService.getInitDiagnostic()).toMatchObject({
            kind: 'rejected',
            errorName: 'InvalidStateError',
        })
    })

    it('reports an IndexedDB error uncaught during the wait as seen, never as the cause', async () => {
        behavior.whenSynced = neverSettles
        behavior.opened = true
        const started = crdtService.initialize()
        window.dispatchEvent(
            new ErrorEvent('error', { message: 'Uncaught DataCloneError: could not be cloned' }),
        )
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await started

        // A window-global error is not tied to this store, so it is kept apart from errorName.
        expect(crdtService.getInitDiagnostic()).toMatchObject({
            kind: 'timeout',
            phase: 'read',
            errorName: null,
            observedName: 'DataCloneError',
        })
    })

    it('does not report an unrelated uncaught error at all', async () => {
        behavior.whenSynced = neverSettles
        const started = crdtService.initialize()
        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught TypeError: x is not a function' }))
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await started

        expect(crdtService.getInitDiagnostic()).toMatchObject({ errorName: null, observedName: null })
    })

    it('ignores a read that completes after the bound', async () => {
        let finish: () => void = () => undefined
        behavior.whenSynced = () =>
            new Promise<unknown>((resolve) => {
                finish = () => resolve(undefined)
            })
        const started = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await started

        finish()
        await vi.advanceTimersByTimeAsync(0)

        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(true)
        expect(() => crdtService.getDoc()).toThrow('Not initialized')
    })

    it('joins a hydration already in flight instead of opening the store twice', async () => {
        const first = crdtService.initialize()
        const second = crdtService.initialize()
        await Promise.all([first, second])

        expect(behavior.instances).toBe(1)
        expect(crdtService.isInitialized()).toBe(true)
    })

    it('cancels a hydration still waiting when destroy() runs, and a new start is not blocked', async () => {
        behavior.whenSynced = neverSettles
        const cancelled = crdtService.initialize()
        await crdtService.destroy()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await cancelled

        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(false)
        expect(crdtService.getInitDiagnostic()).toBeNull()

        resetBehavior()
        await crdtService.initialize()
        expect(crdtService.isInitialized()).toBe(true)
    })

    it('leaves a restarted session alone when the cancelled read finishes late', async () => {
        const reads = pendingReads()
        const first = crdtService.initialize()
        await crdtService.destroy()
        const second = crdtService.initialize()
        expect(behavior.instances).toBe(2)

        reads[0]?.() // the cancelled start's read completes while the second is still waiting
        await vi.advanceTimersByTimeAsync(0)
        await first

        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(false)
        expect(crdtService.getInitDiagnostic()).toBeNull()
        // The first start's cleanup must not drop the handle of the second one: a third
        // caller still joins it instead of opening the store again.
        const third = crdtService.initialize()
        expect(behavior.instances).toBe(2)

        reads[1]?.()
        await Promise.all([second, third])
        expect(crdtService.isInitialized()).toBe(true)
        expect(crdtService.isFallbackMode()).toBe(false)
    })

    it('leaves a restarted session alone when the timed-out read finishes late', async () => {
        const reads = pendingReads()
        const first = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await first
        const diagnostic = crdtService.getInitDiagnostic()
        expect(diagnostic).toMatchObject({ kind: 'timeout' })

        const second = crdtService.initialize()
        reads[0]?.() // the timed-out start's read completes while the second is still waiting
        await vi.advanceTimersByTimeAsync(0)

        expect(crdtService.isInitialized()).toBe(false)
        expect(crdtService.isFallbackMode()).toBe(true)
        expect(crdtService.getInitDiagnostic()).toEqual(diagnostic)

        reads[1]?.()
        await second
        expect(crdtService.isInitialized()).toBe(true)
        expect(crdtService.isFallbackMode()).toBe(false)
        expect(crdtService.getInitDiagnostic()).toBeNull()
        expect(behavior.instances).toBe(2)
    })

    it('keeps the fallback state and its diagnostic across destroy()', async () => {
        behavior.whenSynced = neverSettles
        const failed = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await failed
        const diagnostic = crdtService.getInitDiagnostic()

        // The erase flow closes the service. If the erase then fails and the app keeps
        // running, the sync service must still see a session that fell back (the LWW path),
        // not an uninitialized one that throws.
        await crdtService.destroy()

        expect(crdtService.isFallbackMode()).toBe(true)
        expect(crdtService.getInitDiagnostic()).toEqual(diagnostic)
        expect(crdtService.isInitialized()).toBe(false)
    })

    it('starts afresh on the next initialize() after a failure and clears the diagnostic', async () => {
        behavior.whenSynced = neverSettles
        const failed = crdtService.initialize()
        await vi.advanceTimersByTimeAsync(CRDT_HYDRATION_TIMEOUT_MS)
        await failed
        expect(crdtService.isFallbackMode()).toBe(true)

        resetBehavior()
        await crdtService.initialize()

        expect(crdtService.isInitialized()).toBe(true)
        expect(crdtService.isFallbackMode()).toBe(false)
        expect(crdtService.getInitDiagnostic()).toBeNull()
    })
})
