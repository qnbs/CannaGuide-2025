import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { ProactiveAlertBanner } from '@/components/views/plants/ProactiveAlertBanner'
import { useAlertsStore } from '@/stores/useAlertsStore'

describe('ProactiveAlertBanner', () => {
    beforeEach(() => {
        useAlertsStore.getState().clearAlerts()
    })

    it('renders all breached metrics, the shared AiDisclaimer, and an accessible dismiss button', () => {
        useAlertsStore.getState().addAlert({
            id: 'alert-multi-1',
            timestamp: Date.now(),
            metric: 'temperature',
            triggerValue: 35,
            breaches: [
                { metric: 'temperature', value: 35 },
                { metric: 'humidity', value: 90 },
            ],
            aiAdvice: 'Increase exhaust airflow and lower temperature.',
            isDismissed: false,
            plantId: 'plant-1',
            plantName: 'Northern Lights',
            growId: 'default-grow',
            growName: 'Main Grow',
        })

        render(<ProactiveAlertBanner plantId="plant-1" />)

        const alert = screen.getByRole('alert')
        expect(alert.textContent).toContain('35.0 C')
        expect(alert.textContent).toContain('90.0%')
        expect(alert.textContent).toContain('Increase exhaust airflow and lower temperature.')
        expect(screen.getByTestId('ai-disclaimer')).toBeInTheDocument()

        const dismissButton = screen.getByRole('button', { name: /dismiss/i })
        fireEvent.click(dismissButton)
        expect(screen.queryByRole('alert')).toBeNull()
    })
})
