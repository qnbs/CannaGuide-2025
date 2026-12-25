import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    OPENROUTER_TASK_SLOTS,
    filterOpenRouterModels,
    type OpenRouterCatalogModel,
    type OpenRouterTaskSlot,
} from '@/services/ai/openRouterModelParser'
import {
    OPENROUTER_AUTO_FREE_MODEL,
    fetchOpenRouterModels,
    getAllOpenRouterTaskModels,
    getCachedOpenRouterModels,
    getOpenRouterFavorites,
    getSelectedOpenRouterModel,
    setSelectedOpenRouterModel,
    toggleOpenRouterFavorite,
} from '@/services/ai/openRouterModelsService'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { formatModelPriceLabel, OpenRouterModelRow } from './OpenRouterModelRow'
import { formatSecurityError } from './securityKeyHelpers'

const PAGE_SIZE = 25
const PER_TASK_SLOTS: readonly OpenRouterTaskSlot[] = OPENROUTER_TASK_SLOTS.filter(
    (slot) => slot !== 'default',
)

const CONTEXT_OPTIONS: ReadonlyArray<{ value: number; labelKey: string }> = [
    { value: 0, labelKey: 'settingsView.openRouter.contextAny' },
    { value: 32_000, labelKey: 'settingsView.openRouter.context32k' },
    { value: 128_000, labelKey: 'settingsView.openRouter.context128k' },
    { value: 256_000, labelKey: 'settingsView.openRouter.context256k' },
]

interface FilterToggleProps {
    active: boolean
    label: string
    onToggle: () => void
}

