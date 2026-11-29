import type { AppSettings } from '@/types'
import { defaultSettings } from '@/stores/slices/settingsSlice'

/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */

const isObject = (item: unknown): item is Record<string, unknown> =>
    !!item && typeof item === 'object' && !Array.isArray(item)

const disableNotificationsWithoutOptIn = (output: Record<string, unknown>): void => {
    const notifications = isObject(output.notifications)
        ? output.notifications
        : structuredClone(defaultSettings.notifications)
    notifications.enabled = false
    notifications.userOptedIn = false
    output.notifications = notifications
}

const applyNotificationOptIn = (
    persisted: Partial<AppSettings>,
    output: Record<string, unknown>,
): void => {
    if (!isObject(persisted)) {
        disableNotificationsWithoutOptIn(output)
        return
    }
    const persistedNotifications = persisted.notifications
    if (!isObject(persistedNotifications)) {
        disableNotificationsWithoutOptIn(output)
        return
    }
    if (persistedNotifications.userOptedIn === true) return
    disableNotificationsWithoutOptIn(output)
}

export const deepMergeSettings = (persisted: Partial<AppSettings>): AppSettings => {
    const blockedMergeKeys = new Set(['__proto__', 'constructor', 'prototype'])
    const isSafeMergeKey = (key: string): boolean => !blockedMergeKeys.has(key)

    const output = structuredClone(defaultSettings) as unknown as Record<string, unknown>

    function merge(target: Record<string, unknown>, source: Record<string, unknown>) {
        for (const [key, sourceValue] of Object.entries(source)) {
            if (!isSafeMergeKey(key)) continue
            if (!Object.prototype.hasOwnProperty.call(target, key)) continue

            if (isObject(sourceValue)) {
                const currentTargetValue = target[key]
                if (!isObject(currentTargetValue)) {
                    continue
                }
                merge(target[key] as Record<string, unknown>, sourceValue)
            } else if (sourceValue !== undefined) {
                target[key] = sourceValue
            }
        }
    }
    if (isObject(persisted)) {
        merge(output, persisted)
    }

    applyNotificationOptIn(persisted, output)

    const simulationSettings = (output as Record<string, unknown>).simulation as
        Record<string, unknown> | undefined
    if (
        simulationSettings &&
        Object.prototype.hasOwnProperty.call(simulationSettings, 'speedMultiplier')
    ) {
        delete simulationSettings.speedMultiplier
    }

    return output as unknown as AppSettings
}
