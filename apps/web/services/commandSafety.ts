/**
 * Which global commands change something, and how they are guarded (GH #712, #713).
 * Shared by the command palette, the voice commands and the Test button in the
 * voice settings.
 */
import { getT } from '@/i18n'
import { waterAllPlants } from '@/stores/slices/simulation/simulationThunks'
import type { AppDispatch, RootState } from '@/stores/store'
import { getUISnapshot } from '@/stores/useUIStore'

/** Writes garden data: needs a confirmation. */
const DATA_COMMANDS: ReadonlySet<string> = new Set(['plant_water_all'])
/** Changes a stored setting: a preview must not run it. */
const SETTING_COMMAND = /^(theme|a11y|ai_mode|lang)_/

export type CommandEffect = 'data' | 'setting' | 'none'

export const commandEffect = (id: string): CommandEffect => {
    if (DATA_COMMANDS.has(id)) return 'data'
    return SETTING_COMMAND.test(id) ? 'setting' : 'none'
}

/** The plants a "water all" question names, so that only those get water. */
export interface WaterAllSnapshot {
    plantIds: readonly string[]
    question: string
}

export const snapshotWaterAll =
    (): ((dispatch: AppDispatch, getState: () => RootState) => WaterAllSnapshot) =>
    (_dispatch, getState) => {
        const plantIds = [...getState().simulation.plants.ids] as string[]
        return {
            plantIds,
            question: getT()('commandPalette.confirmWaterAll.message', {
                count: plantIds.length,
            }),
        }
    }

export const requestWaterAll =
    (onConfirmed?: () => void): ((dispatch: AppDispatch) => void) =>
    (dispatch) => {
        const t = getT()
        const ui = getUISnapshot()
        const { plantIds, question } = dispatch(snapshotWaterAll())
        if (plantIds.length === 0) {
            ui.addNotification({
                message: t('commandPalette.confirmWaterAll.none'),
                type: 'info',
            })
            return
        }
        ui.requestCommandConfirmation({
            title: t('commandPalette.commands.waterAll'),
            message: question,
            confirmLabel: t('commandPalette.confirmWaterAll.confirm'),
            onConfirm: () => {
                void dispatch(waterAllPlants(plantIds))
                onConfirmed?.()
            },
        })
    }

export interface VoiceWaterAll {
    action: () => void
    requiresConfirmation: boolean
    confirmationQuestion: () => string
    nothingToDo: () => string | null
}

/** The spoken command: same marking as the palette, and the question names the count. */
export const voiceWaterAll = (dispatch: AppDispatch): VoiceWaterAll => {
    // Set by the question, so that an unasked run waters nothing.
    let counted: readonly string[] = []
    return {
        action: () => {
            void dispatch(waterAllPlants(counted))
            counted = []
        },
        requiresConfirmation: commandEffect('plant_water_all') === 'data',
        confirmationQuestion: () => {
            const { plantIds, question } = dispatch(snapshotWaterAll())
            counted = plantIds
            return question
        },
        nothingToDo: () =>
            dispatch(snapshotWaterAll()).plantIds.length === 0
                ? getT()('commandPalette.confirmWaterAll.none')
                : null,
    }
}

/** "Test" runs commands that only navigate or filter; the others are described. */
export const tryCommand = (command: { id: string; title: string; action: () => void }): void => {
    if (commandEffect(command.id) === 'none') {
        command.action()
        return
    }
    getUISnapshot().addNotification({
        message: getT()('commandPalette.tryPreview', { command: command.title }),
        type: 'info',
    })
}
