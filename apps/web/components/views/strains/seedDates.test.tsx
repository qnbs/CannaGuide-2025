// GH #692: an acquired date is a calendar date; every view must show the day that was picked.
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calendarDaysSince, isoDateToTimestamp, timestampToIsoDate } from '@/services/calendarDate'
import { csvExportService } from '@/services/csvExportService'
import type { SeedInventoryEntry } from '@/types'
import { SeedEntryCard } from './SeedEntryCard'
import { SeedEntryForm } from './SeedEntryForm'
import { SeedVaultPollenLog } from './SeedVaultPollenLog'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@/data/strains', () => ({ allStrainsData: [] }))
const pollen = vi.hoisted(() => ({ records: [] as unknown[], dispatch: vi.fn() }))
vi.mock('@/stores/store', () => ({
    useAppDispatch: () => pollen.dispatch,
    useAppSelector: () => pollen.records,
}))
vi.mock('@/stores/slices/breedingSlice', async (importOriginal) => ({
    ...(await importOriginal<Record<string, unknown>>()),
    selectPollenRecords: vi.fn(),
    addPollenRecord: (record: unknown) => ({ type: 'pollen/add', payload: record }),
    removePollenRecord: vi.fn(),
}))

const HOUR = 3_600_000
const UTC_MIDNIGHT = Date.UTC(2026, 9, 28)
const shown = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
}).format(UTC_MIDNIGHT)

const entry = (acquiredAt: number): SeedInventoryEntry => ({
    id: 's1',
    strainId: '',
    strainName: 'Test',
    quantity: 3,
    seedType: 'Feminized',
    breeder: '',
    quality: 0,
    acquiredAt,
})

const dateInput = (container: HTMLElement): HTMLInputElement => {
    const input = container.querySelector<HTMLInputElement>('input[type="date"]')
    if (!input) throw new Error('no date input')
    return input
}

const renderForm = (stored?: SeedInventoryEntry) => {
    const onSave = vi.fn<(saved: SeedInventoryEntry) => void>()
    const view = render(
        <SeedEntryForm
            mode={stored ? 'edit' : 'add'}
            entry={stored}
            onSave={onSave}
            onCancel={vi.fn()}
        />,
    )
    return { ...view, onSave }
}

const renderCard = (stored: SeedInventoryEntry) => {
    const noop = vi.fn()
    render(
        <SeedEntryCard
            entry={stored}
            onAdjust={noop}
            onRemove={noop}
            onEdit={noop}
            onConsume={noop}
            bulkMode={false}
            selected={false}
            onToggleSelect={noop}
        />,
    )
    fireEvent.click(screen.getByText('Test'))
}

/**
 * The suite runs in worker threads, where setting process.env.TZ has no effect, so
 * the viewer's zone is simulated through the local-time accessors the code reads.
 */
const viewFrom = (offsetHours: number): void => {
    const local = (date: Date) => new Date(date.getTime() + offsetHours * HOUR)
    for (const [getter, utcGetter] of [
        ['getFullYear', 'getUTCFullYear'],
        ['getMonth', 'getUTCMonth'],
        ['getDate', 'getUTCDate'],
    ] as const) {
        vi.spyOn(Date.prototype, getter).mockImplementation(function (this: Date) {
            return local(this)[utcGetter]()
        })
    }
    const format = Date.prototype.toLocaleDateString
    vi.spyOn(Date.prototype, 'toLocaleDateString').mockImplementation(function (
        this: Date,
        locales?: Intl.LocalesArgument,
        options?: Intl.DateTimeFormatOptions,
    ) {
        if (options?.timeZone) return format.call(this, locales, options)
        return format.call(local(this), locales, { ...options, timeZone: 'UTC' })
    })
}

/** The instant at which the viewer's clock reads this time on 28 October 2026. */
const onThe28th = (offsetHours: number, hour: number): number =>
    UTC_MIDNIGHT + (hour + 0.5 - offsetHours) * HOUR

afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
})

