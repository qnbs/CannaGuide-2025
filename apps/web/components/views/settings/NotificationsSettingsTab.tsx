import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PhosphorIcons } from '@/components/icons/PhosphorIcons'
import { useAppDispatch, useAppSelector } from '@/stores/store'
import { selectSettings } from '@/stores/selectors'
import { setSetting } from '@/stores/slices/settingsSlice'
import {
    getNotificationPermissionState,
    requestNotificationPermission,
    type NotificationPermissionState,
} from '@/services/nativeBridgeService'
import { growReminderService } from '@/services/growReminderService'
import { platform } from '@/services/platformService'
import { Switch } from '@/components/common/Switch'
import { FormSection } from '@/components/ui/form'
import { Card } from '@/components/common/Card'
import { Input } from '@/components/ui/input'
import { SettingsRow } from './SettingsShared'

const shouldDisableSavedNotifications = (
    enabled: boolean,
    userOptedIn: boolean,
    permission: NotificationPermissionState,
): boolean => {
    if (!enabled) return false
    if (!userOptedIn) return true
    return permission !== 'granted'
}

const isCurrentPermissionRead = (
    active: boolean,
    permissionRequestInFlight: boolean,
    readSequence: number,
    currentSequence: number,
): boolean => active && !permissionRequestInFlight && readSequence === currentSequence

