import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
    AI_HISTORY_CLEAR_PENDING_KEY,
    clearArchivedAiResponsesFromSnapshot,
    clearAiHistoryClearForReset,
    clearPendingAiHistoryClear,
    commitAiHistoryClearOptOutAfterSnapshot,
    getAiHistoryClearMarker,
    getAiHistoryClearPhase,
    getAiHistoryClearRequestRevision,
    getAiHistoryClearWriterId,
    hasNoArchivedAiResponses,
    isAiHistoryClearOptOutForCurrentRequest,
    markAiHistoryClearPending,
    markAiHistoryClearOptOutAfterRequest,
    markAiHistoryRecoveryPending,
} from './aiHistoryRetention'

describe('archive presence checks', () => {
    it('treats empty per-plant Advisor lists as archive-free', () => {
        expect(
            hasNoArchivedAiResponses({
                archivedMentorResponses: [],
                archivedAdvisorResponses: { 'plant-1': [] },
            }),
        ).toBe(true)
    })
})

describe('AI history cleanup retry phases', () => {
    beforeEach(() => localStorage.clear())

    it('does not treat an ambiguous legacy marker as permission to delete archives', () => {
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '1')

        expect(getAiHistoryClearPhase()).toBeNull()
        expect(getAiHistoryClearMarker()).toBeNull()
        expect(localStorage.getItem(AI_HISTORY_CLEAR_PENDING_KEY)).toBeNull()
    })

    it('records recovery-only cleanup without requesting active archive deletion', () => {
        const activeMarker = markAiHistoryClearPending()
        if (activeMarker === null) throw new Error('Expected an active clear marker')

        const recoveryMarker = markAiHistoryRecoveryPending(activeMarker)

        expect(recoveryMarker).toMatch(/^2:/)
        expect(getAiHistoryClearPhase()).toBe('recovery')
    })

    it('does not retire a newer pagehide request when earlier recovery finishes', () => {
        const olderMarker = markAiHistoryClearPending()
        if (olderMarker === null) throw new Error('Expected an active clear marker')
        const recoveryMarker = markAiHistoryRecoveryPending(olderMarker)
        if (recoveryMarker === null) throw new Error('Expected a recovery clear marker')

        const newerMarker = markAiHistoryClearPending()
        if (newerMarker === null) throw new Error('Expected the new exit marker')

        expect(clearPendingAiHistoryClear(recoveryMarker)).toBe(false)
        expect(getAiHistoryClearMarker()).toBe(newerMarker)
        expect(getAiHistoryClearPhase()).toBe('active')
    })

    it('keeps a request created while an earlier request is being retired', () => {
        const olderMarker = markAiHistoryClearPending('older-revision')
        if (olderMarker === null) throw new Error('Expected an active clear marker')
        let newerMarker: string | null = null
        const removeItem = Storage.prototype.removeItem
        const interleavedRemoval = vi
            .spyOn(Storage.prototype, 'removeItem')
            .mockImplementation(function (this: Storage, key: string) {
                if (key === AI_HISTORY_CLEAR_PENDING_KEY && newerMarker === null) {
                    newerMarker = markAiHistoryClearPending('newer-revision')
                }
                removeItem.call(this, key)
            })

        expect(clearPendingAiHistoryClear(olderMarker)).toBe(true)

        expect(newerMarker).not.toBeNull()
        expect(getAiHistoryClearMarker()).toBe(newerMarker)
        interleavedRemoval.mockRestore()
    })

    it('preserves the observed snapshot revision when active cleanup becomes recovery-only', () => {
        const activeMarker = markAiHistoryClearPending('revision-before-exit')
        if (activeMarker === null) throw new Error('Expected an active clear marker')

        const recoveryMarker = markAiHistoryRecoveryPending(activeMarker)

        expect(recoveryMarker).toMatch(/^2:/)
        expect(getAiHistoryClearRequestRevision()).toBe('revision-before-exit')
    })

    it('preserves the tab writer identity across active and recovery marker phases', () => {
        const activeMarker = markAiHistoryClearPending('revision-before-exit', 'closing-tab')
        if (activeMarker === null) throw new Error('Expected an active clear marker')
        expect(getAiHistoryClearWriterId()).toBe('closing-tab')

        expect(markAiHistoryRecoveryPending(activeMarker)).not.toBeNull()
        expect(getAiHistoryClearWriterId()).toBe('closing-tab')
    })

    it('persists an opt-out association only after its request snapshot commits', () => {
        const firstRequest = markAiHistoryClearPending('revision-before-exit')
        if (firstRequest === null) throw new Error('Expected an active clear marker')

        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
        expect(commitAiHistoryClearOptOutAfterSnapshot()).toBe(true)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(true)

        const nextRequest = markAiHistoryClearPending('revision-before-next-exit')
        if (nextRequest === null) throw new Error('Expected a new active clear marker')
        expect(nextRequest).not.toBe(firstRequest)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
    })

    it('clears the opt-out association when its request is completed', () => {
        const marker = markAiHistoryClearPending()
        if (marker === null) throw new Error('Expected an active clear marker')
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        expect(commitAiHistoryClearOptOutAfterSnapshot()).toBe(true)

        expect(clearPendingAiHistoryClear(marker)).toBe(true)
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
    })

    it('clears retry metadata when the user resets all persisted data', () => {
        markAiHistoryClearPending()
        expect(markAiHistoryClearOptOutAfterRequest()).toBe(true)
        expect(commitAiHistoryClearOptOutAfterSnapshot()).toBe(true)

        clearAiHistoryClearForReset()

        expect(getAiHistoryClearMarker()).toBeNull()
        expect(isAiHistoryClearOptOutForCurrentRequest()).toBe(false)
    })

    it('does not report a stuck recovery marker as cleared', () => {
        localStorage.setItem(AI_HISTORY_CLEAR_PENDING_KEY, '2')
        const removeItem = Storage.prototype.removeItem
        const failedRemoval = vi
            .spyOn(Storage.prototype, 'removeItem')
            .mockImplementation(function (this: Storage, key: string) {
                if (key === AI_HISTORY_CLEAR_PENDING_KEY) return
                removeItem.call(this, key)
            })

        expect(clearPendingAiHistoryClear('2')).toBe(false)
        expect(getAiHistoryClearPhase()).toBe('recovery')
        failedRemoval.mockRestore()
    })
})

