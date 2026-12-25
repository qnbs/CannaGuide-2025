import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PhosphorIcons } from '@/components/icons/PhosphorIcons'
import { FormSection } from '@/components/ui/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/common/Card'
import { apiKeyService } from '@/services/apiKeyService'
import { aiProviderService, type AiProvider } from '@/services/aiProviderService'
import { validateOpenRouterKey } from '@/services/ai/openRouterKeyService'
import { aiRateLimiter } from '@/services/aiRateLimiter'
import { SettingsRow, SettingsSelect } from './SettingsShared'
import { CostTrackingSection } from './CostTrackingSection'
import { OpenRouterModelCatalogSection } from './OpenRouterModelCatalogSection'
import {
    formatOpenRouterKeySummary,
    formatSecurityError,
    getInvalidKeyMessage,
} from './securityKeyHelpers'

const isAbortError = (error: unknown): boolean =>
    error instanceof Error && error.name === 'AbortError'

interface KeyStatusFeedbackProps {
    hasStoredKey: boolean
    statusMessage: string | null
    statusType: 'success' | 'error'
    openRouterSummary: string | null
}

const KeyStatusFeedback: React.FC<KeyStatusFeedbackProps> = ({
    hasStoredKey,
    statusMessage,
    statusType,
    openRouterSummary,
}) => {
    const { t } = useTranslation()
    return (
        <>
            <p className="text-xs text-slate-400">
                {hasStoredKey
                    ? t('settingsView.security.stored')
                    : t('settingsView.security.notStored')}
            </p>
            {statusMessage && statusType === 'success' && (
                <p role="status" className="text-sm text-emerald-300">
                    {statusMessage}
                </p>
            )}
            {openRouterSummary && (
                <p role="status" className="text-xs text-slate-300">
                    {openRouterSummary}
                </p>
            )}
        </>
    )
}

const ProviderExtraSection: React.FC<{ provider: AiProvider }> = ({ provider }) =>
    provider === 'openrouter' ? <OpenRouterModelCatalogSection /> : null

