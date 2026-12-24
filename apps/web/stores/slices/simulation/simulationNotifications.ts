import type { AppSettings, JournalEntry, Plant, Task } from '@/types'
import { JournalEntryType } from '@/types'
import { isNotificationConsentAllowed } from '@/services/notificationConsentFence'

const isWithinQuietHours = (start: string, end: string, now = new Date()): boolean => {
    const [startHour = 0, startMinute = 0] = start.split(':').map(Number)
    const [endHour = 0, endMinute = 0] = end.split(':').map(Number)
    if (![startHour, startMinute, endHour, endMinute].every(Number.isFinite)) {
        return false
    }

    const startMinutes = startHour * 60 + startMinute
    const endMinutes = endHour * 60 + endMinute
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    if (startMinutes === endMinutes) {
        return true
    }

    if (startMinutes < endMinutes) {
        return currentMinutes >= startMinutes && currentMinutes < endMinutes
    }

    return currentMinutes >= startMinutes || currentMinutes < endMinutes
}

const showBrowserNotification = async (
    title: string,
    body: string,
    tag: string,
    plantId: string,
    mayNotify: () => boolean,
): Promise<void> => {
    if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        Notification.permission !== 'granted'
    ) {
        return
    }
    if (!mayNotify()) return

    const registration = await navigator.serviceWorker.getRegistration().catch(() => undefined)
    if (!mayNotify()) return
    if (registration) {
        await registration.showNotification(title, {
            body,
            icon: registration.scope + 'icon-192.png',
            badge: registration.scope + 'icon-192.png',
            tag,
            data: { plantId },
        })
        return
    }

    new Notification(title, { body, tag })
}

const areNotificationsMuted = (settings: AppSettings): boolean => {
    const quietHoursEnabled = settings.notifications.quietHours.enabled
    return (
        quietHoursEnabled &&
        isWithinQuietHours(
            settings.notifications.quietHours.start,
            settings.notifications.quietHours.end,
        )
    )
}

const findStageChangeEntry = (entries: JournalEntry[]): JournalEntry | undefined =>
    entries.find(
        (entry) =>
            entry.type === JournalEntryType.System && entry.notes.startsWith('Stage changed'),
    )

export const notifyPlantEvents = async (
    settings: AppSettings,
    plant: Plant,
    filteredJournalEntries: JournalEntry[],
    newProblemEntries: JournalEntry[],
    filteredTasks: Task[],
): Promise<void> => {
    const mayNotify = () =>
        isNotificationConsentAllowed(
            settings.notifications.enabled && settings.notifications.userOptedIn === true,
        )
    if (
        !settings.notifications.enabled ||
        settings.notifications.userOptedIn !== true ||
        !mayNotify() ||
        areNotificationsMuted(settings)
    ) {
        return
    }

    const stageChangeEntry = findStageChangeEntry(filteredJournalEntries)
    if (settings.notifications.stageChange && stageChangeEntry) {
        await showBrowserNotification(
            plant.name,
            stageChangeEntry.notes,
            `stage-change-${plant.id}`,
            plant.id,
            mayNotify,
        )
    }

    if (
        settings.notifications.problemDetected &&
        newProblemEntries.length > 0 &&
        newProblemEntries[0]
    ) {
        await showBrowserNotification(
            plant.name,
            newProblemEntries[0].notes,
            `problem-${plant.id}`,
            plant.id,
            mayNotify,
        )
    }

    if (settings.notifications.newTask && filteredTasks.length > 0 && filteredTasks[0]) {
        await showBrowserNotification(
            plant.name,
            filteredTasks[0].title,
            `task-${plant.id}`,
            plant.id,
            mayNotify,
        )
    }
}