describe('clear archived AI responses from a saved snapshot', () => {
    it('clears recognized archives while preserving unrelated saved state', () => {
        const original = JSON.stringify({
            version: 5,
            simulation: { selectedPlantId: 'plant-1' },
            archives: {
                archivedMentorResponses: [{ id: 'mentor-1' }],
                archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-1' }] },
                futureArchiveField: 'preserve',
            },
        })

        const result = clearArchivedAiResponsesFromSnapshot(original)

        expect(result.status).toBe('sanitized')
        if (result.status !== 'sanitized') return
        expect(JSON.parse(result.serialized)).toEqual({
            version: 5,
            simulation: { selectedPlantId: 'plant-1' },
            archives: {
                archivedMentorResponses: [],
                archivedAdvisorResponses: {},
                futureArchiveField: 'preserve',
            },
        })
    })

    it('preserves malformed or unrecognized recovery snapshots', () => {
        expect(clearArchivedAiResponsesFromSnapshot('{broken')).toEqual({
            status: 'unrecognized',
        })
        expect(
            clearArchivedAiResponsesFromSnapshot(
                JSON.stringify({ version: 5, archives: { archivedMentorResponses: 'unknown' } }),
            ),
        ).toEqual({ status: 'unrecognized' })
    })

    it('sanitizes a recognized versionless legacy snapshot', () => {
        const result = clearArchivedAiResponsesFromSnapshot(
            JSON.stringify({
                archives: {
                    archivedMentorResponses: [{ id: 'mentor-private' }],
                    archivedAdvisorResponses: { 'plant-1': [{ id: 'advisor-private' }] },
                },
            }),
        )

        expect(result.status).toBe('sanitized')
        if (result.status !== 'sanitized') return
        expect(JSON.parse(result.serialized).archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
        })
    })

    it('clears known Mentor replies when migration repairs a malformed Advisor collection', () => {
        const original = JSON.stringify({
            version: 5,
            archives: {
                archivedMentorResponses: [{ id: 'mentor-private' }],
                archivedAdvisorResponses: null,
                futureArchiveField: 'preserve',
            },
        })

        const result = clearArchivedAiResponsesFromSnapshot(original)

        expect(result.status).toBe('sanitized')
        if (result.status !== 'sanitized') return
        expect(JSON.parse(result.serialized).archives).toEqual({
            archivedMentorResponses: [],
            archivedAdvisorResponses: {},
            futureArchiveField: 'preserve',
        })
    })
})
