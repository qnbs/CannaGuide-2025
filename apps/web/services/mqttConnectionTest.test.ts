import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClientSubscribeCallback, IClientOptions } from 'mqtt'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import { useIotStore } from '@/stores/useIotStore'
import { CONNECT_TIMEOUT_MS } from './mqttBrokerRules'
import { testMqttConnection } from './mqttConnectionTest'

/** The part of a broker that the test talks to; each test decides how it answers. */
const createClient = () =>
    Object.assign(new EventEmitter(), {
        end: vi.fn(),
        subscribe: vi.fn((_topic: string, _options: object, _done: ClientSubscribeCallback) => {}),
    })

const broker = vi.hoisted(() => ({ connect: vi.fn() }))
vi.mock('mqtt', () => ({ default: { connect: broker.connect } }))
vi.mock('@/i18n', () => ({ getT: () => (key: string) => key }))

const TARGET = {
    brokerUrl: 'wss://broker.example.invalid:8884',
    username: 'grower',
    password: '',
    topicPrefix: 'tent',
}

/** A refused login, as mqtt.js reports it. */
const refusal = (code: number) =>
    Object.assign(new Error('Connection refused: Not authorized'), { code })

let client = createClient()

const start = (target = TARGET) => {
    const controller = new AbortController()
    return { controller, result: testMqttConnection(target, controller.signal) }
}

/** The broker accepts the login and answers the subscription with this quality of service. */
const answer = (qos: 0 | 128, error: Error | null = null) => {
    client.emit('connect')
    client.subscribe.mock.lastCall?.[2](error, [{ topic: 'tent/#', qos }])
}

beforeEach(() => {
    vi.useFakeTimers()
    client = createClient()
    broker.connect.mockReset().mockImplementation((_url: string, options: IClientOptions) => {
        // mqtt.js gives up by itself after the same time, with a message in English.
        const giveUp = () => client.emit('error', new Error('connack timeout'))
        const timer = setTimeout(giveUp, options.connectTimeout)
        client.end.mockImplementation(() => clearTimeout(timer))
        return client
    })
})

afterEach(() => {
    vi.useRealTimers()
    setLocalOnlyMode(false)
})

describe('testMqttConnection (GH #675)', () => {
    it('succeeds only after the broker accepted the login and the topic', async () => {
        const settled = vi.fn()
        const { result } = start()
        void result.then(settled)
        await vi.advanceTimersByTimeAsync(5_000)
        expect(settled).not.toHaveBeenCalled()

        answer(0)
        await expect(result).resolves.toEqual({ state: 'ok' })
        expect(client.subscribe.mock.lastCall?.[0]).toBe('tent/#')
        const options: IClientOptions = broker.connect.mock.lastCall?.[1]
        expect(options).toMatchObject({ username: 'grower', reconnectPeriod: 0 })
        expect(options).not.toHaveProperty('password')
    })

    it.each([
        [
            'refuses the login',
            () => client.emit('error', refusal(5)),
            'settingsView.iot.testLoginRefused',
        ],
        [
            'refuses the connection',
            () => client.emit('error', refusal(0x8a)),
            'settingsView.iot.testRefused',
        ],
        [
            'cannot be reached',
            () => client.emit('error', new Error('WebSocket error')),
            'common.mqtt.connectionFailed',
        ],
        ['closes the connection', () => client.emit('close'), 'common.mqtt.connectionFailed'],
        ['refuses the topic', () => answer(128), 'settingsView.iot.testTopicRefused'],
        [
            'fails on the topic',
            () => answer(0, new Error('x')),
            'settingsView.iot.testTopicRefused',
        ],
        [
            'stays silent',
            () => vi.advanceTimersByTime(CONNECT_TIMEOUT_MS),
            'settingsView.iot.testNoAnswer',
        ],
    ])('fails when the broker %s, and closes its connection', async (_name, act, message) => {
        const { result } = start()
        act()
        await expect(result).resolves.toEqual({ state: 'failed', message })
        expect(client.end).toHaveBeenCalledWith(true)
        expect(vi.getTimerCount()).toBe(0)
    })

    it.each([
        ['an address that is no broker', { brokerUrl: 'https://x.invalid' }, 'invalidBrokerUrl'],
        [
            'a login without encryption',
            { brokerUrl: 'ws://192.168.1.2:9001' },
            'credentialsNeedWss',
        ],
        [
            'a login inside an address without encryption',
            { brokerUrl: 'ws://grower:secret@192.168.1.2:9001', username: '' },
            'credentialsNeedWss',
        ],
    ])('does not connect for %s', async (_name, change, key) => {
        const { result } = start({ ...TARGET, ...change })
        await expect(result).resolves.toEqual({ state: 'failed', message: `common.mqtt.${key}` })
        expect(broker.connect).not.toHaveBeenCalled()
    })

    it('sends nothing to the internet in Local-Only Mode, but still tests the own network', async () => {
        setLocalOnlyMode(true)
        const message = 'common.egress.blockedByLocalOnly'
        await expect(start().result).resolves.toEqual({ state: 'failed', message })
        expect(broker.connect).not.toHaveBeenCalled()

        const { result } = start({ ...TARGET, brokerUrl: 'wss://192.168.1.2:9001' })
        answer(0)
        await expect(result).resolves.toEqual({ state: 'ok' })
    })

    it('stops at once when the mode is switched on or the page is left', async () => {
        const blocked = start()
        setLocalOnlyMode(true)
        await expect(blocked.result).resolves.toMatchObject({ state: 'failed' })
        expect(client.end).toHaveBeenCalledTimes(1)

        setLocalOnlyMode(false)
        const left = start()
        left.controller.abort()
        await expect(left.result).resolves.toEqual({ state: 'aborted' })
        expect(client.end).toHaveBeenCalledTimes(2)
    })

    it('leaves the status of the live connection alone, also when an answer comes late', async () => {
        useIotStore.getState().setConnectionStatus('error', 'from the live connection')
        const { result } = start()
        vi.advanceTimersByTime(CONNECT_TIMEOUT_MS)
        await result
        answer(0)
        expect(useIotStore.getState()).toMatchObject({
            connectionStatus: 'error',
            lastError: 'from the live connection',
        })
    })

    it('does not take over the client id of the live connection from the address', () => {
        const brokerUrl = 'wss://broker.example.invalid/mqtt?clientId=tent'
        start({ ...TARGET, brokerUrl })
        // mqtt.js reads the id from `query`, and options win over the address.
        expect(broker.connect).toHaveBeenCalledWith(
            brokerUrl,
            expect.objectContaining({ query: {} }),
        )
    })

    it('reports a connection that cannot even be opened', async () => {
        broker.connect.mockImplementation(() => {
            throw new Error('blocked by the page')
        })
        const message = 'common.mqtt.connectionFailed'
        await expect(start().result).resolves.toEqual({ state: 'failed', message })
        expect(vi.getTimerCount()).toBe(0)
    })
})
