/**
 * Calendar dates without a timezone (GH #692).
 *
 * A picked day is stored as UTC midnight of that day, which is the value earlier
 * versions already wrote, and is read back as that day everywhere. A value with a
 * time of day is a real instant (the old "now" fallback) and is read in local time.
 */
const DAY_MS = 86_400_000

const isCalendarValue = (timestamp: number): boolean => timestamp % DAY_MS === 0

const pad = (value: number): string => String(value).padStart(2, '0')

const localIsoDate = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** Today on the user's own calendar, as YYYY-MM-DD. */
export const todayIsoDate = (): string => localIsoDate(new Date())

export const isoDateToTimestamp = (isoDate: string): number =>
    Date.parse(`${isoDate}T00:00:00.000Z`)

export const timestampToIsoDate = (timestamp: number): string => {
    const date = new Date(timestamp)
    if (Number.isNaN(date.getTime())) return ''
    return isCalendarValue(timestamp) ? date.toISOString().slice(0, 10) : localIsoDate(date)
}

export const formatCalendarDate = (timestamp: number): string =>
    new Date(timestamp).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(isCalendarValue(timestamp) ? { timeZone: 'UTC' } : {}),
    })

/** Whole calendar days from that date to today. */
export const calendarDaysSince = (timestamp: number): number =>
    (isoDateToTimestamp(todayIsoDate()) - isoDateToTimestamp(timestampToIsoDate(timestamp))) /
    DAY_MS
