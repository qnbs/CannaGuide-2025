import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useAlertsStore } from '@/stores/useAlertsStore'

// Mock AI facade
vi.mock('@/services/aiFacade', () => ({
    getUnaskedPlantAdvice: vi.fn().mockResolvedValue({ content: 'Lower temperature to 25C' }),
}))

// Mock native bridge
vi.mock('@/services/nativeBridgeService', () => ({
    sendNotification: vi.fn().mockResolvedValue(undefined),
}))

// Mock secure random
vi.mock('@/utils/random', () => ({
    secureRandom: () => 0.42,
}))

function createMockStore(
    plant?: Record<string, unknown>,
    extraState: Record<string, unknown> = {},
) {
    const entities = plant ? { [String(plant.id)]: plant } : {}
    const ids = plant ? [String(plant.id)] : []
    return {
        getState: () => ({
            simulation: { plants: { entities, ids } },
            grows: { grows: { entities: {} } },
            ...extraState,
        }),
        subscribe: vi.fn((cb: () => void) => {
            cb()
            return () => undefined
        }),
    }
}

async function evaluatePlantWithCoach(plant?: Record<string, unknown>) {
    const { proactiveCoachService } = await import('@/services/proactiveCoachService')
    const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')
    proactiveCoachService.init(createMockStore(plant) as never)
    await vi.advanceTimersByTimeAsync(2500)
    proactiveCoachService.dispose()
    return freshAlertsStore.getState().alerts
}

