import React, { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
    OPENROUTER_JSON_TASK_SLOTS,
    OPENROUTER_TASK_SLOTS,
    type OpenRouterCatalogModel,
    type OpenRouterTaskSlot,
} from '@/services/ai/openRouterModelParser'

const PER_TASK_SLOTS: readonly OpenRouterTaskSlot[] = OPENROUTER_TASK_SLOTS.filter(
    (slot) => slot !== 'default',
)
const MAX_SELECT_OPTIONS = 40

const buildSlotOptions = (
    filteredModels: readonly OpenRouterCatalogModel[],
    allModels: readonly OpenRouterCatalogModel[],
    favoriteSet: ReadonlySet<string>,
): OpenRouterCatalogModel[] => {
    const picked: OpenRouterCatalogModel[] = []
    const seen = new Set<string>()
    const pushIfNew = (model: OpenRouterCatalogModel): void => {
        if (seen.has(model.id) || picked.length >= MAX_SELECT_OPTIONS) return
        seen.add(model.id)
        picked.push(model)
    }
    // Filtered results come first (already favorite-sorted) so search matches are never crowded out.
    for (const model of filteredModels) pushIfNew(model)
    for (const model of allModels) {
        if (favoriteSet.has(model.id)) pushIfNew(model)
    }
    return picked
}

interface TaskSlotSelectProps {
    slot: OpenRouterTaskSlot
    baseId: string
    value: string
    defaultModelId: string
    options: readonly OpenRouterCatalogModel[]
    onChange: (slot: OpenRouterTaskSlot, modelId: string) => void
}

const TaskSlotSelect: React.FC<TaskSlotSelectProps> = ({
    slot,
    baseId,
    value,
    defaultModelId,
    options,
    onChange,
}) => {
    const { t } = useTranslation()
    const selectId = `${baseId}-${slot}`
    const missingSaved = value.length > 0 && !options.some((m) => m.id === value)

    return (
        <div className="space-y-1">
            <label htmlFor={selectId} className="block text-xs font-medium text-slate-300">
                {t(`settingsView.openRouter.tasks.${slot}`)}
            </label>
            <select
                id={selectId}
                value={value}
                onChange={(e) => onChange(slot, e.target.value)}
                className="min-h-11 w-full rounded-md border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
                <option value="">
                    {t('settingsView.openRouter.useDefaultModel', { model: defaultModelId })}
                </option>
                {missingSaved && <option value={value}>{value}</option>}
                {options.map((model) => (
                    <option key={model.id} value={model.id}>
                        {model.name} ({model.id})
                    </option>
                ))}
            </select>
        </div>
    )
}

interface OpenRouterTaskOverridesProps {
    taskModels: Partial<Record<OpenRouterTaskSlot, string>>
    defaultModelId: string
    filteredModels: readonly OpenRouterCatalogModel[]
    allModels: readonly OpenRouterCatalogModel[]
    favoriteSet: ReadonlySet<string>
    onChangeTaskModel: (slot: OpenRouterTaskSlot, modelId: string) => void
}

const findJsonUnsupportedModel = (
    taskModels: Partial<Record<OpenRouterTaskSlot, string>>,
    defaultModelId: string,
    allModels: readonly OpenRouterCatalogModel[],
): string | null => {
    for (const slot of OPENROUTER_JSON_TASK_SLOTS) {
        const modelId = taskModels[slot] ?? defaultModelId
        if (allModels.find((m) => m.id === modelId)?.supportsJson === false) {
            return modelId
        }
    }
    return null
}

export const OpenRouterTaskOverrides: React.FC<OpenRouterTaskOverridesProps> = ({
    taskModels,
    defaultModelId,
    filteredModels,
    allModels,
    favoriteSet,
    onChangeTaskModel,
}) => {
    const { t } = useTranslation()
    const baseId = useId()
    const [isExpanded, setIsExpanded] = useState(false)

    const options = useMemo(
        () => (isExpanded ? buildSlotOptions(filteredModels, allModels, favoriteSet) : []),
        [isExpanded, filteredModels, allModels, favoriteSet],
    )

    const jsonWarningModel = useMemo(
        () => findJsonUnsupportedModel(taskModels, defaultModelId, allModels),
        [taskModels, defaultModelId, allModels],
    )

    return (
        <details
            className="rounded-md border border-slate-700/60 bg-slate-900/30 p-3"
            onToggle={(e) => setIsExpanded(e.currentTarget.open)}
        >
            <summary className="min-h-11 cursor-pointer rounded-md py-3 text-xs font-semibold text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                {t('settingsView.openRouter.perTaskTitle')}
            </summary>
            {isExpanded && (
                <div className="mt-3 space-y-2.5">
                    <p className="text-xs text-slate-400">
                        {t('settingsView.openRouter.perTaskDesc')}
                    </p>
                    {jsonWarningModel && (
                        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-300">
                            {t('settingsView.openRouter.jsonUnsupportedNotice', {
                                model: jsonWarningModel,
                            })}
                        </p>
                    )}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {PER_TASK_SLOTS.map((slot) => (
                            <TaskSlotSelect
                                key={slot}
                                slot={slot}
                                baseId={baseId}
                                value={taskModels[slot] ?? ''}
                                defaultModelId={defaultModelId}
                                options={options}
                                onChange={onChangeTaskModel}
                            />
                        ))}
                    </div>
                </div>
            )}
        </details>
    )
}