export const GeminiSecurityCard: React.FC = () => {
    const { t } = useTranslation()
    const [apiKeyInput, setApiKeyInput] = useState('')
    const [hasStoredKey, setHasStoredKey] = useState(false)
    const [maskedStoredKey, setMaskedStoredKey] = useState<string | null>(null)
    const [statusMessage, setStatusMessage] = useState<string | null>(null)
    const [statusType, setStatusType] = useState<'success' | 'error'>('success')
    const [openRouterSummary, setOpenRouterSummary] = useState<string | null>(null)
    const keyProbeRef = useRef<AbortController | null>(null)

    const cancelPendingProbe = () => {
        keyProbeRef.current?.abort()
        keyProbeRef.current = null
    }

    useEffect(() => cancelPendingProbe, [])

    const setStatus = (message: string | null, type: 'success' | 'error' = 'success') => {
        setStatusMessage(message)
        setStatusType(type)
    }
    const [isBusy, setIsBusy] = useState(false)
    const [auditLogRevision, setAuditLogRevision] = useState(0)
    const [activeProvider, setActiveProvider] = useState<AiProvider>(
        aiProviderService.getActiveProviderId(),
    )
    const providers = useMemo(() => aiProviderService.getAllProviders(), [])
    const todayUsage = aiRateLimiter.getTodayUsage()
    const recentAuditEntries = useMemo(() => {
        const revision = auditLogRevision
        if (revision < 0) {
            return []
        }
        return aiRateLimiter.getAuditLog().slice(0, 5)
    }, [auditLogRevision])
    const keyMetadata =
        activeProvider === 'gemini'
            ? apiKeyService.getApiKeyMetadata()
            : aiProviderService.getProviderKeyMetadata(activeProvider)
    const keyRotationDue =
        activeProvider === 'gemini'
            ? apiKeyService.isApiKeyRotationDue()
            : aiProviderService.isProviderKeyRotationDue(activeProvider)

    const getErrorMessage = (error: unknown, fallbackKey: string): string =>
        formatSecurityError(error, fallbackKey, t)

    const loadKeyStatus = async (provider: AiProvider) => {
        try {
            // For Gemini use the original apiKeyService, for others use aiProviderService
            if (provider === 'gemini') {
                const key = await apiKeyService.getApiKey()
                setHasStoredKey(Boolean(key))
                setMaskedStoredKey(await apiKeyService.getMaskedApiKey())
            } else {
                const key = await aiProviderService.getProviderApiKey(provider)
                setHasStoredKey(Boolean(key))
                setMaskedStoredKey(await aiProviderService.getMaskedProviderApiKey(provider))
            }
        } catch {
            setStatus(t('settingsView.security.loadError'), 'error')
        }
    }

    useEffect(() => {
        let isMounted = true

        const load = async () => {
            try {
                if (activeProvider === 'gemini') {
                    const key = await apiKeyService.getApiKey()
                    if (isMounted) {
                        setHasStoredKey(Boolean(key))
                        setMaskedStoredKey(await apiKeyService.getMaskedApiKey())
                    }
                } else {
                    const key = await aiProviderService.getProviderApiKey(activeProvider)
                    if (isMounted) {
                        setHasStoredKey(Boolean(key))
                        setMaskedStoredKey(
                            await aiProviderService.getMaskedProviderApiKey(activeProvider),
                        )
                    }
                }
            } catch {
                if (isMounted) {
                    setStatus(t('settingsView.security.loadError'), 'error')
                }
            }
        }

        load()
        return () => {
            isMounted = false
        }
    }, [t, activeProvider])

    const handleProviderChange = (providerId: string) => {
        const provider = providers.find((p) => p.id === providerId)?.id
        if (!provider) return
        cancelPendingProbe()
        setActiveProvider(provider)
        aiProviderService.setActiveProviderId(provider)
        setApiKeyInput('')
        setStatus(null)
        setOpenRouterSummary(null)
        setHasStoredKey(false)
        setMaskedStoredKey(null)
        loadKeyStatus(provider)
    }

    const activeConfig = useMemo(
        () => aiProviderService.getProviderConfig(activeProvider),
        [activeProvider],
    )

    const getKeyAgeLabel = (updatedAt?: number | null) => {
        if (!updatedAt) {
            return t('settingsView.security.rotationUnknown')
        }

        const ageDays = Math.max(0, Math.floor((Date.now() - updatedAt) / (1000 * 60 * 60 * 24)))
        if (ageDays === 0) {
            return t('settingsView.security.rotationToday')
        }

        return t('settingsView.security.rotationAge', { days: ageDays })
    }

    const storeKey = (key: string): Promise<void> =>
        activeProvider === 'gemini'
            ? apiKeyService.saveApiKey(key)
            : aiProviderService.setProviderApiKey(activeProvider, key)

    const readMaskedKey = (): Promise<string | null> =>
        activeProvider === 'gemini'
            ? apiKeyService.getMaskedApiKey()
            : aiProviderService.getMaskedProviderApiKey(activeProvider)

    const reportSaveFailure = (error: unknown): void => {
        const reason = getErrorMessage(error, 'settingsView.security.saveError')
        const kept = hasStoredKey ? ` ${t('settingsView.security.oldKeyKept')}` : ''
        setStatus(`${reason}${kept}`, 'error')
    }

    const handleSaveApiKey = async () => {
        const trimmed = apiKeyInput.trim()
        const valid =
            activeProvider === 'gemini'
                ? apiKeyService.isValidApiKeyFormat(trimmed)
                : aiProviderService.isValidProviderKeyFormat(activeProvider, trimmed)
        if (!valid) {
            setStatus(getInvalidKeyMessage(activeProvider, trimmed, t), 'error')
            return
        }

        setIsBusy(true)
        setOpenRouterSummary(null)
        try {
            await storeKey(trimmed)
        } catch (error) {
            reportSaveFailure(error)
            setIsBusy(false)
            return
        }
        // Stored from here on: a failing read must not claim the old key is still there.
        setApiKeyInput('')
        setHasStoredKey(true)
        setStatus(t('settingsView.security.saved'))
        setMaskedStoredKey(null)
        try {
            setMaskedStoredKey(await readMaskedKey())
        } catch {
            setStatus(t('settingsView.security.loadError'), 'error')
        } finally {
            setIsBusy(false)
        }
    }

    const validateGeminiKey = async (candidate: string, signal: AbortSignal): Promise<void> => {
        const hasCandidate = candidate.length > 0
        await (hasCandidate
            ? apiKeyService.validateApiKey(candidate)
            : apiKeyService.validateStoredApiKey())
        if (signal.aborted) return
        setStatus(
            t(
                hasCandidate
                    ? 'settingsView.security.testSuccessUnsaved'
                    : 'settingsView.security.testSuccessStored',
            ),
        )
    }

    const probeOpenRouterKeyIfSelected = async (
        keyToTest: string,
        signal: AbortSignal,
    ): Promise<boolean> => {
        if (activeProvider !== 'openrouter') return true
        const info = await validateOpenRouterKey(keyToTest, signal)
        if (signal.aborted) return false
        setOpenRouterSummary(formatOpenRouterKeySummary(info, t))
        return true
    }

    const resolveValidNonGeminiKey = async (
        candidate: string,
        signal: AbortSignal,
    ): Promise<string | null> => {
        const keyToTest = candidate || (await aiProviderService.getProviderApiKey(activeProvider))
        if (signal.aborted) return null
        if (!keyToTest) {
            setStatus(t('ai.error.missingApiKey'), 'error')
            return null
        }
        if (!aiProviderService.isValidProviderKeyFormat(activeProvider, keyToTest)) {
            setStatus(getInvalidKeyMessage(activeProvider, keyToTest, t), 'error')
            return null
        }
        return keyToTest
    }

    const validateNonGeminiKey = async (candidate: string, signal: AbortSignal): Promise<void> => {
        const keyToTest = await resolveValidNonGeminiKey(candidate, signal)
        if (!keyToTest || !(await probeOpenRouterKeyIfSelected(keyToTest, signal))) return
        setStatus(
            t(
                candidate.length > 0
                    ? 'settingsView.security.testSuccessUnsaved'
                    : 'settingsView.security.testSuccessStored',
            ),
        )
    }

    const handleValidateApiKey = async () => {
        cancelPendingProbe()
        const controller = new AbortController()
        keyProbeRef.current = controller
        setIsBusy(true)
        setOpenRouterSummary(null)
        try {
            const candidate = apiKeyInput.trim()
            const run = activeProvider === 'gemini' ? validateGeminiKey : validateNonGeminiKey
            await run(candidate, controller.signal)
        } catch (error) {
            if (!controller.signal.aborted && !isAbortError(error)) {
                setStatus(getErrorMessage(error, 'settingsView.security.testError'), 'error')
            }
        } finally {
            if (keyProbeRef.current === controller) {
                keyProbeRef.current = null
                setIsBusy(false)
            }
        }
    }

    const handleClearApiKey = async () => {
        setIsBusy(true)
        try {
            if (activeProvider === 'gemini') {
                await apiKeyService.clearApiKey()
            } else {
                await aiProviderService.clearProviderApiKey(activeProvider)
            }
            setApiKeyInput('')
            setHasStoredKey(false)
            setMaskedStoredKey(null)
            setOpenRouterSummary(null)
            setStatus(t('settingsView.security.cleared'))
        } catch (error) {
            setStatus(getErrorMessage(error, 'settingsView.security.clearError'), 'error')
        } finally {
            setIsBusy(false)
        }
    }

    return (
        <Card>
            <FormSection
                title={t('settingsView.security.title')}
                icon={<PhosphorIcons.ShieldCheck />}
                defaultOpen
            >
                <div className="sm:col-span-2 space-y-4">
                    <p className="text-sm text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-md p-3">
                        {t('settingsView.security.warning')}
                    </p>
                    <p className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-md p-3">
                        {t(
                            activeProvider === 'openrouter'
                                ? 'settingsView.security.openRouterNote'
                                : 'settingsView.security.geminiFreeNote',
                        )}
                    </p>
                    <SettingsRow
                        label={t('settingsView.security.provider')}
                        description={t('settingsView.security.providerDesc')}
                    >
                        <SettingsSelect
                            value={activeProvider}
                            options={providers.map((p) => ({ value: p.id, label: p.label }))}
                            onChange={handleProviderChange}
                            // A pending save belongs to the provider that was chosen.
                            disabled={isBusy}
                        />
                    </SettingsRow>
                    <SettingsRow
                        label={t('settingsView.security.apiKey')}
                        description={t('settingsView.security.apiKeyDesc')}
                    >
                        <Input
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => {
                                cancelPendingProbe()
                                setApiKeyInput(e.target.value)
                                setStatus(null)
                                setOpenRouterSummary(null)
                            }}
                            disabled={isBusy}
                            placeholder={activeConfig.placeholder}
                            autoComplete="off"
                            spellCheck={false}
                            error={
                                statusType === 'error' ? (statusMessage ?? undefined) : undefined
                            }
                            errorId="api-key-error"
                        />
                    </SettingsRow>
                    {maskedStoredKey && (
                        <p className="text-xs text-slate-400">
                            {t('settingsView.security.maskedPrefix')}{' '}
                            <span className="font-mono">{maskedStoredKey}</span>
                        </p>
                    )}
                    <div className="rounded-md border border-slate-700/60 bg-slate-900/40 p-3 text-xs text-slate-300 space-y-1">
                        <p>
                            {t('settingsView.security.rotationLabel')}:{' '}
                            {getKeyAgeLabel(keyMetadata?.updatedAt)}
                        </p>
                        <p>{t('settingsView.security.rotationAdvice')}</p>
                        {keyRotationDue && (
                            <div className="flex items-center gap-2 mt-2 rounded-md border border-red-500/40 bg-red-500/10 p-2">
                                <span className="inline-flex items-center rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                                    {t('settingsView.security.rotationBadge')}
                                </span>
                                <p className="text-red-300 text-xs">
                                    {t('settingsView.security.rotationDue')}
                                </p>
                            </div>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            onClick={handleSaveApiKey}
                            disabled={isBusy || apiKeyInput.trim().length === 0}
                        >
                            {t('settingsView.security.save')}
                        </Button>
                        <Button
                            variant="secondary"
                            onClick={handleValidateApiKey}
                            disabled={isBusy || (!hasStoredKey && apiKeyInput.trim().length === 0)}
                        >
                            {t('settingsView.security.test')}
                        </Button>
                        <Button
                            variant="secondary"
                            onClick={handleClearApiKey}
                            disabled={isBusy || !hasStoredKey}
                        >
                            {t('settingsView.security.clear')}
                        </Button>
                        <a
                            href={activeConfig.getKeyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center rounded-lg border border-transparent px-4 py-2 font-semibold text-slate-300 transition-colors hover:bg-primary-500/10 hover:text-primary-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                            aria-label={t('settingsView.security.openAiStudio')}
                        >
                            {t('settingsView.security.openAiStudio')}
                        </a>
                    </div>
                    <KeyStatusFeedback
                        hasStoredKey={hasStoredKey}
                        statusMessage={statusMessage}
                        statusType={statusType}
                        openRouterSummary={openRouterSummary}
                    />
                    <div className="border-t border-slate-700/50 pt-3 mt-3">
                        <p className="text-xs text-muted">
                            {t('settingsView.security.usageToday', {
                                requests: todayUsage.requestCount,
                                tokens: todayUsage.totalTokens.toLocaleString(),
                                remaining: aiRateLimiter.getRemainingRequests(),
                            })}
                        </p>
                        <div className="mt-3 space-y-2">
                            <p className="text-xs font-semibold text-slate-400">
                                {t('settingsView.security.auditLog')}
                            </p>
                            {recentAuditEntries.length > 0 ? (
                                <ul className="space-y-1 text-xs text-muted">
                                    {recentAuditEntries.map((entry) => (
                                        <li key={`${entry.timestamp}-${entry.endpoint}`}>
                                            {new Date(entry.timestamp).toLocaleTimeString()} ·{' '}
                                            {entry.endpoint}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-muted">
                                    {t('settingsView.security.auditLogEmpty')}
                                </p>
                            )}
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    aiRateLimiter.clearAuditLog()
                                    setAuditLogRevision((value) => value + 1)
                                }}
                            >
                                {t('settingsView.security.clearAuditLog')}
                            </Button>
                        </div>
                    </div>
                    <ProviderExtraSection provider={activeProvider} />
                    <CostTrackingSection />
                </div>
            </FormSection>
        </Card>
    )
}
