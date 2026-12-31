import { describe, expect, it } from 'vitest'
import { type Plant, PlantStage } from '@/types'
import { readRoomSlots } from './roomSlots'

const plant = (id: string, stage: PlantStage): Plant =>
    ({ id, stage, name: 'Same Name' }) as Partial<Plant> as Plant

const PLANTS = {
    one: plant('one', PlantStage.Vegetative),
    dried: plant('dried', PlantStage.Drying),
}

describe('readRoomSlots', () => {
    it('keeps every slot at its place and says what stands there', () => {
        const slots = readRoomSlots(['dried', null, 'one', 'gone'], PLANTS, false)
        expect(slots.map(({ index, state, plantId }) => [index, state, plantId])).toEqual([
            [0, 'hidden', 'dried'],
            [1, 'free', null],
            [2, 'assigned', 'one'],
            [3, 'unresolved', 'gone'],
        ])
    })

    it('gives the plant only when it may be shown', () => {
        expect(readRoomSlots(['dried'], PLANTS, false)[0]?.plant).toBeNull()
        expect(readRoomSlots(['dried'], PLANTS, true)[0]?.plant).toBe(PLANTS.dried)
    })
})
