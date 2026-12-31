import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Card } from '@/components/common/Card'

describe('Card', () => {
    it('shows its content, passes on attributes and is no button', () => {
        const ref = createRef<HTMLDivElement>()
        render(
            <Card ref={ref} className="my-class" data-testid="card">
                Content
            </Card>,
        )
        expect(screen.getByTestId('card')).toBe(ref.current)
        expect(ref.current?.textContent).toBe('Content')
        expect(ref.current?.classList.contains('my-class')).toBe(true)
        expect(screen.queryByRole('button')).toBeNull()
    })

    it('is a button for mouse and keyboard when it can be clicked', async () => {
        const onClick = vi.fn()
        render(<Card onClick={onClick}>Open</Card>)
        await userEvent.click(screen.getByRole('button', { name: 'Open' }))
        await userEvent.keyboard('{Enter}')
        expect(onClick).toHaveBeenCalledTimes(2)
    })
})