describe.each([
    ['Los Angeles', -7],
    ['Berlin', 1],
    ['Tokyo', 9],
])('seed dates seen from %s', (_city, offset) => {
    beforeEach(() => viewFrom(offset))

    it('stores the picked day and shows it again in the list and the editor', () => {
        const { container, onSave } = renderForm(entry(0))
        fireEvent.change(dateInput(container), { target: { value: '2026-10-28' } })
        fireEvent.click(screen.getByText('strainsView.seedVault.save'))
        const saved = onSave.mock.calls[0]?.[0]
        expect(saved?.acquiredAt).toBe(UTC_MIDNIGHT)
        cleanup()

        renderCard(entry(UTC_MIDNIGHT))
        expect(screen.getByText(shown)).toBeInTheDocument()
        cleanup()

        expect(dateInput(renderForm(entry(UTC_MIDNIGHT)).container).value).toBe('2026-10-28')
    })

    it('offers the local day as the default, just before and after midnight', () => {
        for (const hour of [0, 23]) {
            vi.useFakeTimers({ now: onThe28th(offset, hour) })
            expect(dateInput(renderForm().container).value).toBe('2026-10-28')
            cleanup()
        }
    })

    it('records and shows pollen collection dates as calendar days', () => {
        pollen.records = [
            { id: 'p1', donorStrainName: 'Donor', collectedAt: UTC_MIDNIGHT, viable: true },
        ]
        pollen.dispatch.mockClear()
        vi.useFakeTimers({ now: onThe28th(offset, offset < 0 ? 23 : 0) })
        const { container } = render(<SeedVaultPollenLog />)
        fireEvent.click(
            screen.getByText('strainsView.seedVault.pollenSection.title', { exact: false }),
        )
        expect(screen.getByText(shown, { exact: false })).toBeInTheDocument()

        fireEvent.click(screen.getByText('strainsView.seedVault.pollenSection.addRecord'))
        expect(dateInput(container).value).toBe('2026-10-28')

        const donor = container.querySelector<HTMLInputElement>('input[type="text"]')
        if (!donor) throw new Error('no donor input')
        fireEvent.change(donor, { target: { value: 'Donor' } })
        fireEvent.click(screen.getByText('strainsView.seedVault.save'))
        expect(pollen.dispatch.mock.calls[0]?.[0]).toMatchObject({
            payload: { collectedAt: UTC_MIDNIGHT },
        })

        // The reset form offers the local day again.
        fireEvent.click(screen.getByText('strainsView.seedVault.pollenSection.addRecord'))
        expect(dateInput(container).value).toBe('2026-10-28')
    })

    it('exports the picked day', () => {
        const csv = csvExportService.exportSeeds([entry(UTC_MIDNIGHT)])

        expect(csv).toContain(',2026-10-28,')
    })

    it('counts the shelf life in calendar days', () => {
        // Two years are 730.5 days: day 730 is still good, day 731 is not.
        vi.useFakeTimers({ now: onThe28th(offset, 23) })
        renderCard(entry(UTC_MIDNIGHT - 730 * 86_400_000))
        expect(screen.getByText('strainsView.seedVault.viabilityGood')).toBeInTheDocument()
        cleanup()

        renderCard(entry(UTC_MIDNIGHT - 731 * 86_400_000))
        expect(screen.getByText('strainsView.seedVault.viabilityDeclining')).toBeInTheDocument()
    })
})

// The old "now" fallback stored an instant, not a picked day: it reads in local time.
describe.each([
    ['Los Angeles', -7],
    ['Berlin', 1],
    ['Tokyo', 9],
])('a stored time of day seen from %s', (_city, offset) => {
    beforeEach(() => viewFrom(offset))

    it.each([0, 23])('is the local day at hour %i', (hour) => {
        expect(timestampToIsoDate(onThe28th(offset, hour))).toBe('2026-10-28')
    })

    it('keeps that day when the entry is saved again', () => {
        const { container, onSave } = renderForm(entry(onThe28th(offset, 23)))
        expect(dateInput(container).value).toBe('2026-10-28')

        fireEvent.click(screen.getByText('strainsView.seedVault.save'))
        expect(onSave.mock.calls[0]?.[0]?.acquiredAt).toBe(UTC_MIDNIGHT)
    })
})

describe('calendar date edges', () => {
    it('reads an unusable value as no date', () => {
        expect(timestampToIsoDate(Number.NaN)).toBe('')
    })

    it.each(['2028-02-29', '2026-12-31', '2027-01-01'])('keeps %s', (day) => {
        expect(timestampToIsoDate(isoDateToTimestamp(day))).toBe(day)
    })

    it('counts the leap day', () => {
        vi.useFakeTimers({ now: Date.UTC(2028, 2, 1, 12) })
        viewFrom(0)

        expect(calendarDaysSince(isoDateToTimestamp('2028-02-28'))).toBe(2)
    })
})
