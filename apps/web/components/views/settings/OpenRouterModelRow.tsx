import React from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
    formatContextLength,
    formatUsdPer1M,
    type OpenRouterCatalogModel,
    type OpenRouterModelPricing,
} from '@/services/ai/openRouterModelParser'

type Translate = ReturnType<typeof useTranslation>['t']

/** Fees next to the token prices, so that a model that charges per call never reads as $0. */
const formatExtraFees = (
    { requestUsd, imageUsd }: OpenRouterModelPricing,
    t: Translate,
): string[] => {
    const fees = [
        { fee: requestUsd, key: 'settingsView.openRouter.pricePerRequest' },
        { fee: imageUsd, key: 'settingsView.openRouter.pricePerImage' },
    ]
    return fees.flatMap(({ fee, key }) => (fee ? [t(key, { fee: formatUsdPer1M(fee) })] : []))
}

export const formatModelPriceLabel = (
    model: OpenRouterCatalogModel,
    t: ReturnType<typeof useTranslation>['t'],
): string => {
    if (model.isFree) return t('settingsView.openRouter.priceFree')
    if (!model.pricing) return t('settingsView.openRouter.priceUnknown')
    const tokenPrice = t('settingsView.openRouter.pricePerMillion', {
        input: formatUsdPer1M(model.pricing.promptPer1M),
        output: formatUsdPer1M(model.pricing.completionPer1M),
    })
    return [tokenPrice, ...formatExtraFees(model.pricing, t)].join(' + ')
}

const getJsonLabel = (
    supportsJson: boolean | undefined,
    t: ReturnType<typeof useTranslation>['t'],
): string => {
    if (supportsJson === true) return t('settingsView.openRouter.badgeJson')
    if (supportsJson === false) return t('settingsView.openRouter.badgeNoJson')
    return t('settingsView.openRouter.badgeJsonUnknown')
}

const ModelBadges: React.FC<{
    model: OpenRouterCatalogModel
    t: ReturnType<typeof useTranslation>['t']
}> = ({ model, t }) => {
    const priceLabel = formatModelPriceLabel(model, t)
    const contextLabel = formatContextLength(
        model.contextLength,
        t('settingsView.openRouter.unknown'),
    )
    const priceClass = model.isFree
        ? 'bg-emerald-500/15 text-emerald-300'
        : 'bg-slate-800 text-slate-300'
    const visionClass = model.supportsVision
        ? 'bg-sky-500/15 text-sky-300'
        : 'bg-slate-800 text-slate-400'
    const visionLabel = model.supportsVision
        ? t('settingsView.openRouter.badgeVision')
        : t('settingsView.openRouter.badgeTextOnly')

    return (
        <div className="flex flex-wrap gap-1.5 text-2xs">
            <span className={`rounded px-1.5 py-0.5 font-medium ${priceClass}`}>{priceLabel}</span>
            <span className={`rounded px-1.5 py-0.5 ${visionClass}`}>{visionLabel}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                {getJsonLabel(model.supportsJson, t)}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400">
                {t('settingsView.openRouter.contextBadge', { context: contextLabel })}
            </span>
        </div>
    )
}

interface OpenRouterModelRowProps {
    model: OpenRouterCatalogModel
    isSelected: boolean
    isFavorite: boolean
    onSelect: (modelId: string) => void
    onToggleFavorite: (modelId: string) => void
}

const FavoriteButton: React.FC<{
    model: OpenRouterCatalogModel
    isFavorite: boolean
    onToggleFavorite: (modelId: string) => void
    t: ReturnType<typeof useTranslation>['t']
}> = ({ model, isFavorite, onToggleFavorite, t }) => {
    const favoriteClass = isFavorite
        ? 'bg-amber-500/20 text-amber-300'
        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
    return (
        <button
            type="button"
            onClick={() => onToggleFavorite(model.id)}
            aria-pressed={isFavorite}
            aria-label={t('settingsView.openRouter.toggleFavoriteAria', { model: model.name })}
            className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${favoriteClass}`}
        >
            {isFavorite ? '*' : '+'}
        </button>
    )
}

export const OpenRouterModelRow: React.FC<OpenRouterModelRowProps> = ({
    model,
    isSelected,
    isFavorite,
    onSelect,
    onToggleFavorite,
}) => {
    const { t } = useTranslation()
    const rowClass = isSelected
        ? 'border-primary-500/70 bg-primary-500/10'
        : 'border-slate-700/60 bg-slate-900/40'

    return (
        <li className={`rounded-md border p-2.5 text-xs transition-colors ${rowClass}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                        <FavoriteButton
                            model={model}
                            isFavorite={isFavorite}
                            onToggleFavorite={onToggleFavorite}
                            t={t}
                        />
                        <span className="truncate font-semibold text-slate-100">{model.name}</span>
                    </div>
                    <p className="truncate font-mono text-2xs text-slate-400">{model.id}</p>
                    <ModelBadges model={model} t={t} />
                </div>
                <div className="flex-shrink-0">
                    <Button
                        variant={isSelected ? 'default' : 'secondary'}
                        size="sm"
                        onClick={() => onSelect(model.id)}
                        disabled={isSelected}
                    >
                        {isSelected
                            ? t('settingsView.openRouter.selected')
                            : t('settingsView.openRouter.select')}
                    </Button>
                </div>
            </div>
        </li>
    )
}
