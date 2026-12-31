import { type Plant, PlantStage } from '@/types'

/**
 * What stands on one slot. `hidden` is a harvested plant the grower chose not to see;
 * `unresolved` is a slot that names a plant the app does not have.
 */
export type RoomSlot =
    | { index: number; state: 'free'; plant: null; plantId: null }
    | { index: number; state: 'assigned'; plant: Plant; plantId: string }
    | { index: number; state: 'hidden' | 'unresolved'; plant: null; plantId: string }

const HIDDEN_ARCHIVED_STAGES = new Set<PlantStage>([
    PlantStage.Harvest,
    PlantStage.Drying,
    PlantStage.Curing,
    PlantStage.Finished,
])

/**
 * The one reading of the slots for the cards and the room. The position in the result is the
 * position of the slot: a free or hidden slot keeps its place, so nothing moves up.
 */
export const readRoomSlots = (
    slots: readonly (string | null)[],
    plants: Readonly<Record<string, Plant | undefined>>,
    showArchived: boolean,
): RoomSlot[] =>
    slots.map((plantId, index) => {
        if (plantId === null) return { index, state: 'free', plant: null, plantId }
        const plant = plants[plantId]
        if (!plant) return { index, state: 'unresolved', plant: null, plantId }
        if (!showArchived && HIDDEN_ARCHIVED_STAGES.has(plant.stage))
            return { index, state: 'hidden', plant: null, plantId }
        return { index, state: 'assigned', plant, plantId }
    })
