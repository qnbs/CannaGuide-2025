import React, { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
    filterOpenRouterModels,
    isDefaultModelUsedForJson,
    type OpenRouterCatalogModel,
} from '@/services/ai/openRouterModelParser'
import { OPENROUTER_AUTO_FREE_MODEL } from '@/services/ai/openRouterModelsService'
import { formatModelPriceLabel, OpenRouterModelRow } from './OpenRouterModelRow'
import { OpenRouterTaskOverrides } from './OpenRouterTaskOverrides'
import { useOpenRouterCatalog } from './useOpenRouterCatalog'

const PAGE_SIZE = 25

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
        className={`min-h-11 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
            active
                ? 'border-primary-500 bg-primary-500/20 text-primary-200'
                : 'border-slate-700 bg-slate-900/50 text-slate-300 hover:border-slate-500'
        }`}
    >
        {label}
    </button>
)

const resolveVisionLabel = (
    model: OpenRouterCatalogModel | undefined,
    t: ReturnType<typeof useTranslation>['t'],
): string => {
    if (!model) return t('settingsView.openRouter.unknown')
    return model.supportsVision
        ? t('settingsView.openRouter.badgeVision')
        : t('settingsView.openRouter.badgeTextOnly')
}

interface ActiveModelProps {
    selectedModelId: string
    catalogModel: OpenRouterCatalogModel | undefined
    usedForJson: boolean
}

const JsonSupportNotice: React.FC<ActiveModelProps> = ({
    selectedModelId,
    catalogModel,
    usedForJson,
}) => {
    const { t } = useTranslation()
    if (!usedForJson || catalogModel?.supportsJson !== false) return null
    return (
        <p className="text-amber-300">
            {t('settingsView.openRouter.jsonUnsupportedNotice', { model: selectedModelId })}
        </p>
    )
}

const ActiveModelSummary: React.FC<ActiveModelProps> = ({
    selectedModelId,
    catalogModel,
    usedForJson,
}) => {
    const { t } = useTranslation()
    const priceText = catalogModel
        ? formatModelPriceLabel(catalogModel, t)
        : t('settingsView.openRouter.priceUnknown')

    return (
        <div className="rounded-md border border-slate-700/70 bg-slate-900/60 p-3 text-xs space-y-1">
            <p className="font-semibold text-slate-200">
                {t('settingsView.openRouter.activeModelLabel')}{' '}
                <span className="font-mono text-primary-300">{selectedModelId}</span>
            </p>
            <p className="text-slate-300">
                {t('settingsView.openRouter.activeModelMeta', {
                    price: priceText,
                    vision: resolveVisionLabel(catalogModel, t),
                })}
            </p>
            {selectedModelId === OPENROUTER_AUTO_FREE_MODEL && (
                <p className="text-amber-300">{t('settingsView.openRouter.autoFreeNotice')}</p>
            )}
            <JsonSupportNotice
                selectedModelId={selectedModelId}
                catalogModel={catalogModel}
                usedForJson={usedForJson}
            />
        </div>
    )
}

interface CatalogFilterState {
    query: string
    minContextLength: number
    freeOnly: boolean
    visionOnly: boolean
    jsonOnly: boolean
    favoritesOnly: boolean
}

const CatalogFilterControls: React.FC<{
    filters: CatalogFilterState
    onPatch: (patch: Partial<CatalogFilterState>) => void
}> = ({ filters, onPatch }) => {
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
                        value={filters.query}
                        onChange={(e) => onPatch({ query: e.target.value })}
                        placeholder={t('settingsView.openRouter.searchPlaceholder')}
                        className="min-h-11"
                    />
                </div>
                <div>
                    <label htmlFor={contextId} className="sr-only">
                        {t('settingsView.openRouter.minContextLabel')}
                    </label>
                    <select
                        id={contextId}
                        value={filters.minContextLength}
                        onChange={(e) => onPatch({ minContextLength: Number(e.target.value) })}
                        className="min-h-11 w-full rounded-md border border-white/20 bg-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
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
                    active={filters.freeOnly}
                    label={t('settingsView.openRouter.filterFree')}
                    onToggle={() => onPatch({ freeOnly: !filters.freeOnly })}
                />
                <FilterToggle
                    active={filters.visionOnly}
                    label={t('settingsView.openRouter.filterVision')}
                    onToggle={() => onPatch({ visionOnly: !filters.visionOnly })}
                />
                <FilterToggle
                    active={filters.jsonOnly}
                    label={t('settingsView.openRouter.filterJson')}
                    onToggle={() => onPatch({ jsonOnly: !filters.jsonOnly })}
                />
                <FilterToggle
                    active={filters.favoritesOnly}
                    label={t('settingsView.openRouter.filterFavorites')}
                    onToggle={() => onPatch({ favoritesOnly: !filters.favoritesOnly })}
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

const CatalogModelRows: React.FC<{
    visibleModels: readonly OpenRouterCatalogModel[]
    selectedModelId: string
    favoriteSet: ReadonlySet<string>
    isLoading: boolean
    onSelect: (modelId: string) => void
    onToggleFavorite: (modelId: string) => void
}> = ({ visibleModels, selectedModelId, favoriteSet, isLoading, onSelect, onToggleFavorite }) => {
    const { t } = useTranslation()
    if (visibleModels.length === 0) {
        return isLoading ? null : (
            <p className="text-xs text-slate-400">{t('settingsView.openRouter.emptyCatalog')}</p>
        )
    }
    return (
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
    )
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
            <CatalogModelRows
                visibleModels={visibleModels}
                selectedModelId={selectedModelId}
                favoriteSet={favoriteSet}
                isLoading={isLoading}
                onSelect={onSelect}
                onToggleFavorite={onToggleFavorite}
            />
            {remaining > 0 && (
                <Button variant="secondary" size="sm" onClick={onShowMore}>
                    {t('settingsView.openRouter.showMore', { remaining })}
                </Button>
            )}
        </div>
    )
}

const INITIAL_FILTERS: CatalogFilterState = {
    query: '',
    minContextLength: 0,
    freeOnly: false,
    visionOnly: false,
    jsonOnly: false,
    favoritesOnly: false,
}

export const OpenRouterModelCatalogSection: React.FC = () => {
    const { t } = useTranslation()
    const catalog = useOpenRouterCatalog(t)
    const [filters, setFilters] = useState<CatalogFilterState>(INITIAL_FILTERS)
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

    const patchFilters = (patch: Partial<CatalogFilterState>) => {
        setFilters((prev) => ({ ...prev, ...patch }))
        setVisibleCount(PAGE_SIZE)
    }

    const filteredModels = useMemo(
        () => filterOpenRouterModels(catalog.models, filters, catalog.favorites),
        [catalog.models, filters, catalog.favorites],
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
                <h4 className="text-sm font-semibold text-slate-100">
                    {t('settingsView.openRouter.catalogTitle')}
                </h4>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={catalog.refreshCatalog}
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
                usedForJson={isDefaultModelUsedForJson(catalog.taskModels)}
            />
            <CatalogFilterControls filters={filters} onPatch={patchFilters} />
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
            <OpenRouterTaskOverrides
                taskModels={catalog.taskModels}
                defaultModelId={catalog.selectedModelId}
                filteredModels={filteredModels}
                allModels={catalog.models}
                favoriteSet={favoriteSet}
                onChangeTaskModel={catalog.changeTaskModel}
            />
        </div>
    )
}
