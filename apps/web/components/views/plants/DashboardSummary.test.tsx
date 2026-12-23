import { act, render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DashboardSummary } from './DashboardSummary'
import * as reduxHooks from '@/stores/store'
import { useUIStore } from '@/stores/useUIStore'
import { CommandConfirmation } from '@/components/common/CommandConfirmation'
import { RootState } from '@/stores/store'
import { Plant } from '@/types'
import { selectGardenHealthMetrics } from '@/stores/selectors'
import { plantSimulationService } from '@/services/plantSimulationService'

// Mock the hooks from the store
vi.mock('@/stores/store', async (importOriginal) => {
    const actual = (await importOriginal()) as Record<string, unknown>
    return {
        ...actual,
        useAppDispatch: vi.fn(),
        useAppSelector: vi.fn(),
    }
})

// Mock i18n
vi.mock('react-i18next', async (importOriginal) => {
    const actual = await importOriginal<typeof import('react-i18next')>()
    return {
        ...actual,
        useTranslation: () => ({ t: (key: string) => key }),
    }
})

vi.mock('@/stores/api', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/stores/api')>()
    return {
        ...actual,
        useGetGardenStatusSummaryMutation: () => [
            vi.fn(),
            { data: null, isLoading: false, error: null, reset: vi.fn() },
        ],
    }
})

vi.mock('@/services/strainService', () => ({
    strainService: {
        getAllStrains: vi.fn().mockResolvedValue([
            {
                id: 'acdc',
                name: 'ACDC',
                type: 'Hybrid',
                thc: 1,
                cbd: 20,
                floweringTime: 9,
                agronomic: {},
                geneticModifiers: {},
            },
        ]),
    },
}))

const mockDispatch = vi.fn()
const mockUseAppSelector = vi.spyOn(reduxHooks, 'useAppSelector')

const createMockState = (overrides?: Partial<RootState>): RootState => {
    const baseState = {
        simulation: {
            plantSlots: ['p1', null, null],
            plants: {
                ids: ['p1'],
                entities: {
                    p1: {
                        id: 'p1',
                        name: 'Plant 1',
                        health: 90,
                        environment: { internalTemperature: 25, internalHumidity: 60, vpd: 1.1 },
                    },
                },
            },
        },
        settings: {
            settings: {
                general: {
                    language: 'en',
                },
                simulation: {
                    leafTemperatureOffset: -2,
                    altitudeM: 0,
                },
            },
        },
    } as unknown as RootState

    return {
        ...baseState,
        ...overrides,
    }
}

describe('DashboardSummary', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.spyOn(reduxHooks, 'useAppDispatch').mockReturnValue(mockDispatch)
    })

    it('renders stats correctly with active plants', () => {
        const state = createMockState()
        mockUseAppSelector.mockImplementation((selector: (state: RootState) => unknown) =>
            selector(state),
        )

        render(<DashboardSummary />)

        expect(screen.getByText('90%')).toBeInTheDocument()
        expect(screen.getByText('1')).toBeInTheDocument()
        expect(screen.getByText('25.0°')).toBeInTheDocument()
        expect(screen.getByText('60.0%')).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'plantsView.summary.waterAll' }),
        ).not.toBeDisabled()
    })

    it('renders correctly with no active plants and disables button', () => {
        const state = createMockState({
            simulation: {
                plantSlots: [null, null, null],
                plants: { ids: [], entities: {} },
            } as unknown as RootState['simulation'],
        })
        mockUseAppSelector.mockImplementation((selector: (state: RootState) => unknown) =>
            selector(state),
        )

        render(<DashboardSummary />)

        expect(screen.getByText('100%')).toBeInTheDocument()
        expect(screen.getByText('0')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'plantsView.summary.waterAll' })).toBeDisabled()
    })
})

