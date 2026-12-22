/**
 * Which global commands change something, and how they are guarded (GH #712, #713).
 * Shared by the command palette, the voice commands and the Test button in the
 * voice settings.
 */
import { getT } from '@/i18n'
import { waterAllPlants } from '@/stores/slices/simulationSlice'
import type { AppDispatch, RootState } from '@/stores/store'
import { useUIStore } from '@/stores/useUIStore'

/** Writes garden data: needs a confirmation. */
const DATA_COMMANDS: ReadonlySet<string> = new Set(['plant_water_all'])
/** Changes a stored setting: a preview must not run it. */
const SETTING_COMMAND = /^(theme|a11y|ai_mode|lang)_/

export type CommandEffect = 'data' | 'setting' | 'none'

export const commandEffect = (id: string): CommandEffect => {
    if (DATA_COMMANDS.has(id)) return 'data'
    return SETTING_COMMAND.test(id) ? 'setting' : 'none'
}

/** The question for "water all", with the number of plants it would write to. */
export const waterAllQuestion =
    () =>
    (_dispatch: AppDispatch, getState: () => RootState): string =>
        getT()('commandPalette.confirmWaterAll.message', {
            count: getState().simulation.plants.ids.length,
        })

export const requestWaterAll =
    () =>
    (dispatch: AppDispatch, getState: () => RootState): void => {
        const t = getT()
        const ui = useUIStore.getState()
        if (getState().simulation.plants.ids.length === 0) {
            ui.addNotification({
                message: t('commandPalette.confirmWaterAll.none'),
                type: 'info',
            })
            return
        }
        ui.requestCommandConfirmation({
            title: t('commandPalette.commands.waterAll'),
            message: dispatch(waterAllQuestion()),
            confirmLabel: t('commandPalette.confirmWaterAll.confirm'),
            onConfirm: () => {
                void dispatch(waterAllPlants())
            },
        })
    }

/** The spoken command: same marking as the palette, and the question names the count. */
export const voiceWaterAll = (dispatch: AppDispatch) => ({
    action: (): void => {
        void dispatch(waterAllPlants())
    },
    requiresConfirmation: commandEffect('plant_water_all') === 'data',
    confirmationQuestion: (): string => dispatch(waterAllQuestion()),
})

/** "Test" runs commands that only navigate or filter; the others are described. */
export const tryCommand = (command: { id: string; title: string; action: () => void }): void => {
    if (commandEffect(command.id) === 'none') {
        command.action()
        return
    }
    useUIStore.getState().addNotification({
        message: getT()('commandPalette.tryPreview', { command: command.title }),
        type: 'info',
    })
}