const FilterToggle: React.FC<FilterToggleProps> = ({ active, label, onToggle }) => (
    <button
        type="button"
        aria-pressed={active}
        onClick={onToggle}
        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            active
                ? 'border-primary-500 bg-primary-500/20 text-primary-200'
                : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-slate-500'
        }`}
    >
        {label}
    </button>
)

interface ActiveModelSummaryProps {
    selectedModelId: string
    catalogModel: OpenRouterCatalogModel | undefined
}

const ActiveModelSummary: React.FC<ActiveModelSummaryProps> = ({
    selectedModelId,
    catalogModel,
}) => {
    const { t } = useTranslation()
    const priceText = catalogModel
        ? formatModelPriceLabel(catalogModel, t)
        : t('settingsView.openRouter.priceUnknown')
    const visionText = catalogModel
        ? catalogModel.supportsVision
            ? t('settingsView.openRouter.badgeVision')
            : t('settingsView.openRouter.badgeTextOnly')
        : t('settingsView.openRouter.unknown')

    return (
        <div className="rounded-md border border-slate-700/70 bg-slate-900/60 p-3 text-xs space-y-1">
            <p className="font-semibold text-slate-200">
                {t('settingsView.openRouter.activeModelLabel')}{' '}
                <span className="font-mono text-primary-300">{selectedModelId}</span>
            </p>
            <p className="text-slate-300">
                {t('settingsView.openRouter.activeModelMeta', {
                    price: priceText,
                    vision: visionText,
                })}
            </p>
            {selectedModelId === OPENROUTER_AUTO_FREE_MODEL && (
                <p className="text-amber-300">{t('settingsView.openRouter.autoFreeNotice')}</p>
            )}
        </div>
    )
}

interface CatalogFilterControlsProps {
    query: string
    minContextLength: number
    freeOnly: boolean
    visionOnly: boolean
    jsonOnly: boolean
    favoritesOnly: boolean
    onQueryChange: (value: string) => void
    onMinContextChange: (value: number) => void
    onToggleFree: () => void
    onToggleVision: () => void
    onToggleJson: () => void
    onToggleFavorites: () => void
}

const CatalogFilterControls: React.FC<CatalogFilterControlsProps> = ({
    query,
    minContextLength,
    freeOnly,
    visionOnly,
    jsonOnly,
    favoritesOnly,
    onQueryChange,
    onMinContextChange,
    onToggleFree,
    onToggleVision,
    onToggleJson,
    onToggleFavorites,
}) => {
    const { t } = useTranslation()
    const searchId = useId()
    const contextId = useId()

    return (
        <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="sm:col-span-2">
                    <label htmlFor={searchId} className="sr-only">
                        {t('settingsView.openRouter.searchLabel')}
                    </label>
                    <Input
                        id={searchId}
                        type="search"
                        value={query}
                        onChange={(e) => onQueryChange(e.target.value)}
                        placeholder={t('settingsView.openRouter.searchPlaceholder')}
                    />
                </div>
                <div>
                    <label htmlFor={contextId} className="sr-only">
                        {t('settingsView.openRouter.minContextLabel')}
                    </label>
                    <select
                        id={contextId}
                        value={minContextLength}
                        onChange={(e) => onMinContextChange(Number(e.target.value))}
                        className="h-10 w-full rounded-md border border-white/20 bg-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                        {CONTEXT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {t(opt.labelKey)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            <div className="flex flex-wrap gap-2">
                <FilterToggle
                    active={freeOnly}
                    label={t('settingsView.openRouter.filterFree')}
                    onToggle={onToggleFree}
                />
                <FilterToggle
                    active={visionOnly}
                    label={t('settingsView.openRouter.filterVision')}
                    onToggle={onToggleVision}
                />
                <FilterToggle
                    active={jsonOnly}
                    label={t('settingsView.openRouter.filterJson')}
                    onToggle={onToggleJson}
                />
                <FilterToggle
                    active={favoritesOnly}
                    label={t('settingsView.openRouter.filterFavorites')}
                    onToggle={onToggleFavorites}
                />
            </div>
        </div>
    )
}

interface CatalogModelListProps {
    visibleModels: readonly OpenRouterCatalogModel[]
    totalMatches: number
    selectedModelId: string
    favoriteSet: ReadonlySet<string>
    isLoading: boolean
    errorMessage: string | null
    onSelect: (modelId: string) => void
    onToggleFavorite: (modelId: string) => void
    onShowMore: () => void
}

const CatalogModelList: React.FC<CatalogModelListProps> = ({
    visibleModels,
    totalMatches,
    selectedModelId,
    favoriteSet,
    isLoading,
    errorMessage,
    onSelect,
    onToggleFavorite,
    onShowMore,
}) => {
    const { t } = useTranslation()
    const remaining = totalMatches - visibleModels.length

    return (
        <div className="space-y-2">
            {errorMessage && (
                <p className="text-xs text-red-300" role="alert">
                    {errorMessage}
                </p>
            )}
            <p className="text-xs text-slate-400" role="status" aria-live="polite">
                {t('settingsView.openRouter.matchCount', {
                    shown: visibleModels.length,
                    total: totalMatches,
                })}
            </p>
            {visibleModels.length > 0 ? (
                <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {visibleModels.map((model) => (
                        <OpenRouterModelRow
                            key={model.id}
                            model={model}
                            isSelected={model.id === selectedModelId}
                            isFavorite={favoriteSet.has(model.id)}
                            onSelect={onSelect}
                            onToggleFavorite={onToggleFavorite}
                        />
                    ))}
                </ul>
            ) : (
                !isLoading && (
                    <p className="text-xs text-slate-400">
                        {t('settingsView.openRouter.emptyCatalog')}
                    </p>
                )
            )}
            {remaining > 0 && (
                <Button variant="secondary" size="sm" onClick={onShowMore}>
                    {t('settingsView.openRouter.showMore', { remaining })}
                </Button>
            )}
        </div>
    )
}

interface TaskModelOverridesProps {
    taskModels: Partial<Record<OpenRouterTaskSlot, string>>
    defaultModelId: string
    models: readonly OpenRouterCatalogModel[]
    onChangeTaskModel: (slot: OpenRouterTaskSlot, modelId: string) => void
}

const TaskModelOverrides: React.FC<TaskModelOverridesProps> = ({
    taskModels,
    defaultModelId,
    models,
    onChangeTaskModel,
}) => {
    const { t } = useTranslation()
    const baseId = useId()
    const diagnosisModelId = taskModels.diagnosis ?? defaultModelId
    const diagnosisModel = models.find((m) => m.id === diagnosisModelId)
    const diagnosisLacksVision = Boolean(diagnosisModel && !diagnosisModel.supportsVision)

    return (
        <details className="rounded-md border border-slate-700/60 bg-slate-900/30 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-slate-200">
                {t('settingsView.openRouter.perTaskTitle')}
            </summary>
            <div className="mt-3 space-y-2.5">
                <p className="text-xs text-slate-400">{t('settingsView.openRouter.perTaskDesc')}</p>
                {diagnosisLacksVision && (
                    <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-300">
                        {t('settingsView.openRouter.diagnosisVisionLocked', {
                            model: diagnosisModelId,
                        })}
                    </p>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PER_TASK_SLOTS.map((slot) => {
                        const selectId = `${baseId}-${slot}`
                        const value = taskModels[slot] ?? ''
                        const slotModels =
                            slot === 'diagnosis' ? models.filter((m) => m.supportsVision) : models
                        const hasSavedOption =
                            value.length > 0 && !slotModels.some((m) => m.id === value)
                        return (
                            <div key={slot} className="space-y-1">
                                <label
                                    htmlFor={selectId}
                                    className="block text-xs font-medium text-slate-300"
                                >
                                    {t(`settingsView.openRouter.tasks.${slot}`)}
                                </label>
                                <select
                                    id={selectId}
                                    value={value}
                                    onChange={(e) => onChangeTaskModel(slot, e.target.value)}
                                    className="w-full rounded-md border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                                >
                                    <option value="">
                                        {t('settingsView.openRouter.useDefaultModel', {
                                            model: defaultModelId,
                                        })}
                                    </option>
                                    {hasSavedOption && <option value={value}>{value}</option>}
                                    {slotModels.map((model) => (
                                        <option key={model.id} value={model.id}>
                                            {model.name} ({model.id})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )
                    })}
                </div>
            </div>
        </details>
    )
}

const useOpenRouterCatalog = (t: ReturnType<typeof useTranslation>['t']) => {
    const localOnly = isLocalOnlyMode()
    const [models, setModels] = useState<OpenRouterCatalogModel[]>(() =>
        getCachedOpenRouterModels(),
    )
    const [selectedModelId, setSelectedModelId] = useState<string>(() =>
        getSelectedOpenRouterModel('default'),
    )
    const [taskModels, setTaskModels] = useState<Partial<Record<OpenRouterTaskSlot, string>>>(() =>
        getAllOpenRouterTaskModels(),
    )
    const [favorites, setFavorites] = useState<string[]>(() => getOpenRouterFavorites())
    const [isLoading, setIsLoading] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const abortRef = useRef<AbortController | null>(null)
    const autoFetchedRef = useRef(false)

    const cancelPendingFetch = useCallback(() => {
        abortRef.current?.abort()
        abortRef.current = null
    }, [])

    useEffect(() => cancelPendingFetch, [cancelPendingFetch])

    const runCatalogFetch = useCallback(
        async (forceRefresh: boolean, controller: AbortController) => {
            try {
                const loaded = await fetchOpenRouterModels({
                    forceRefresh,
                    signal: controller.signal,
                })
                if (!controller.signal.aborted) setModels(loaded)
            } catch (error) {
                if (!controller.signal.aborted) {
                    setErrorMessage(
                        formatSecurityError(error, 'settingsView.openRouter.catalogError', t),
                    )
                }
            } finally {
                if (abortRef.current === controller) {
                    abortRef.current = null
                    setIsLoading(false)
                }
            }
        },
        [t],
    )

    const loadCatalog = useCallback(
        async (forceRefresh: boolean) => {
            if (isLocalOnlyMode()) {
                setErrorMessage(t('settingsView.openRouter.catalogBlockedLocalOnly'))
                return
            }
            cancelPendingFetch()
            const controller = new AbortController()
            abortRef.current = controller
            setIsLoading(true)
            setErrorMessage(null)
            await runCatalogFetch(forceRefresh, controller)
        },
        [cancelPendingFetch, runCatalogFetch, t],
    )

    useEffect(() => {
        if (localOnly || autoFetchedRef.current || models.length > 0) return
        autoFetchedRef.current = true
        void loadCatalog(false)
    }, [localOnly, models.length, loadCatalog])

    const selectDefault = (modelId: string) => {
        setSelectedOpenRouterModel(modelId, 'default')
        setSelectedModelId(modelId)
        setTaskModels(getAllOpenRouterTaskModels())
    }

    const changeTaskModel = (slot: OpenRouterTaskSlot, modelId: string) => {
        setSelectedOpenRouterModel(modelId, slot)
        setTaskModels(getAllOpenRouterTaskModels())
    }

    const toggleFavorite = (modelId: string) => {
        setFavorites(toggleOpenRouterFavorite(modelId))
    }

    return {
        localOnly,
        models,
        selectedModelId,
        taskModels,
        favorites,
        isLoading,
        errorMessage,
        loadCatalog,
        selectDefault,
        changeTaskModel,
        toggleFavorite,
    }
}

export const OpenRouterModelCatalogSection: React.FC = () => {
    const { t } = useTranslation()
    const catalog = useOpenRouterCatalog(t)
    const [query, setQuery] = useState('')
    const [freeOnly, setFreeOnly] = useState(false)
    const [visionOnly, setVisionOnly] = useState(false)
    const [jsonOnly, setJsonOnly] = useState(false)
    const [favoritesOnly, setFavoritesOnly] = useState(false)
    const [minContextLength, setMinContextLength] = useState(0)
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

    const filteredModels = useMemo(
        () =>
            filterOpenRouterModels(
                catalog.models,
                { query, freeOnly, visionOnly, jsonOnly, favoritesOnly, minContextLength },
                catalog.favorites,
            ),
        [
            catalog.models,
            catalog.favorites,
            query,
            freeOnly,
            visionOnly,
            jsonOnly,
            favoritesOnly,
            minContextLength,
        ],
    )
    const visibleModels = useMemo(
        () => filteredModels.slice(0, visibleCount),
        [filteredModels, visibleCount],
    )
    const activeCatalogModel = useMemo(
        () => catalog.models.find((m) => m.id === catalog.selectedModelId),
        [catalog.models, catalog.selectedModelId],
    )
    const favoriteSet = useMemo(() => new Set(catalog.favorites), [catalog.favorites])

    return (
        <div className="border-t border-slate-700/50 pt-4 mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-sm font-semibold text-slate-100">
                    {t('settingsView.openRouter.catalogTitle')}
                </h5>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void catalog.loadCatalog(true)}
                    disabled={catalog.isLoading || catalog.localOnly}
                >
                    {catalog.isLoading
                        ? t('settingsView.openRouter.loadingCatalog')
                        : t('settingsView.openRouter.refreshCatalog')}
                </Button>
            </div>
            {catalog.localOnly && (
                <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-300">
                    {t('settingsView.openRouter.catalogBlockedLocalOnly')}
                </p>
            )}
            <ActiveModelSummary
                selectedModelId={catalog.selectedModelId}
                catalogModel={activeCatalogModel}
            />
            <CatalogFilterControls
                query={query}
                minContextLength={minContextLength}
                freeOnly={freeOnly}
                visionOnly={visionOnly}
                jsonOnly={jsonOnly}
                favoritesOnly={favoritesOnly}
                onQueryChange={(value) => {
                    setQuery(value)
                    setVisibleCount(PAGE_SIZE)
                }}
                onMinContextChange={(value) => {
                    setMinContextLength(value)
                    setVisibleCount(PAGE_SIZE)
                }}
                onToggleFree={() => {
                    setFreeOnly((prev) => !prev)
                    setVisibleCount(PAGE_SIZE)
                }}
                onToggleVision={() => {
                    setVisionOnly((prev) => !prev)
                    setVisibleCount(PAGE_SIZE)
                }}
                onToggleJson={() => {
                    setJsonOnly((prev) => !prev)
                    setVisibleCount(PAGE_SIZE)
                }}
                onToggleFavorites={() => {
                    setFavoritesOnly((prev) => !prev)
                    setVisibleCount(PAGE_SIZE)
                }}
            />
            <CatalogModelList
                visibleModels={visibleModels}
                totalMatches={filteredModels.length}
                selectedModelId={catalog.selectedModelId}
                favoriteSet={favoriteSet}
                isLoading={catalog.isLoading}
                errorMessage={catalog.errorMessage}
                onSelect={catalog.selectDefault}
                onToggleFavorite={catalog.toggleFavorite}
                onShowMore={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            />
            <TaskModelOverrides
                taskModels={catalog.taskModels}
                defaultModelId={catalog.selectedModelId}
                models={catalog.models}
                onChangeTaskModel={catalog.changeTaskModel}
            />
        </div>
    )
}