describe('proactiveCoachService', () => {
    beforeEach(() => {
        sessionStorage.removeItem('cannaguide_coach_cooldown')
        useAlertsStore.getState().clearAlerts()
        vi.useFakeTimers()
    })

    afterEach(async () => {
        vi.useRealTimers()
        // Reset modules to clear module-level state (cooldownMap, pendingCalls)
        vi.resetModules()
    })

    it('alerts when temperature exceeds threshold', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Hot Plant',
                                environment: {
                                    internalTemperature: 35,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2: 400,
                                    lightIntensityPar: 600,
                                    lightIntensityLux: 30000,
                                    lightHoursPerDay: 18,
                                    lightSpectrumDescription: 'LED',
                                },
                                medium: { type: 'soil', ph: 6.2, ec: 1.5, waterTemperature: 22 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        const alerts = useAlertsStore.getState().alerts
        expect(alerts.length).toBeGreaterThanOrEqual(1)
        expect(alerts[0]!.metric).toBe('temperature')
        expect(alerts[0]!.plantId).toBe('p1')

        proactiveCoachService.dispose()
    })

    it('does not alert when values are within range', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Happy Plant',
                                environment: {
                                    internalTemperature: 24,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2: 400,
                                    lightIntensityPar: 600,
                                    lightIntensityLux: 30000,
                                    lightHoursPerDay: 18,
                                    lightSpectrumDescription: 'LED',
                                },
                                medium: { type: 'soil', ph: 6.2, ec: 1.5, waterTemperature: 22 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        expect(useAlertsStore.getState().alerts).toHaveLength(0)
        proactiveCoachService.dispose()
    })

    it('does not dispatch a proactive OS notification when the app master switch is off', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')
        const { sendNotification } = await import('@/services/nativeBridgeService')
        vi.mocked(sendNotification).mockClear()

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Hot Plant',
                                environment: {
                                    internalTemperature: 35,
                                    internalHumidity: 55,
                                    vpd: 1,
                                },
                                medium: { ph: 6.2, ec: 1.5 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
                settings: {
                    settings: {
                        notifications: {
                            enabled: false,
                            userOptedIn: true,
                            problemDetected: true,
                        },
                    },
                },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        expect(freshAlertsStore.getState().alerts).toHaveLength(1)
        expect(sendNotification).not.toHaveBeenCalled()
        proactiveCoachService.dispose()
    })

    it('prevents double init', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const subscribeFn = vi.fn(() => () => undefined)
        const mockStore = {
            getState: () => ({
                simulation: { plants: { entities: {}, ids: [] } },
            }),
            subscribe: subscribeFn,
        }

        proactiveCoachService.init(mockStore as never)
        proactiveCoachService.init(mockStore as never)

        expect(subscribeFn).toHaveBeenCalledTimes(1)
        proactiveCoachService.dispose()
    })

    it('dispose unsubscribes from store', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const unsubFn = vi.fn()
        const mockStore = {
            getState: () => ({
                simulation: { plants: { entities: {}, ids: [] } },
            }),
            subscribe: vi.fn(() => unsubFn),
        }

        proactiveCoachService.init(mockStore as never)
        proactiveCoachService.dispose()

        expect(unsubFn).toHaveBeenCalled()
    })

    it('handles empty plant list without errors', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const mockStore = {
            getState: () => ({
                simulation: { plants: { entities: {}, ids: [] } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        expect(useAlertsStore.getState().alerts).toHaveLength(0)
        proactiveCoachService.dispose()
    })

    it('cooldown prevents duplicate alerts for same metric within 2 hours', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        let callCount = 0
        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Hot Plant',
                                environment: {
                                    internalTemperature: 35,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                // Call subscriber twice to trigger two evaluations
                cb()
                callCount++
                if (callCount < 2) {
                    setTimeout(() => cb(), 3000)
                }
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)

        // First evaluation - should generate alert
        await vi.advanceTimersByTimeAsync(2500)
        const firstAlertCount = useAlertsStore.getState().alerts.length

        // Second evaluation (3s later, still within 2h cooldown) - should NOT add another
        await vi.advanceTimersByTimeAsync(3500)
        const secondAlertCount = useAlertsStore.getState().alerts.length

        // Cooldown should prevent duplicate temperature alert for same plant
        expect(secondAlertCount).toBe(firstAlertCount)

        proactiveCoachService.dispose()
    })

    it('detects humidity breach', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Humid Plant',
                                environment: {
                                    internalTemperature: 24,
                                    internalHumidity: 90,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        const alerts = freshAlertsStore.getState().alerts
        expect(alerts.length).toBeGreaterThanOrEqual(1)
        expect(alerts.some((a) => a.metric === 'humidity')).toBe(true)

        proactiveCoachService.dispose()
    })

    it('detects VPD breach', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'VPD Plant',
                                environment: {
                                    internalTemperature: 24,
                                    internalHumidity: 55,
                                    vpd: 2.5,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        const alerts = freshAlertsStore.getState().alerts
        expect(alerts.some((a) => a.metric === 'vpd')).toBe(true)

        proactiveCoachService.dispose()
    })

    it('detects pH breach', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Acidic Plant',
                                environment: {
                                    internalTemperature: 24,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 3.5, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        const alerts = freshAlertsStore.getState().alerts
        expect(alerts.some((a) => a.metric === 'ph')).toBe(true)

        proactiveCoachService.dispose()
    })

    it('detects EC breach', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Salty Plant',
                                environment: {
                                    internalTemperature: 24,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 5.0, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        const alerts = freshAlertsStore.getState().alerts
        expect(alerts.some((a) => a.metric === 'ec')).toBe(true)

        proactiveCoachService.dispose()
    })

    it('handles plants with missing grows gracefully', async () => {
        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Orphan Plant',
                                growId: 'nonexistent-grow',
                                environment: {
                                    internalTemperature: 35,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        // Should not throw with a missing grow entity
        proactiveCoachService.init(mockStore as never)
        await vi.advanceTimersByTimeAsync(2500)

        proactiveCoachService.dispose()
    })

    it('handles AI advice failure gracefully', async () => {
        // Override the aiFacade mock for this test
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        vi.mocked(getUnaskedPlantAdvice).mockRejectedValueOnce(new Error('AI unavailable'))

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')

        const mockStore = {
            getState: () => ({
                simulation: {
                    plants: {
                        entities: {
                            p1: {
                                id: 'p1',
                                name: 'Error Plant',
                                environment: {
                                    internalTemperature: 35,
                                    internalHumidity: 55,
                                    vpd: 1.0,
                                    co2Level: 400,
                                },
                                medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                            },
                        },
                        ids: ['p1'],
                    },
                },
                grows: { grows: { entities: {} } },
            }),
            subscribe: vi.fn((cb: () => void) => {
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(mockStore as never)
        // Should not throw even when AI fails
        await vi.advanceTimersByTimeAsync(2500)

        proactiveCoachService.dispose()
    })

    it('causes no warning for a newly created plant with the default setup', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        vi.mocked(getUnaskedPlantAdvice).mockClear()
        const { plantSimulationService } = await import('@/services/plantSimulationService')
        const { PlantStage, StrainType } = await import('@/types')

        const newPlant = plantSimulationService.createPlant(
            {
                id: 'nl-default',
                name: 'Northern Lights',
                type: StrainType.Indica,
                floweringType: 'Photoperiod',
                thc: 18,
                cbd: 0.5,
                floweringTime: 8,
                agronomic: { difficulty: 'Easy', yield: 'Medium', height: 'Short' },
            } as never,
            {
                lightType: 'LED',
                lightWattage: 300,
                lightHours: 18,
                ventilation: 'medium',
                hasCirculationFan: true,
                potSize: 11,
                potType: 'Fabric',
                medium: 'Soil',
                dynamicLighting: false,
            },
            'Northern Lights #1',
        )

        expect(newPlant.stage).toBe(PlantStage.Seed)
        const alerts = await evaluatePlantWithCoach(newPlant as unknown as Record<string, unknown>)

        expect(alerts).toHaveLength(0)
        expect(getUnaskedPlantAdvice).not.toHaveBeenCalled()
    })

    it('batches two simultaneous breaches into one AI request and one combined alert', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        vi.mocked(getUnaskedPlantAdvice).mockClear()

        const alerts = await evaluatePlantWithCoach({
            id: 'p1',
            name: 'Stressed Plant',
            environment: {
                internalTemperature: 35,
                internalHumidity: 90,
                vpd: 1.0,
                co2Level: 400,
            },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        })

        expect(getUnaskedPlantAdvice).toHaveBeenCalledTimes(1)
        expect(alerts).toHaveLength(1)
        expect(alerts[0]?.breaches).toEqual([
            { metric: 'temperature', value: 35 },
            { metric: 'humidity', value: 90 },
        ])
    })

    it('does not lock out retries for 2 hours when AI advice fails or returns empty', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const adviceMock = vi.mocked(getUnaskedPlantAdvice)
        adviceMock
            .mockClear()
            .mockRejectedValueOnce(new Error('temporary error'))
            .mockResolvedValueOnce({ content: '   ' } as never)
            .mockResolvedValueOnce({ content: 'Cool the tent down.' } as never)

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        let notifyStore: (() => void) | undefined
        const hotPlant = {
            id: 'p-retry',
            name: 'Retry Plant',
            environment: { internalTemperature: 35, internalHumidity: 55, vpd: 1.0, co2Level: 400 },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        }
        const store = {
            ...createMockStore(hotPlant),
            subscribe: vi.fn((cb: () => void) => {
                notifyStore = cb
                cb()
                return () => undefined
            }),
        }

        proactiveCoachService.init(store as never)

        // 1st attempt rejects -> no alert, no cooldown
        await vi.advanceTimersByTimeAsync(2500)
        expect(freshAlertsStore.getState().alerts).toHaveLength(0)

        // 2nd attempt returns blank advice -> still no alert, no cooldown
        notifyStore?.()
        await vi.advanceTimersByTimeAsync(2500)
        expect(freshAlertsStore.getState().alerts).toHaveLength(0)

        // 3rd attempt succeeds immediately without waiting 2 hours
        notifyStore?.()
        await vi.advanceTimersByTimeAsync(2500)
        expect(freshAlertsStore.getState().alerts).toHaveLength(1)
        expect(adviceMock).toHaveBeenCalledTimes(3)

        proactiveCoachService.dispose()
    })

    it('localizes combined notification titles using the active locale', async () => {
        const { changeAppLanguage, i18nInstance, i18nPromise } = await import('@/i18n')
        await i18nPromise
        const { sendNotification } = await import('@/services/nativeBridgeService')
        const notifyMock = vi.mocked(sendNotification)
        notifyMock.mockClear()

        const previousLang = i18nInstance.language === 'de' ? 'de' : 'en'
        await changeAppLanguage('de')
        try {
            const { proactiveCoachService } = await import('@/services/proactiveCoachService')
            const store = createMockStore(
                {
                    id: 'p-i18n',
                    name: 'Alpen Haze',
                    environment: {
                        internalTemperature: 35,
                        internalHumidity: 90,
                        vpd: 1.0,
                        co2Level: 400,
                    },
                    medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                },
                {
                    settings: {
                        settings: {
                            notifications: {
                                enabled: true,
                                userOptedIn: true,
                                problemDetected: true,
                            },
                        },
                    },
                },
            )

            proactiveCoachService.init(store as never)
            await vi.advanceTimersByTimeAsync(2500)
            proactiveCoachService.dispose()

            expect(notifyMock).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: 'Alpen Haze: Temp, Feuchtigkeit kritisch',
                }),
                expect.any(Function),
            )
        } finally {
            await changeAppLanguage(previousLang)
        }
    })

    it('prevents a stale pre-dispose request from clearing a newer in-flight lock or recording alerts', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const adviceMock = vi.mocked(getUnaskedPlantAdvice)
        let resolveFirst: ((value: { content: string }) => void) | undefined
        let resolveSecond: ((value: { content: string }) => void) | undefined

        adviceMock
            .mockClear()
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveFirst = resolve as (value: { content: string }) => void
                    }) as never,
            )
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveSecond = resolve as (value: { content: string }) => void
                    }) as never,
            )

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const hotPlant = {
            id: 'p-gen',
            name: 'Gen Plant',
            environment: { internalTemperature: 35, internalHumidity: 55, vpd: 1.0, co2Level: 400 },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        }
        let notifyStore: (() => void) | undefined
        const makeStore = () => ({
            ...createMockStore(hotPlant),
            subscribe: vi.fn((cb: () => void) => {
                notifyStore = cb
                cb()
                return () => undefined
            }),
        })

        // Generation 1 starts request A
        proactiveCoachService.init(makeStore() as never)
        await vi.advanceTimersByTimeAsync(2500)
        expect(adviceMock).toHaveBeenCalledTimes(1)

        // dispose() advances generation; Generation 2 starts request B
        proactiveCoachService.dispose()
        proactiveCoachService.init(makeStore() as never)
        await vi.advanceTimersByTimeAsync(2500)
        expect(adviceMock).toHaveBeenCalledTimes(2)

        // Stale request A settles with nonempty advice -> must NOT release B's lock or record an alert
        resolveFirst?.({ content: 'Stale pre-dispose advice' })
        await vi.advanceTimersByTimeAsync(0)
        expect(freshAlertsStore.getState().alerts).toHaveLength(0)

        // Trigger another store update while B is still in-flight -> must NOT start request C
        notifyStore?.()
        await vi.advanceTimersByTimeAsync(2500)
        expect(adviceMock).toHaveBeenCalledTimes(2)

        // Request B settles -> creates exactly one alert
        resolveSecond?.({ content: 'Fresh advice' })
        await vi.advanceTimersByTimeAsync(0)
        expect(freshAlertsStore.getState().alerts).toHaveLength(1)

        proactiveCoachService.dispose()
    })

    it('cancels a pending debounce timer on dispose()', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const adviceMock = vi.mocked(getUnaskedPlantAdvice)
        adviceMock.mockClear()

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const hotPlant = {
            id: 'p-timer',
            name: 'Timer Plant',
            environment: { internalTemperature: 35, internalHumidity: 55, vpd: 1.0, co2Level: 400 },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        }

        proactiveCoachService.init(createMockStore(hotPlant) as never)
        // Dispose before the 2s debounce fires
        await vi.advanceTimersByTimeAsync(1000)
        proactiveCoachService.dispose()

        // Advance well past the debounce window -> no AI call and no alert
        await vi.advanceTimersByTimeAsync(5000)
        expect(adviceMock).not.toHaveBeenCalled()
        expect(freshAlertsStore.getState().alerts).toHaveLength(0)
    })

    const stalePlantCases: Array<
        [string, (entities: Record<string, Record<string, unknown>>, dryingStage: string) => void]
    > = [
        [
            'deleted',
            (entities) => {
                delete entities.pStale
            },
        ],
        [
            'moved to Drying',
            (entities, dryingStage) => {
                entities.pStale = { ...entities.pStale, stage: dryingStage }
            },
        ],
        [
            'recovered into safe range',
            (entities) => {
                entities.pStale = {
                    ...entities.pStale,
                    environment: {
                        internalTemperature: 24,
                        internalHumidity: 55,
                        vpd: 1.0,
                        co2Level: 400,
                    },
                }
            },
        ],
        [
            'flipped to opposite breach direction',
            (entities) => {
                entities.pStale = {
                    ...entities.pStale,
                    environment: {
                        internalTemperature: 5,
                        internalHumidity: 55,
                        vpd: 1.0,
                        co2Level: 400,
                    },
                }
            },
        ],
    ]

    it.each(stalePlantCases)(
        'drops stale in-flight advice when the plant is %s before settlement',
        async (_label, mutate) => {
            const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
            const { sendNotification } = await import('@/services/nativeBridgeService')
            const { PlantStage } = await import('@/types')
            const adviceMock = vi.mocked(getUnaskedPlantAdvice)
            const notifyMock = vi.mocked(sendNotification)
            notifyMock.mockClear()

            let resolveAdvice: ((v: { content: string }) => void) | undefined
            adviceMock.mockClear().mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveAdvice = resolve as (v: { content: string }) => void
                    }) as never,
            )

            const { proactiveCoachService } = await import('@/services/proactiveCoachService')
            const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

            const entities: Record<string, Record<string, unknown>> = {
                pStale: {
                    id: 'pStale',
                    name: 'Stale Plant',
                    stage: PlantStage.Vegetative,
                    growId: 'g1',
                    environment: {
                        internalTemperature: 35,
                        internalHumidity: 55,
                        vpd: 1.0,
                        co2Level: 400,
                    },
                    medium: { ph: 6.2, ec: 1.5, moisture: 60 },
                },
            }
            const store = {
                getState: () => ({
                    simulation: { plants: { entities, ids: Object.keys(entities) } },
                    grows: { grows: { entities: {} } },
                    settings: {
                        settings: {
                            notifications: {
                                enabled: true,
                                userOptedIn: true,
                                problemDetected: true,
                            },
                        },
                    },
                }),
                subscribe: vi.fn((cb: () => void) => {
                    cb()
                    return () => undefined
                }),
            }

            proactiveCoachService.init(store as never)
            await vi.advanceTimersByTimeAsync(2500)
            expect(adviceMock).toHaveBeenCalledTimes(1)

            mutate(entities, PlantStage.Drying)
            resolveAdvice?.({ content: 'Stale advice' })
            await vi.advanceTimersByTimeAsync(0)

            expect(freshAlertsStore.getState().alerts).toHaveLength(0)
            expect(notifyMock).not.toHaveBeenCalled()
            proactiveCoachService.dispose()
        },
    )

    it('respects revoked notification consent that changes while AI advice is in-flight', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const { sendNotification } = await import('@/services/nativeBridgeService')
        const adviceMock = vi.mocked(getUnaskedPlantAdvice)
        const notifyMock = vi.mocked(sendNotification)
        notifyMock.mockClear()

        let resolveAdvice: ((v: { content: string }) => void) | undefined
        adviceMock.mockClear().mockImplementationOnce(
            () =>
                new Promise((resolve) => {
                    resolveAdvice = resolve as (v: { content: string }) => void
                }) as never,
        )

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const notifications = { enabled: true, userOptedIn: true, problemDetected: true }
        const hotPlant = {
            id: 'p-consent',
            name: 'Consent Plant',
            environment: { internalTemperature: 35, internalHumidity: 55, vpd: 1.0, co2Level: 400 },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        }
        const store = createMockStore(hotPlant, { settings: { settings: { notifications } } })

        proactiveCoachService.init(store as never)
        await vi.advanceTimersByTimeAsync(2500)

        // Revoke consent before advice arrives
        notifications.userOptedIn = false
        resolveAdvice?.({ content: 'Lower tent temperature.' })
        await vi.advanceTimersByTimeAsync(0)

        expect(freshAlertsStore.getState().alerts).toHaveLength(1)
        expect(notifyMock).not.toHaveBeenCalled()

        proactiveCoachService.dispose()
    })

    it('records and cools down only still-active breaches after partial recovery in-flight', async () => {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const { PlantStage } = await import('@/types')
        const adviceMock = vi.mocked(getUnaskedPlantAdvice)

        let resolveFirst: (v: { content: string }) => void = () => undefined
        adviceMock
            .mockClear()
            .mockImplementationOnce(
                () =>
                    new Promise((resolve) => {
                        resolveFirst = resolve as (v: { content: string }) => void
                    }) as never,
            )
            .mockResolvedValueOnce({ content: 'Reduce humidity now.' } as never)

        const { proactiveCoachService } = await import('@/services/proactiveCoachService')
        const { useAlertsStore: freshAlertsStore } = await import('@/stores/useAlertsStore')

        const plantState = {
            id: 'p-partial',
            name: 'Partial Plant',
            stage: PlantStage.Vegetative,
            growId: 'g1',
            environment: { internalTemperature: 35, internalHumidity: 85, vpd: 1.0, co2Level: 400 },
            medium: { ph: 6.2, ec: 1.5, moisture: 60 },
        }
        let notifyStore: () => void = () => undefined
        const store = {
            getState: () => ({
                simulation: {
                    plants: { entities: { 'p-partial': plantState }, ids: ['p-partial'] },
                },
                grows: { grows: { entities: {} } },
                settings: { settings: {} },
            }),
            subscribe: vi.fn((cb: () => void) => {
                notifyStore = cb
                cb()
                return () => undefined
            }),
        }

        const alertMetricsAt = (index: number): string[] =>
            freshAlertsStore.getState().alerts[index]?.breaches?.map((b) => b.metric) ?? []

        proactiveCoachService.init(store as never)
        await vi.advanceTimersByTimeAsync(2500)
        expect(adviceMock).toHaveBeenCalledTimes(1)

        // Humidity recovers while temperature stays critical
        plantState.environment = { ...plantState.environment, internalHumidity: 55 }
        resolveFirst({ content: 'Lower tent temperature.' })
        await vi.advanceTimersByTimeAsync(0)
        expect(alertMetricsAt(0)).toEqual(['temperature'])

        // A renewed humidity spike must NOT be suppressed by a stale 2h cooldown
        // while temperature remains cooled down
        plantState.environment = { ...plantState.environment, internalHumidity: 85 }
        notifyStore()
        await vi.advanceTimersByTimeAsync(2500)
        await vi.advanceTimersByTimeAsync(0)
        expect(adviceMock).toHaveBeenCalledTimes(2)
        const alerts = freshAlertsStore.getState().alerts
        expect(alerts).toHaveLength(2)
        expect(alertMetricsAt(1)).toEqual(['humidity'])
        expect(alerts[1]?.aiAdvice).toBe('Reduce humidity now.')

        proactiveCoachService.dispose()
    })
})
