import { describe, expect, it } from 'vitest'
import { PlantStage } from '@/types'
import type { LegacyPlant } from '@/services/migration/migrationTypes'
import {
    ensureSimulationRootShape,
    patchLegacyPlantShape,
} from '@/services/migration/legacyPlantPatches'
import { getStageVpdTarget, SEED_INITIAL_CLIMATE } from '@/services/simulation/plantStageDetails'

describe('legacyPlantPatches', () => {
    it('ensureSimulationRootShape seeds slots and removes dev multiplier', () => {
        const sim: Record<string, unknown> = { devSpeedMultiplier: 5 }
        ensureSimulationRootShape(sim)
        expect(sim.plantSlots).toEqual([null, null, null])
        expect(sim.devSpeedMultiplier).toBeUndefined()
        expect(sim.selectedPlantId).toBeNull()
    })

    it('patchLegacyPlantShape fills timestamps and terpene profile', () => {
        const plant = { stage: PlantStage.Vegetative } as LegacyPlant
        patchLegacyPlantShape(plant)
        expect(typeof plant.createdAt).toBe('number')
        expect(typeof plant.lastUpdated).toBe('number')
        expect(plant.terpeneProfile).toEqual({})
        expect(plant.mediumType).toBe('Soil')
    })

    it('patchLegacyPlantShape backfills tasks/problems arrays', () => {
        // selectOpenTasksSummary/selectActiveProblemsSummary call .filter()
        // directly on these with no fallback -- a plant missing either
        // crashes every active-plant selector on the next render.
        const plant = { stage: PlantStage.Vegetative } as LegacyPlant
        patchLegacyPlantShape(plant)
        expect(plant.tasks).toEqual([])
        expect(plant.problems).toEqual([])

        const plantWithGarbage = { tasks: 'not-an-array', problems: null } as unknown as LegacyPlant
        patchLegacyPlantShape(plantWithGarbage)
        expect(plantWithGarbage.tasks).toEqual([])
        expect(plantWithGarbage.problems).toEqual([])
    })

    it('seeds missing environment on Seed plants into the shared Seed VPD range', () => {
        const seedWithoutEnv = { stage: PlantStage.Seed } as unknown as LegacyPlant
        patchLegacyPlantShape(seedWithoutEnv)

        const env = seedWithoutEnv.environment as Record<string, number>
        const target = getStageVpdTarget(PlantStage.Seed)
        expect(target).not.toBeNull()
        if (!target) return
        expect(env.internalTemperature).toBe(SEED_INITIAL_CLIMATE.temperature)
        expect(env.internalHumidity).toBe(SEED_INITIAL_CLIMATE.humidity)
        expect(env.vpd).toBeGreaterThanOrEqual(target.min)
        expect(env.vpd).toBeLessThanOrEqual(target.max)
    })

    it('preserves existing Seed and Vegetative climates intact across hydrations', () => {
        const seedAt24_65 = {
            stage: PlantStage.Seed,
            environment: {
                internalTemperature: 24,
                internalHumidity: 65,
                vpd: 1.04,
                co2Level: 400,
            },
        } as unknown as LegacyPlant
        const customSeed = {
            stage: PlantStage.Seed,
            environment: {
                internalTemperature: 25,
                internalHumidity: 70,
                vpd: 0.95,
                co2Level: 400,
            },
        } as unknown as LegacyPlant
        const vegPlant = {
            stage: PlantStage.Vegetative,
            environment: {
                internalTemperature: 24,
                internalHumidity: 65,
                vpd: 1.04,
                co2Level: 400,
            },
        } as unknown as LegacyPlant

        patchLegacyPlantShape(seedAt24_65)
        patchLegacyPlantShape(customSeed)
        patchLegacyPlantShape(vegPlant)

        expect(seedAt24_65.environment).toMatchObject({
            internalTemperature: 24,
            internalHumidity: 65,
            vpd: 1.04,
        })
        expect(customSeed.environment).toMatchObject({
            internalTemperature: 25,
            internalHumidity: 70,
            vpd: 0.95,
        })
        expect(vegPlant.environment).toMatchObject({
            internalTemperature: 24,
            internalHumidity: 65,
            vpd: 1.04,
        })
    })
})
