// GH #713: a confirmed "Water All" must not reach plants the question did not count.
import { describe, expect, it, vi } from 'vitest'
import type { AppDispatch, RootState } from '@/stores/store'
import { waterAllPlants } from './simulationThunks'

type Thunk = (dispatch: unknown, getState: () => RootState, extra: undefined) => unknown

const getState = () => ({ simulation: { plants: { ids: ['a', 'b'] } } }) as unknown as RootState

/** The plants that got a watering action, read from each action's pending argument. */
const watered = async (confirmed: readonly string[] | undefined): Promise<string[]> => {
    const ids: string[] = []
    const record = vi.fn((action: { type: string; meta?: { arg?: { plantId?: string } } }) => {
        const plantId = action.meta?.arg?.plantId
        if (plantId && action.type.endsWith('/pending')) ids.push(plantId)
    })
    const dispatch = vi.fn((action: unknown) => {
        // Each plant is watered by its own thunk; its first action names the plant.
        if (typeof action === 'function') void (action as Thunk)(record, getState, undefined)
    })
    await waterAllPlants(confirmed)(dispatch as unknown as AppDispatch, getState, undefined)
    return ids
}

describe('waterAllPlants', () => {
    it('waters every plant when nothing was confirmed beforehand', async () => {
        await expect(watered(undefined)).resolves.toEqual(['a', 'b'])
    })

    it('waters only confirmed plants that still exist', async () => {
        await expect(watered(['a', 'removed'])).resolves.toEqual(['a'])
    })

    it('waters nothing when no plant was confirmed', async () => {
        await expect(watered([])).resolves.toEqual([])
    })
})
