import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { VitalBar } from './VitalBar'

vi.mock('@/stores/useUIStore', () => ({
    useUIStore: (selector: (s: Record<string, unknown>) => unknown) =>
        selector({ highlightedElement: null }),
}))

describe('VitalBar', () => {
    afterEach(() => {
        cleanup()
    })

    it('overlays the native progress bar inside the track without coloring the full progress box', () => {
        render(<VitalBar label="Health" value={100} min={80} max={100} unit="%" />)
        const progress = screen.getByRole('progressbar', { name: 'Health' })
        expect(progress.className).toContain('absolute')
        expect(progress.className).toContain('inset-0')
        expect(progress.className).toContain('bg-transparent')
        expect(progress.className).toContain('[&::-webkit-progress-value]:bg-emerald-500')
        expect(progress.className).not.toMatch(/(^|\s)bg-emerald-500(\s|$)/)

        const idealZone = screen.getByTestId('vital-ideal-zone')
        expect(idealZone.className).toContain('z-10')
        expect(idealZone.className).toContain('pointer-events-none')
        expect(progress.compareDocumentPosition(idealZone) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        )
    })

    it('uses amber for mild deviation and red for severe out-of-range values', () => {
        const { rerender } = render(<VitalBar label="Moisture" value={85} min={20} max={80} unit="%" />)
        expect(screen.getByRole('progressbar', { name: 'Moisture' }).className).toContain(
            '[&::-webkit-progress-value]:bg-amber-500',
        )

        rerender(<VitalBar label="Moisture" value={100} min={20} max={80} unit="%" />)
        expect(screen.getByRole('progressbar', { name: 'Moisture' }).className).toContain(
            '[&::-webkit-progress-value]:bg-red-500',
        )
    })
})