const NotificationsSettingsTab: React.FC = () => {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const notifications = useAppSelector(selectSettings).notifications

    const [browserPermission, setBrowserPermission] = useState<NotificationPermissionState>(() =>
        platform.isTauri
            ? 'unknown'
            : typeof Notification !== 'undefined'
              ? Notification.permission
              : 'unsupported',
    )
    const [permissionFeedback, setPermissionFeedback] = useState<'notGranted' | 'failed' | null>(
        null,
    )
    const permissionRequestInFlight = useRef(false)
    const permissionDecisionGeneration = useRef(0)
    const permissionReadSequence = useRef(0)
    const queuedEnableGeneration = useRef<number | null>(null)

    const handleSetSetting = (path: string, value: unknown) => {
        dispatch(setSetting({ path: `notifications.${path}`, value }))
    }

    const setEnabledPreference = (enabled: boolean) => {
        if (enabled) handleSetSetting('userOptedIn', true)
        handleSetSetting('enabled', enabled)
        if (!enabled) handleSetSetting('userOptedIn', false)
    }

    const applyPermissionResult = (granted: boolean, permission: NotificationPermissionState) => {
        setBrowserPermission(permission)
        if (permission !== 'granted') {
            void growReminderService.setReminderWorkerConsent(false)
            setEnabledPreference(false)
            if (permission === 'default') setPermissionFeedback('notGranted')
            else if (permission === 'unknown') setPermissionFeedback('failed')
            return
        }
        void growReminderService.setReminderWorkerConsent(granted)
        setEnabledPreference(granted)
    }

    const requestAndApplyPermission = async (requestGeneration: number) => {
        permissionRequestInFlight.current = true
        setPermissionFeedback(null)
        try {
            const granted = await requestNotificationPermission()
            const readSequence = ++permissionReadSequence.current
            const permission = await getNotificationPermissionState()
            const hasCurrentIntent =
                requestGeneration === permissionDecisionGeneration.current ||
                queuedEnableGeneration.current === permissionDecisionGeneration.current
            if (!hasCurrentIntent) return

            if (readSequence !== permissionReadSequence.current) {
                if (queuedEnableGeneration.current !== permissionDecisionGeneration.current) return

                const retryReadSequence = ++permissionReadSequence.current
                const currentPermission = await getNotificationPermissionState()
                if (
                    retryReadSequence !== permissionReadSequence.current ||
                    queuedEnableGeneration.current !== permissionDecisionGeneration.current
                ) {
                    return
                }
                queuedEnableGeneration.current = null
                applyPermissionResult(granted, currentPermission)
                return
            }
            queuedEnableGeneration.current = null
            applyPermissionResult(granted, permission)
        } catch {
            const hasCurrentIntent =
                requestGeneration === permissionDecisionGeneration.current ||
                queuedEnableGeneration.current === permissionDecisionGeneration.current
            if (!hasCurrentIntent) return
            queuedEnableGeneration.current = null
            setEnabledPreference(false)
            setPermissionFeedback('failed')
        } finally {
            permissionRequestInFlight.current = false
        }
    }

    const handleEnableToggle = (value: boolean) => {
        if (!value) {
            queuedEnableGeneration.current = null
            permissionDecisionGeneration.current += 1
            permissionReadSequence.current += 1
            void growReminderService.setReminderWorkerConsent(false)
            setPermissionFeedback(null)
            setEnabledPreference(false)
            return
        }

        if (permissionRequestInFlight.current) {
            queuedEnableGeneration.current = ++permissionDecisionGeneration.current
            setPermissionFeedback(null)
            return
        }
        if (browserPermission === 'granted') {
            setPermissionFeedback(null)
            setEnabledPreference(true)
            return
        }
        if (browserPermission === 'denied' || browserPermission === 'unsupported') return

        permissionReadSequence.current += 1
        void requestAndApplyPermission(permissionDecisionGeneration.current)
    }

    useEffect(() => {
        let active = true
        let permissionStatus: PermissionStatus | null = null
        const reconcilePermission = async () => {
            if (permissionRequestInFlight.current) return
            const readSequence = ++permissionReadSequence.current
            const permission = await getNotificationPermissionState()
            if (
                !isCurrentPermissionRead(
                    active,
                    permissionRequestInFlight.current,
                    readSequence,
                    permissionReadSequence.current,
                )
            ) {
                return
            }
            setBrowserPermission(permission)
            if (
                shouldDisableSavedNotifications(
                    notifications.enabled,
                    notifications.userOptedIn,
                    permission,
                )
            ) {
                void growReminderService.setReminderWorkerConsent(false)
                dispatch(setSetting({ path: 'notifications.enabled', value: false }))
                dispatch(setSetting({ path: 'notifications.userOptedIn', value: false }))
            }
        }
        const refreshVisiblePermission = () => {
            if (document.visibilityState === 'visible') void reconcilePermission()
        }
        const subscribeToPermissionChanges = async () => {
            if (typeof navigator === 'undefined' || !navigator.permissions?.query) return
            try {
                const status = await navigator.permissions.query({
                    name: 'notifications' as PermissionName,
                })
                if (!active) return
                if (typeof status.addEventListener !== 'function') return
                if (typeof status.removeEventListener !== 'function') return
                permissionStatus = status
                status.addEventListener('change', refreshVisiblePermission)
            } catch {
                // Focus and visibility changes remain the portable fallback.
            }
        }

        void reconcilePermission()
        void subscribeToPermissionChanges()
        window.addEventListener('focus', refreshVisiblePermission)
        document.addEventListener('visibilitychange', refreshVisiblePermission)
        return () => {
            active = false
            queuedEnableGeneration.current = null
            permissionDecisionGeneration.current += 1
            permissionReadSequence.current += 1
            permissionStatus?.removeEventListener('change', refreshVisiblePermission)
            window.removeEventListener('focus', refreshVisiblePermission)
            document.removeEventListener('visibilitychange', refreshVisiblePermission)
        }
    }, [dispatch, notifications.enabled, notifications.userOptedIn])

    const browserBlocked = browserPermission === 'denied'
    const browserUnsupported = browserPermission === 'unsupported'

    return (
        <div className="space-y-6">
            {browserBlocked && (
                <div
                    role="status"
                    aria-live="polite"
                    className="rounded-lg border border-warning/40 bg-bg-component p-3 text-sm text-warning"
                >
                    {t('settingsView.notifications.browserBlocked')}
                </div>
            )}
            {browserUnsupported && (
                <div
                    role="status"
                    aria-live="polite"
                    className="rounded-lg bg-slate-800/50 border border-slate-700/50 p-3 text-sm text-slate-400"
                >
                    {t('settingsView.notifications.browserUnsupported')}
                </div>
            )}
            {permissionFeedback && (
                <div
                    role={permissionFeedback === 'failed' ? 'alert' : 'status'}
                    aria-live={permissionFeedback === 'failed' ? 'assertive' : 'polite'}
                    className="rounded-lg border border-warning/40 bg-bg-component p-3 text-sm text-warning"
                >
                    {permissionFeedback === 'failed'
                        ? t('settingsView.notifications.permissionRequestFailed')
                        : t('settingsView.notifications.permissionNotGranted')}
                </div>
            )}
            <Card>
                <FormSection
                    title={t('settingsView.notifications.title')}
                    icon={<PhosphorIcons.Bell />}
                    defaultOpen
                >
                    <div className="sm:col-span-2 space-y-6">
                        <SettingsRow
                            label={t('settingsView.notifications.enableAll')}
                            description={t('settingsView.notifications.enableAllDesc')}
                        >
                            <Switch
                                checked={notifications.enabled}
                                onChange={(value) => void handleEnableToggle(value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.problemDetected')}>
                            <Switch
                                checked={notifications.problemDetected}
                                onChange={(value) => handleSetSetting('problemDetected', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.lowWaterWarning')}>
                            <Switch
                                checked={notifications.lowWaterWarning}
                                onChange={(value) => handleSetSetting('lowWaterWarning', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.phDriftWarning')}>
                            <Switch
                                checked={notifications.phDriftWarning}
                                onChange={(value) => handleSetSetting('phDriftWarning', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.harvestReady')}>
                            <Switch
                                checked={notifications.harvestReady}
                                onChange={(value) => handleSetSetting('harvestReady', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.newTask')}>
                            <Switch
                                checked={notifications.newTask}
                                onChange={(value) => handleSetSetting('newTask', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.stageChange')}>
                            <Switch
                                checked={notifications.stageChange}
                                onChange={(value) => handleSetSetting('stageChange', value)}
                            />
                        </SettingsRow>
                    </div>
                </FormSection>
            </Card>

            <Card>
                <FormSection
                    title={t('settingsView.notifications.quietHours')}
                    icon={<PhosphorIcons.BellSimple />}
                    defaultOpen
                >
                    <div className="sm:col-span-2 space-y-6">
                        <SettingsRow
                            label={t('settingsView.notifications.enableQuietHours')}
                            description={t('settingsView.notifications.quietHoursDesc')}
                        >
                            <Switch
                                checked={notifications.quietHours.enabled}
                                onChange={(value) => handleSetSetting('quietHours.enabled', value)}
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.quietHoursStart')}>
                            <Input
                                type="time"
                                value={notifications.quietHours.start}
                                onChange={(event) =>
                                    handleSetSetting('quietHours.start', event.target.value)
                                }
                            />
                        </SettingsRow>
                        <SettingsRow label={t('settingsView.notifications.quietHoursEnd')}>
                            <Input
                                type="time"
                                value={notifications.quietHours.end}
                                onChange={(event) =>
                                    handleSetSetting('quietHours.end', event.target.value)
                                }
                            />
                        </SettingsRow>
                    </div>
                </FormSection>
            </Card>
        </div>
    )
}

export default NotificationsSettingsTab
