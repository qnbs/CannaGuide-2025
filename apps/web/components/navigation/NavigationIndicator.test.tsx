import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { View } from '@/types'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

const mockState = vi.hoisted(() => ({
    activeView: 'plants' as View,
    setActiveView: vi.fn(),
}))

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/stores/useUIStore', () => ({
    useUIStore: (selector: (s: Record<string, unknown>) => unknown) =>
        selector({
            activeView: mockState.activeView,
            setActiveView: mockState.setActiveView,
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
        mockState.activeView = View.Plants
        mockState.setActiveView.mockReset()
        mockState.setActiveView.mockImplementation((view: View) => {
            mockState.activeView = view
        })
        vi.stubGlobal('ResizeObserver', MockResizeObserver)
    })

    afterEach(() => {
        cleanup()
        vi.unstubAllGlobals()
    })

    it('hides the SideNav indicator when switching from a main view to Help or Settings', () => {
        const { rerender } = render(<SideNav />)
        expect(screen.getByTestId('side-nav-indicator')).toBeTruthy()

        mockState.activeView = View.Help
        rerender(<SideNav />)
        expect(screen.queryByTestId('side-nav-indicator')).toBeNull()

        mockState.activeView = View.Settings
        rerender(<SideNav />)
        expect(screen.queryByTestId('side-nav-indicator')).toBeNull()

        mockState.activeView = View.Equipment
        rerender(<SideNav />)
        expect(screen.getByTestId('side-nav-indicator')).toBeTruthy()
    })

    it('hides the BottomNav indicator on Help and Settings and uses the opaque bottom-nav surface', () => {
        const { container, rerender } = render(<BottomNav />)
        expect(screen.getByTestId('bottom-nav-indicator')).toBeTruthy()
        expect(container.querySelector('.bottom-nav-surface')).toBeTruthy()

        mockState.activeView = View.Help
        rerender(<BottomNav />)
        expect(screen.queryByTestId('bottom-nav-indicator')).toBeNull()

        mockState.activeView = View.Settings
        rerender(<BottomNav />)
        expect(screen.queryByTestId('bottom-nav-indicator')).toBeNull()
    })
})
