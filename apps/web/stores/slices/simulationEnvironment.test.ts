import { configureStore } from '@reduxjs/toolkit'
import { describe, expect, it, vi } from 'vitest'
import { plantSimulationService } from '@/services/plantSimulationService'
import simulationReducer, {
    addPlant,
    copyGrowEnvironment,
    processPostHarvest,
    setGlobalEnvironment,
    setGrowEnvironment,
    updatePlant,
} from '@/stores/slices/simulationSlice'
import { type GrowSetup, PlantStage, type Strain, StrainType } from '@/types'

const STRAIN: Strain = {
    id: 'strain',
    name: 'Strain',
    type: StrainType.Hybrid,
    thc: 20,
    cbd: 1,
    floweringTime: 56,
    floweringType: 'Photoperiod',
    agronomic: { difficulty: 'Medium', yield: 'Medium', height: 'Medium' },
    geneticModifiers: {
        pestResistance: 1,
        nutrientUptakeRate: 1,
        stressTolerance: 1,
        rue: 1,
        vpdTolerance: { min: 0.8, max: 1.6 },
        transpirationFactor: 1,
        stomataSensitivity: 1,
    },
}

const SETUP: GrowSetup = {
    lightType: 'LED',
    lightWattage: 300,
    lightHours: 18,
    ventilation: 'medium',
    hasCirculationFan: true,
    potSize: 11,
    potType: 'Fabric',
    medium: 'Soil',
    dynamicLighting: false,
}

/** The real reducer: a plant inside it is an Immer draft, which cannot be cloned as it is. */
const storeWith = (...growIds: string[]) => {
    const store = configureStore({ reducer: { simulation: simulationReducer } })
    growIds.forEach((growId, slotIndex) => {
        const plant = plantSimulationService.createPlant(STRAIN, SETUP, 'Plant')
        store.dispatch(addPlant({ plant: { ...plant, id: `p${slotIndex}`, growId }, slotIndex }))
    })
    const plant = (id: string) => {
        const found = store.getState().simulation.plants.entities[id]
        if (!found) throw new Error(`no plant ${id}`)
        return found
    }
    return { store, plant }
}

const HOT_AND_DRY = { temperature: 31, humidity: 35, ph: 6.4 }

describe('climate and post-harvest actions of the simulation', () => {
    it('sets the climate of every plant and works out its VPD again', () => {
        const { store, plant } = storeWith('a', 'b')
        const before = plant('p0').environment.vpd
        store.dispatch(setGlobalEnvironment(HOT_AND_DRY))
        for (const id of ['p0', 'p1']) {
            expect(plant(id).environment.internalTemperature).toBe(31)
            expect(plant(id).environment.internalHumidity).toBe(35)
            expect(plant(id).environment.vpd).toBeGreaterThan(before)
            expect(plant(id).medium.ph).toBe(6.4)
        }
    })

    it('keeps the records and does not copy them to work out the climate', () => {
        const { store, plant } = storeWith('a')
        const records = { journal: plant('p0').journal, history: plant('p0').history }
        const clone = vi.spyOn(plantSimulationService, 'clonePlant')
        store.dispatch(setGlobalEnvironment(HOT_AND_DRY))
        expect(clone.mock.calls.map(([copied]) => copied.history)).toEqual([[]])
        expect(plant('p0').journal).toBe(records.journal)
        expect(plant('p0').history).toBe(records.history)
        clone.mockRestore()
    })

    it('sets the climate of one grow and leaves the other alone', () => {
        const { store, plant } = storeWith('a', 'b')
        const other = plant('p1')
        store.dispatch(setGrowEnvironment({ growId: 'a', ...HOT_AND_DRY }))
        expect(plant('p0').environment.internalTemperature).toBe(31)
        expect(plant('p1')).toBe(other)
    })

    it('copies the climate of one grow to another', () => {
        const { store, plant } = storeWith('a', 'b')
        store.dispatch(setGrowEnvironment({ growId: 'a', ...HOT_AND_DRY }))
        store.dispatch(copyGrowEnvironment({ fromGrowId: 'a', toGrowId: 'b' }))
        expect(plant('p1').environment).toEqual(plant('p0').environment)
        expect(plant('p1').environment).not.toBe(plant('p0').environment)
        expect(plant('p1').medium.ph).toBe(6.4)
    })

    it.each([
        ['dry', PlantStage.Drying],
        ['burp', PlantStage.Curing],
        ['cure', PlantStage.Curing],
    ] as const)('takes a harvested plant one step further: %s', (action, stage) => {
        const { store, plant } = storeWith('a')
        const harvestData = {
            wetWeight: 400,
            dryWeight: 0,
            currentDryDay: 0,
            currentCureDay: 0,
            lastBurpDay: 0,
            jarHumidity: 70,
            chlorophyllPercent: 100,
            terpeneRetentionPercent: 100,
            moldRiskPercent: 0,
            finalQuality: 0,
            cannabinoidProfile: { thc: 0, cbn: 0 },
            terpeneProfile: {},
        }
        store.dispatch(updatePlant({ id: 'p0', changes: { stage, harvestData } }))
        const before = plant('p0')
        store.dispatch(processPostHarvest({ plantId: 'p0', action }))
        expect(plant('p0').harvestData).not.toEqual(before.harvestData)
        expect(plant('p0').journal.length).toBeGreaterThanOrEqual(before.journal.length)
    })
})
