import { describe, expect, it } from 'vitest'
import {
    isUnreadableStorageError,
    isUnreadableStoreFailure,
    UnreadableStorageError,
} from './unreadableStorage'

const named = (name: string): Error => {
    const error = new Error('anything')
    error.name = name
    return error
}

describe('isUnreadableStoreFailure', () => {
    it.each(['UnknownError', 'NotReadableError'])('accepts %s', (name) => {
        expect(isUnreadableStoreFailure(named(name))).toBe(true)
    })

    it.each([
        'SecurityError',
        'QuotaExceededError',
        'InvalidStateError',
        'AbortError',
        'VersionError',
        'TypeError',
        'Error',
    ])('refuses %s, which keeps the existing handling', (name) => {
        expect(isUnreadableStoreFailure(named(name))).toBe(false)
    })

    it('reads the class name only, never the message', () => {
        const error = new Error('UnknownError NotReadableError')
        expect(isUnreadableStoreFailure(error)).toBe(false)
    })

    it('accepts a DOMException-shaped object and refuses non-errors', () => {
        expect(isUnreadableStoreFailure({ name: 'UnknownError' })).toBe(true)
        expect(isUnreadableStoreFailure({ name: 42 })).toBe(false)
        expect(isUnreadableStoreFailure(null)).toBe(false)
        expect(isUnreadableStoreFailure(undefined)).toBe(false)
        expect(isUnreadableStoreFailure('UnknownError')).toBe(false)
    })
})

describe('UnreadableStorageError', () => {
    it('carries the store error and is recognised across module copies', () => {
        const cause = named('UnknownError')
        const error = new UnreadableStorageError(cause)

        expect(error.storeError).toBe(cause)
        expect(isUnreadableStorageError(error)).toBe(true)

        const copy = new Error('from another module copy')
        copy.name = 'UnreadableStorageError'
        expect(isUnreadableStorageError(copy)).toBe(true)
        expect(isUnreadableStorageError(named('NewerSnapshotError'))).toBe(false)
        expect(isUnreadableStorageError('UnreadableStorageError')).toBe(false)
    })

    it('says the data is left unchanged and holds no user data', () => {
        const error = new UnreadableStorageError(named('UnknownError'))
        expect(error.message).toMatch(/left unchanged/)
        expect(error.message).not.toMatch(/UnknownError/)
    })
})
