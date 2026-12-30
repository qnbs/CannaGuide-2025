import { Suspense } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { lazyPart } from './lazyPart'

// GH #1104: React keeps a rejected import for good, so one lost request broke a view until
// the app was reloaded.

const View = ({ name }: { name: string }) => <p>View of {name}</p>
const lost = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))

const show = (load: () => Promise<{ default: typeof View }>) => {
    const Part = lazyPart(load)
    return render(
        <ErrorBoundary>
            <Suspense fallback="loading">
                <Part name="strains" />
            </Suspense>
        </ErrorBoundary>,
    )
}

/** Long enough for every automatic attempt. */
const wait = () => act(() => vi.advanceTimersByTimeAsync(10_000))

describe('lazyPart', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.spyOn(console, 'error').mockImplementation(() => undefined)
    })
    afterEach(() => {
        vi.useRealTimers()
        vi.restoreAllMocks()
    })

    it('shows the view when only the first request was lost', async () => {
        const load = vi.fn().mockImplementationOnce(lost).mockResolvedValue({ default: View })
        show(load)
        await wait()

        expect(screen.getByText('View of strains')).toBeInTheDocument()
        expect(load).toHaveBeenCalledTimes(2)
    })

    it('gives up after three attempts and says that a part is missing', async () => {
        const load = vi.fn(lost)
        show(load)
        await wait()
        await wait()

        expect(load).toHaveBeenCalledTimes(3)
        expect(screen.getByRole('heading')).toHaveTextContent(
            'A part of the app could not be loaded.',
        )
        expect(screen.getByText(/connection may have been interrupted/)).toBeInTheDocument()
    })

    it('loads the file anew on "Try Again"', async () => {
        const load = vi.fn<() => Promise<{ default: typeof View }>>(lost)
        show(load)
        await wait()
        load.mockResolvedValue({ default: View })
        fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
        await wait()

        expect(screen.getByText('View of strains')).toBeInTheDocument()
    })

    it('loads the file anew when the user comes back to the view', async () => {
        const load = vi.fn<() => Promise<{ default: typeof View }>>(lost)
        const Part = lazyPart(load)
        const page = (
            <ErrorBoundary>
                <Suspense fallback="loading">
                    <Part name="strains" />
                </Suspense>
            </ErrorBoundary>
        )
        const { unmount } = render(page)
        await wait()
        unmount()
        load.mockResolvedValue({ default: View })
        render(page)
        await wait()

        expect(screen.getByText('View of strains')).toBeInTheDocument()
    })

    it('says so when the device is offline', async () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
        show(vi.fn(lost))
        await wait()

        expect(screen.getByText(/^You are offline/)).toBeInTheDocument()
    })

    it('does not offer to restore a backup because a file is missing', async () => {
        show(vi.fn(lost))
        await wait()

        expect(screen.getByRole('button', { name: 'Reload Application' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Try Safe Recovery' })).not.toBeInTheDocument()
    })
})
