import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { View } from '@/types'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

let mockActiveView: View = View.Plants
const mockSetActiveView = vi.fn((view: View) => {
    mockActiveView = view
})

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/stores/useUIStore', () => ({
    useUIStore: (selector: (s: Record<string, unknown>) => unknown) =>
        selector({
            activeView: mockActiveView,
            setActiveView: mockSetActiveView,
        }),
}))

vi.mock('@/components/common/GrowSwitcher', () => ({
    GrowSwitcher: () => null,
}))

class MockResizeObserver {
    observe = vi.fn()
    unobserve = vi.fn()
    disconnect = vi.fn()
}

describe('Navigation active indicator and bottom bar surface', () => {
    beforeEach(() => {
        mockActiveView = View.Plants
        mockSetActiveView.mockClear()
        vi.stubGlobal('ResizeObserver', MockResizeObserver)
    })

    afterEach(() => {
        cleanup()
        vi.unstubAllGlobals()
    })

    it('hides the SideNav indicator when switching from a main view to Help or Settings', () => {
        const { rerender } = render(<SideNav />)
        expect(screen.getByTestId('side-nav-indicator')).toBeTruthy()

        mockActiveView = View.Help
        rerender(<SideNav />)
        expect(screen.queryByTestId('side-nav-indicator')).toBeNull()

        mockActiveView = View.Settings
        rerender(<SideNav />)
        expect(screen.queryByTestId('side-nav-indicator')).toBeNull()

        mockActiveView = View.Equipment
        rerender(<SideNav />)
        expect(screen.getByTestId('side-nav-indicator')).toBeTruthy()
    })

    it('hides the BottomNav indicator on Help and Settings and uses the opaque bottom-nav surface', () => {
        const { container, rerender } = render(<BottomNav />)
        expect(screen.getByTestId('bottom-nav-indicator')).toBeTruthy()
        expect(container.querySelector('.bottom-nav-surface')).toBeTruthy()

        mockActiveView = View.Help
        rerender(<BottomNav />)
        expect(screen.queryByTestId('bottom-nav-indicator')).toBeNull()

        mockActiveView = View.Settings
        rerender(<BottomNav />)
        expect(screen.queryByTestId('bottom-nav-indicator')).toBeNull()
    })
})
