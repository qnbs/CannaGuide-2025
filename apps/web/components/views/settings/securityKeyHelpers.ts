import type { TFunction } from 'i18next'
import { PROVIDER_CONFIGS, detectProviderForApiKey, type AiProvider } from '@cannaguide/ai-core'
import { CloudProviderError } from '@/services/ai/cloudProviderError'
import type { OpenRouterKeyInfo } from '@/services/ai/openRouterKeyService'
import { EgressBlockedError } from '@/services/net/egress'

const TRANSLATABLE_KEY_PREFIXES = [
    'ai.error.',
    'settingsView.security.',
    'settingsView.openRouter.',
] as const

const formatKnownKeyError = (message: string, t: TFunction): string => {
    if (message.startsWith('ai.error.rateLimited:')) {
        const seconds = message.split(':')[1] || '60'
        return t('ai.error.rateLimited', { seconds })
    }
    if (TRANSLATABLE_KEY_PREFIXES.some((prefix) => message.startsWith(prefix))) {
        return t(message)
    }
    return message
}

export const formatSecurityError = (error: unknown, fallbackKey: string, t: TFunction): string => {
    if (error instanceof EgressBlockedError) {
        return t('settingsView.security.testBlockedLocalOnly')
    }
    if (error instanceof CloudProviderError) {
        return t(error.message, error.details)
    }
    if (error instanceof Error && error.message.length > 0) {
        return formatKnownKeyError(error.message, t)
    }
    return t(fallbackKey)
}

export const getInvalidKeyMessage = (
    activeProvider: AiProvider,
    candidate: string,
    t: TFunction,
): string => {
    const detected = detectProviderForApiKey(candidate)
    if (detected && detected !== activeProvider) {
        return t('settingsView.security.wrongProviderKey', {
            provider: PROVIDER_CONFIGS[detected].label,
        })
    }
    return t('settingsView.security.invalid')
}

const formatUsdLimit = (value: number): string => value.toFixed(2)

export const formatOpenRouterKeySummary = (info: OpenRouterKeyInfo, t: TFunction): string => {
    const parts: string[] = [
        t(
            info.isFreeTier
                ? 'settingsView.security.openRouterKeySummaryFree'
                : 'settingsView.security.openRouterKeySummaryPaid',
        ),
    ]
    if (info.freeDailyRequests) {
        parts.push(
            t('settingsView.security.openRouterKeyFreeRequests', {
                remaining: info.freeDailyRequests.remaining,
                limit: info.freeDailyRequests.limit,
            }),
        )
    }
    if (typeof info.limit === 'number' && typeof info.limitRemaining === 'number') {
        parts.push(
            t('settingsView.security.openRouterKeyCreditLimit', {
                remaining: formatUsdLimit(info.limitRemaining),
                limit: formatUsdLimit(info.limit),
            }),
        )
    }
    return parts.join(' ')
}
