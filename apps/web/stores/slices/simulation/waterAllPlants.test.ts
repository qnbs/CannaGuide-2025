// GH #713: a confirmed "Water All" must not reach plants the question did not count.
import { describe, expect, it, vi } from 'vitest'
import type { AppDispatch, RootState } from '@/stores/store'
import { waterAllPlants } from './simulationThunks'

const watered = async (confirmed: readonly string[] | undefined): Promise<number> => {
    const dispatch = vi.fn()
    const getState = () => ({ simulation: { plants: { ids: ['a', 'b'] } } }) as unknown as RootState
    await waterAllPlants(confirmed)(dispatch as unknown as AppDispatch, getState, undefined)
    // Each plant is watered by its own thunk, which is the only function dispatched.
    return dispatch.mock.calls.filter(([action]) => typeof action === 'function').length
}

describe('waterAllPlants', () => {
    it('waters every plant when nothing was confirmed beforehand', async () => {
        await expect(watered(undefined)).resolves.toBe(2)
    })

    it('waters only confirmed plants that still exist', async () => {
        await expect(watered(['a', 'removed'])).resolves.toBe(1)
    })
})
