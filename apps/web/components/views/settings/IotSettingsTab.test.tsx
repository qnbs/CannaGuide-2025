import { act, fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MqttTestResult, MqttTestTarget } from '@/services/mqttConnectionTest'
import { useIotStore } from '@/stores/useIotStore'
import { renderWithProviders } from '@/tests/test-utils'
import IotSettingsTab from './IotSettingsTab'

const run = vi.hoisted(() => ({ test: vi.fn() }))
vi.mock('@/services/mqttConnectionTest', () => ({ testMqttConnection: run.test }))

/** A test of the connection that ends when this file says so. */
const pendingTest = () => {
    const { promise, resolve } = Promise.withResolvers<MqttTestResult>()
    run.test.mockImplementationOnce((_target: MqttTestTarget, _signal: AbortSignal) => promise)
    return resolve
}

const press = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Test Connection' }))
    await vi.waitFor(() => expect(run.test).toHaveBeenCalled())
}
const signal = (): AbortSignal => run.test.mock.lastCall?.[1]

beforeEach(() => {
    run.test.mockReset()
    useIotStore.setState({
        brokerUrl: 'wss://broker.example.invalid',
        username: '',
        password: '',
        topicPrefix: 'tent',
        isEnabled: true,
        connectionStatus: 'disconnected',
        lastError: null,
    })
})

describe('IotSettingsTab: test of the connection (GH #675)', () => {
    it.each([
        [{ state: 'ok' }, 'The broker answered and accepts the topic of the sensors.'],
        [{ state: 'failed', message: 'Not authorized' }, 'The test failed: Not authorized'],
    ] satisfies [MqttTestResult, string][])('says what the test found: %o', async (found, text) => {
        const finish = pendingTest()
        renderWithProviders(<IotSettingsTab />)
        await press()
        expect(screen.getByRole('button', { name: 'Testing...' })).toBeDisabled()
        expect(screen.getByRole('status')).toBeEmptyDOMElement()

        await act(() => Promise.resolve(finish(found)))
        expect(screen.getByRole('status')).toHaveTextContent(text)
        expect(useIotStore.getState().connectionStatus).toBe('disconnected')
    })

    it('ends the test and forgets its result when the settings change', async () => {
        const finish = pendingTest()
        renderWithProviders(<IotSettingsTab />)
        await press()
        fireEvent.change(screen.getByLabelText('Topic Prefix'), { target: { value: 'other' } })
        expect(signal().aborted).toBe(true)
        await act(() => Promise.resolve(finish({ state: 'ok' })))
        expect(screen.getByRole('status')).toBeEmptyDOMElement()
        expect(screen.getByRole('button', { name: 'Test Connection' })).toBeEnabled()
    })

    it('ends the test when the page is left', async () => {
        pendingTest()
        const { unmount } = renderWithProviders(<IotSettingsTab />)
        await press()
        unmount()
        expect(signal().aborted).toBe(true)
    })
})
