import { configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { describe, expect, it } from 'vitest'
import PlantsSettingsTab from './PlantsSettingsTab'
import settingsReducer, { setSetting } from '@/stores/slices/settingsSlice'

describe('PlantsSettingsTab', () => {
    // Pest pressure was 0.04 in the number field and 0.05 on the slider next to it: the steps of
    // the slider were coarser than the values of our own profiles.
    it.each(['beginner', 'intermediate', 'expert'])(
        'has a slider step for every value of the %s profile',
        (profile) => {
            const store = configureStore({ reducer: { settings: settingsReducer } })
            store.dispatch(setSetting({ path: 'simulation.simulationProfile', value: profile }))
            const { container } = render(
                <Provider store={store}>
                    <PlantsSettingsTab />
                </Provider>,
            )
            const sliders = [...container.querySelectorAll<HTMLInputElement>('input[type="range"]')]
            // A browser moves the slider to its nearest step; the test environment does not.
            const offStep = sliders
                .map(({ value, min, step }) => (Number(value) - Number(min)) / Number(step))
                .filter((steps) => Math.abs(steps - Math.round(steps)) > 1e-6)

            expect(sliders).toHaveLength(profile === 'expert' ? 8 : 5)
            expect(offStep).toEqual([])
        },
    )
})
