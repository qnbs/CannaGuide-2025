import React, { memo, useMemo } from 'react'
import {
    useAlertsStore,
    type AlertBreach,
    type AlertMetric,
    type SmartAlert,
} from '@/stores/useAlertsStore'
import { PhosphorIcons } from '@/components/icons/PhosphorIcons'
import { AiDisclaimer } from '@/components/common/AiDisclaimer'
import { useTranslation } from 'react-i18next'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function metricUnit(metric: AlertMetric): string {
    switch (metric) {
        case 'temperature':
            return ' C'
        case 'humidity':
            return '%'
        case 'vpd':
            return ' kPa'
        case 'ph':
            return ''
        case 'ec':
            return ' mS/cm'
        case 'co2':
            return ' ppm'
        case 'moisture':
            return '%'
        default:
            return ''
    }
}

const METRIC_I18N_KEY: Record<AlertMetric, string> = {
    temperature: 'common.metrics.temperature',
    humidity: 'common.metrics.humidity',
    vpd: 'common.metrics.vpd',
    ph: 'common.metrics.ph',
    ec: 'common.metrics.ec',
    co2: 'common.metrics.co2',
    moisture: 'common.metrics.moisture',
}

const METRIC_FALLBACK: Record<AlertMetric, string> = {
    temperature: 'Temp',
    humidity: 'Humidity',
    vpd: 'VPD',
    ph: 'pH',
    ec: 'EC',
    co2: 'CO2',
    moisture: 'Moisture',
}

function formatValue(metric: AlertMetric, value: number): string {
    const decimals = metric === 'vpd' || metric === 'ec' ? 2 : 1
    return `${value.toFixed(decimals)}${metricUnit(metric)}`
}

function resolveAlertBreaches(alert: SmartAlert): readonly AlertBreach[] {
    if (alert.breaches && alert.breaches.length > 0) {
        return alert.breaches
    }
    return [{ metric: alert.metric, value: alert.triggerValue }]
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface ProactiveAlertBannerProps {
    plantId: string
}

export const ProactiveAlertBanner: React.FC<ProactiveAlertBannerProps> = memo(({ plantId }) => {
    const { t } = useTranslation()
    const alerts = useAlertsStore((s) => s.alerts)
    const dismissAlert = useAlertsStore((s) => s.dismissAlert)

    const activeAlerts = useMemo(
        () => alerts.filter((a) => a.plantId === plantId && !a.isDismissed),
        [alerts, plantId],
    )

    if (activeAlerts.length === 0) return null

    const formatBreach = (breach: AlertBreach): string =>
        `${t(METRIC_I18N_KEY[breach.metric], METRIC_FALLBACK[breach.metric])} ${formatValue(breach.metric, breach.value)}`

    const formatHeadline = (alert: SmartAlert): string => {
        const breaches = resolveAlertBreaches(alert)
        const criticalLabel = t('common.critical', 'critical')
        const [first] = breaches
        if (breaches.length === 1 && first) {
            const label = t(METRIC_I18N_KEY[first.metric], METRIC_FALLBACK[first.metric])
            return `${label} ${criticalLabel}: ${formatValue(first.metric, first.value)}`
        }
        return `${criticalLabel}: ${breaches.map(formatBreach).join(', ')}`
    }

    return (
        <div className="space-y-2">
            {activeAlerts.map((alert) => (
                <div
                    key={alert.id}
                    className="relative flex items-start gap-3 rounded-xl bg-amber-500/10 p-3 ring-1 ring-inset ring-amber-400/30 animate-fade-in"
                    role="alert"
                >
                    <PhosphorIcons.Sparkle
                        className="mt-0.5 h-5 w-5 shrink-0 text-amber-400"
                        aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-semibold text-amber-300">
                            {formatHeadline(alert)}
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed">{alert.aiAdvice}</p>
                        <AiDisclaimer className="mt-2 text-left" />
                    </div>
                    <button
                        type="button"
                        onClick={() => dismissAlert(alert.id)}
                        className="shrink-0 rounded-md inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-slate-400 hover:bg-slate-700/60 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                        aria-label={t('common.dismiss', 'Dismiss')}
                    >
                        <PhosphorIcons.X className="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            ))}
        </div>
    )
})

ProactiveAlertBanner.displayName = 'ProactiveAlertBanner'
