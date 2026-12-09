import { afterEach, describe, expect, it, vi } from 'vitest'
import {
    CRDT_HYDRATION_TIMEOUT_MS,
    CrdtHydrationFailure,
    awaitHydration,
    describeHydrationFailure,
    knownErrorName,
    watchUncaughtErrors,
    type HydratingPersistence,
} from './crdtHydration'
import { LOAD_WAIT_MS } from './desktopStartupReport'

describe('knownErrorName', () => {
    it('reads the class of a DOMException', () => {
        expect(knownErrorName(new DOMException('x', 'DataCloneError'))).toBe('DataCloneError')
    })

    it('recovers the class lib0 leaves only in the message of a wrapped open failure', () => {
        expect(knownErrorName(new Error('UnknownError: The operation failed'))).toBe('UnknownError')
    })

    it('recovers the class from an uncaught-error message', () => {
        expect(knownErrorName('Uncaught InvalidStateError: closing')).toBe('InvalidStateError')
    })

    it('returns null for an error class that is not an IndexedDB one', () => {
        expect(knownErrorName(new TypeError('x'))).toBeNull()
        expect(knownErrorName(new Error('NetworkError: offline'))).toBeNull()
    })

    it('never returns message text', () => {
        const name = knownErrorName(new Error('UnknownError: notes about plant "Northern Lights"'))
        expect(name).toBe('UnknownError')
        expect(name).not.toContain('Northern')
    })

    it('returns null for values that carry no text', () => {
        expect(knownErrorName(undefined)).toBeNull()
        expect(knownErrorName(null)).toBeNull()
        expect(knownErrorName(42)).toBeNull()
        expect(knownErrorName({})).toBeNull()
    })
})

describe('watchUncaughtErrors', () => {
    it('keeps the first known IndexedDB error and stops listening', () => {
        const watch = watchUncaughtErrors()
        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught TypeError: a' }))
        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught DataCloneError: b' }))
        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught UnknownError: c' }))
        expect(watch.stop()).toBe('DataCloneError')

        window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught VersionError: d' }))
        expect(watch.stop()).toBe('DataCloneError')
    })

    it('reads an unhandled rejection reason', () => {
        const watch = watchUncaughtErrors()
        const event = new Event('unhandledrejection')
        Object.defineProperty(event, 'reason', { value: new Error('AbortError: aborted') })
        window.dispatchEvent(event)
        expect(watch.stop()).toBe('AbortError')
    })

    it('returns null when nothing relevant happened', () => {
        expect(watchUncaughtErrors().stop()).toBeNull()
    })
})

describe('awaitHydration', () => {
    afterEach(() => {
        vi.useRealTimers()
    })

    const persistenceOf = (
        whenSynced: Promise<unknown>,
        open?: Promise<unknown>,
    ): HydratingPersistence => ({ whenSynced, _db: open })

    it('resolves when the document synced', async () => {
        await expect(awaitHydration(persistenceOf(Promise.resolve()))).resolves.toBeUndefined()
    })

    it('rejects with a timeout after the bound and not before', async () => {
        vi.useFakeTimers()
        const outcome = awaitHydration(persistenceOf(new Promise(() => undefined)), 100).then(
            () => 'resolved',
            (error: unknown) => error,
        )
        await vi.advanceTimersByTimeAsync(99)
        let early = true
        void outcome.then(() => {
            early = false
        })
        await vi.advanceTimersByTimeAsync(0)
        expect(early).toBe(true)
        await vi.advanceTimersByTimeAsync(1)
        expect(await outcome).toMatchObject({ kind: 'timeout', errorName: null })
    })

    it('rejects as soon as the open fails', async () => {
        const failure = await awaitHydration(
            persistenceOf(new Promise(() => undefined), Promise.reject(new Error('QuotaExceededError: full'))),
        ).catch((error: unknown) => error)
        expect(failure).toBeInstanceOf(CrdtHydrationFailure)
        expect(failure).toMatchObject({ kind: 'rejected', errorName: 'QuotaExceededError' })
    })

    it('has a default bound that is finite and shorter than the report page-load wait', () => {
        expect(CRDT_HYDRATION_TIMEOUT_MS).toBeGreaterThan(0)
        expect(CRDT_HYDRATION_TIMEOUT_MS).toBeLessThan(LOAD_WAIT_MS)
    })
})

describe('describeHydrationFailure', () => {
    it('keeps the failure class apart from an uncaught error seen during the wait', () => {
        // Nothing ties a window-global error to this store, so it never becomes the cause.
        const noName = new CrdtHydrationFailure('timeout', null)
        expect(describeHydrationFailure(noName, undefined, 0, 'DataCloneError', 50)).toEqual({
            kind: 'timeout',
            phase: 'open',
            errorName: null,
            observedName: 'DataCloneError',
            elapsedMs: 50,
        })
        const named = new CrdtHydrationFailure('rejected', 'UnknownError')
        expect(describeHydrationFailure(named, undefined, 0, 'DataCloneError', 5)).toMatchObject({
            errorName: 'UnknownError',
            observedName: 'DataCloneError',
        })
    })

    it('treats an unexpected error as rejected and never reports negative time', () => {
        const diagnostic = describeHydrationFailure(new TypeError('x'), undefined, 100, null, 10)
        expect(diagnostic).toMatchObject({
            kind: 'rejected',
            errorName: null,
            observedName: null,
            elapsedMs: 0,
        })
    })
})