// GH #713: the visible button asks like the command palette does.
describe('the dashboard "Water All" button', () => {
    const written: string[] = []
    const label = (key: string) => screen.getByRole('button', { name: `plantsView.summary.${key}` })
    const confirmation = () => useUIStore.getState().commandConfirmation

    beforeEach(() => {
        vi.useFakeTimers()
        written.length = 0
        const state = createMockState()
        mockUseAppSelector.mockImplementation((selector: (state: RootState) => unknown) =>
            selector(state),
        )
        mockDispatch.mockReset().mockImplementation((action: unknown) => {
            if (typeof action === 'function') return action(mockDispatch, () => state, undefined)
            written.push((action as { type: string }).type)
            return action
        })
        vi.spyOn(reduxHooks, 'useAppDispatch').mockReturnValue(mockDispatch)
        useUIStore.setState({ commandConfirmation: null, notifications: [] })
        render(<DashboardSummary />)
        fireEvent.click(label('waterAll'))
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    const waterings = () => written.filter((type) => type === 'simulation/waterAll/pending')

    it('asks before it writes', () => {
        expect(confirmation()).not.toBeNull()
        expect(waterings()).toHaveLength(0)
    })

    it('waters once after confirming and only then reports it', () => {
        act(() => {
            useUIStore.getState().confirmCommand()
            useUIStore.getState().confirmCommand()
            vi.advanceTimersByTime(500)
        })

        expect(waterings()).toHaveLength(1)
        expect(label('wateredAll')).toBeInTheDocument()
    })

    it('keeps the focus on the button through the question', () => {
        act(() => {
            useUIStore.getState().cancelCommand()
        })
        render(<CommandConfirmation />)
        const button = label('waterAll')
        button.focus()
        fireEvent.click(button)
        expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)

        act(() => {
            useUIStore.getState().confirmCommand()
        })
        act(() => {
            vi.advanceTimersByTime(0)
        })

        expect(document.activeElement).toBe(button)
    })

    it('ignores a press while the watering is being reported', () => {
        act(() => {
            useUIStore.getState().confirmCommand()
        })

        expect(label('wateringAll')).toHaveAttribute('aria-disabled', 'true')
        fireEvent.click(label('wateringAll'))

        expect(confirmation()).toBeNull()
    })

    it('writes nothing and reports nothing after cancelling', () => {
        act(() => {
            useUIStore.getState().cancelCommand()
            vi.advanceTimersByTime(500)
        })

        expect(waterings()).toHaveLength(0)
        expect(label('waterAll')).toBeInTheDocument()
    })
})

// New test suite for Redux selectors
describe('Redux Selectors', () => {
    it('selectGardenHealthMetrics calculates correctly with multiple plants', () => {
        const mockPlant1: Plant = {
            health: 80,
            mediumType: 'Soil',
            equipment: { potType: 'Fabric' },
            environment: { internalTemperature: 25, internalHumidity: 50 },
        } as Plant
        const mockPlant2: Plant = {
            health: 100,
            mediumType: 'Hydro',
            equipment: { potType: 'Plastic' },
            environment: { internalTemperature: 23, internalHumidity: 60 },
        } as Plant

        const mockState: Partial<RootState> = {
            simulation: {
                plantSlots: ['p1', 'p2', null],
                plants: {
                    ids: ['p1', 'p2'],
                    entities: { p1: mockPlant1, p2: mockPlant2 },
                },
            } as unknown as RootState['simulation'],
            settings: {
                settings: { simulation: { leafTemperatureOffset: -2, altitudeM: 0 } },
            } as unknown as RootState['settings'],
        }

        const result = selectGardenHealthMetrics(mockState as RootState)
        expect(result.gardenHealth).toBe(90)
        expect(result.activePlantsCount).toBe(2)
        expect(result.avgTemp).toBe(24)
        expect(result.avgHumidity).toBe(55)

        const simSettings = { leafTemperatureOffset: -2, altitudeM: 0 } as unknown as Parameters<
            typeof plantSimulationService.applyEnvironmentalCorrections
        >[1]
        const expectedAvgVpd =
            (plantSimulationService.applyEnvironmentalCorrections(mockPlant1, simSettings)
                .environment.vpd +
                plantSimulationService.applyEnvironmentalCorrections(mockPlant2, simSettings)
                    .environment.vpd) /
            2
        expect(result.avgVPD).toBeCloseTo(expectedAvgVpd, 6)
    })

    it('selectGardenHealthMetrics returns defaults for no plants', () => {
        const mockState: Partial<RootState> = {
            simulation: {
                plantSlots: [null, null, null],
                plants: { ids: [], entities: {} },
            } as unknown as RootState['simulation'],
            settings: {
                settings: { simulation: { leafTemperatureOffset: -2, altitudeM: 0 } },
            } as unknown as RootState['settings'],
        }
        const result = selectGardenHealthMetrics(mockState as RootState)
        expect(result.gardenHealth).toBe(100)
        expect(result.activePlantsCount).toBe(0)
    })
})
