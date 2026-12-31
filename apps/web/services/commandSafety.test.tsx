// GH #712 / #713: a global plant command must not write without a confirmation.
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    dispatch: vi.fn(),
    plantIds: [] as string[],
}))

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@/i18n', () => ({
    getT: () => (key: string, options?: { count?: number | undefined }) =>
        options?.count === undefined ? key : `${key}:${options.count}`,
}))
vi.mock('@/stores/store', () => ({ useAppDispatch: () => mocks.dispatch }))
vi.mock('@/stores/slices/simulation/simulationThunks', () => ({
    waterAllPlants: (ids?: readonly string[]) => ({ type: 'simulation/waterAll', ids }),
}))
vi.mock('@/stores/slices/settingsSlice', () => ({
    setSetting: (payload: unknown) => ({ type: 'settings/set', payload }),
    toggleSetting: (payload: unknown) => ({ type: 'settings/toggle', payload }),
}))

import { CommandConfirmation } from '@/components/common/CommandConfirmation'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { useUIStore } from '@/stores/useUIStore'
import { tryCommand } from './commandSafety'
import { buildVoiceCommands } from './voiceCommandRegistry'

type Thunk = (dispatch: typeof mocks.dispatch, getState: () => unknown) => unknown
const state = () => ({ simulation: { plants: { ids: mocks.plantIds } } })
const written: unknown[] = []

const command = (id: string) => {
    const { result } = renderHook(() => useCommandPalette())
    const found = result.current.allCommands.find((entry) => entry.id === id)
    if (!found) throw new Error(`missing command ${id}`)
    return found
}
const confirmation = () => useUIStore.getState().commandConfirmation
const notifications = () => useUIStore.getState().notifications.map((entry) => entry.message)

beforeEach(() => {
    written.length = 0
    mocks.plantIds = ['a', 'b']
    mocks.dispatch.mockReset().mockImplementation((action: unknown) => {
        if (typeof action === 'function') return (action as Thunk)(mocks.dispatch, state)
        written.push(action)
        return action
    })
    useUIStore.setState({ commandConfirmation: null, notifications: [] })
})

describe('water all from the command palette', () => {
    it('asks first and names the number of plants', () => {
        command('plant_water_all').action()

        expect(written).toEqual([])
        expect(confirmation()?.message).toBe('commandPalette.confirmWaterAll.message:2')
    })

    it('writes once after confirming, also when confirmed twice', () => {
        command('plant_water_all').action()
        useUIStore.getState().confirmCommand()
        useUIStore.getState().confirmCommand()

        expect(written).toEqual([{ type: 'simulation/waterAll', ids: ['a', 'b'] }])
        expect(confirmation()).toBeNull()
    })

    it('waters the plants that were counted, not the ones added meanwhile', () => {
        command('plant_water_all').action()
        mocks.plantIds = ['a', 'b', 'c']
        useUIStore.getState().confirmCommand()

        expect(written).toEqual([{ type: 'simulation/waterAll', ids: ['a', 'b'] }])
    })

    it('writes nothing after cancelling', () => {
        command('plant_water_all').action()
        useUIStore.getState().cancelCommand()
        useUIStore.getState().confirmCommand()

        expect(written).toEqual([])
    })

    it('keeps the first question when triggered again', () => {
        command('plant_water_all').action()
        const first = confirmation()
        command('plant_water_all').action()

        expect(confirmation()).toBe(first)
    })

    it('says so instead of asking when there are no plants', () => {
        mocks.plantIds = []
        command('plant_water_all').action()

        expect(confirmation()).toBeNull()
        expect(notifications()).toEqual(['commandPalette.confirmWaterAll.none'])
    })
})

describe('Test button in the voice settings', () => {
    it.each(['plant_water_all', 'ai_mode_cloud', 'theme_forest', 'lang_fr', 'a11y_dyslexia'])(
        'only previews %s',
        (id) => {
            tryCommand(command(id))

            expect(written).toEqual([])
            expect(confirmation()).toBeNull()
            expect(notifications()).toEqual(['commandPalette.tryPreview'])
        },
    )

    it('still runs navigation', () => {
        const action = vi.fn()
        tryCommand({ id: 'nav_plants', title: 'Plants', action })

        expect(action).toHaveBeenCalledOnce()
    })
})

describe('voice command', () => {
    it('confirms the same command, with the plant count', () => {
        const water = buildVoiceCommands(mocks.dispatch).find((c) => c.id === 'plant_water_all')

        expect(water?.requiresConfirmation).toBe(true)
        expect(water?.confirmationQuestion?.()).toBe('commandPalette.confirmWaterAll.message:2')
    })

    it('has nothing to ask about when there are no plants', () => {
        const nothingToDo = () =>
            buildVoiceCommands(mocks.dispatch)
                .find((c) => c.id === 'plant_water_all')
                ?.nothingToDo?.()

        expect(nothingToDo()).toBeNull()
        mocks.plantIds = []
        expect(nothingToDo()).toBe('commandPalette.confirmWaterAll.none')
    })

    it('waters the plants named in the question', () => {
        const water = buildVoiceCommands(mocks.dispatch).find((c) => c.id === 'plant_water_all')
        water?.confirmationQuestion?.()
        mocks.plantIds = ['a', 'b', 'c']
        water?.action('water all')

        expect(written).toEqual([{ type: 'simulation/waterAll', ids: ['a', 'b'] }])
    })
})

describe('confirmation dialog', () => {
    const open = () => {
        const onConfirm = vi.fn()
        useUIStore.getState().requestCommandConfirmation({
            title: 'Water All Plants',
            message: 'Plants affected: 2.',
            confirmLabel: 'Water all',
            onConfirm,
        })
        render(<CommandConfirmation />)
        return onConfirm
    }

    it('runs the command from its confirm button', () => {
        const onConfirm = open()

        expect(screen.getByText('Plants affected: 2.')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Water all' }))

        expect(onConfirm).toHaveBeenCalledOnce()
        expect(confirmation()).toBeNull()
    })

    it('runs nothing when cancelled with the keyboard', () => {
        const onConfirm = open()

        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

        expect(onConfirm).not.toHaveBeenCalled()
        expect(confirmation()).toBeNull()
    })

    it('returns the focus to the button that asked, while it is still there', async () => {
        const button = document.body.appendChild(document.createElement('button'))
        render(<CommandConfirmation />)
        button.focus()
        act(() => {
            useUIStore.getState().requestCommandConfirmation({
                title: 'Water All Plants',
                message: 'Plants affected: 2.',
                confirmLabel: 'Water all',
                onConfirm: vi.fn(),
            })
        })

        fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }))

        await waitFor(() => expect(document.activeElement).toBe(button))
        button.remove()
    })

    it('returns the focus to the page when it closes', async () => {
        const main = document.body.appendChild(document.createElement('main'))
        main.id = 'main-content'
        main.tabIndex = -1
        open()

        fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }))

        await waitFor(() => expect(document.activeElement).toBe(main))
        main.remove()
    })
})
