import mqtt from 'mqtt'
import type { MqttClient } from 'mqtt'
import { getT } from '@/i18n'
import { onLocalOnlyModeChange } from '@/services/localOnlyModeService'
import { isLoginRefusal, permanentConnackRefusal } from '@/services/mqttConnackRefusal'
import {
    blockedBrokerMessage,
    brokerOptions,
    brokerRefusal,
    CONNECT_TIMEOUT_MS,
    isBrokerAllowed,
    sensorTopic,
    type MqttBroker,
} from '@/services/mqttBrokerRules'

/** A grant of 0x80 or more is a refusal of the topic. */
const FIRST_REFUSED_GRANT = 0x80

export interface MqttTestTarget extends MqttBroker {
    topicPrefix: string
}

/** `aborted` is a test that the page or the user gave up; it says nothing about the broker. */
export type MqttTestResult = { state: 'ok' | 'aborted' } | { state: 'failed'; message: string }

const failed = (message: string): MqttTestResult => ({ state: 'failed', message })
const text = (key: string, values: { code?: number } = {}): string => String(getT()(key, values))

/** The messages of mqtt.js are English only, so the reason comes from the code. */
const reasonOf = (error: Error): string => {
    console.debug('[MQTT] Connection test failed:', error.message)
    const code = permanentConnackRefusal(error)
    if (code === null) return text('common.mqtt.connectionFailed')
    if (isLoginRefusal(code)) return text('settingsView.iot.testLoginRefused')
    return text('settingsView.iot.testRefused', { code })
}

/** Connected alone is not enough: a broker can accept the login and refuse the topic. */
const checkTopic = (client: MqttClient, topic: string, done: (r: MqttTestResult) => void): void => {
    client.subscribe(topic, { qos: 0 }, (error, granted) => {
        const refused = granted?.some(({ qos }) => qos >= FIRST_REFUSED_GRANT)
        if (error || refused) done(failed(text('settingsView.iot.testTopicRefused')))
        else done({ state: 'ok' })
    })
}

/** Runs the test on an open client; `finish` may be called more than once, the first one counts. */
const listen = (client: MqttClient, topic: string, finish: (r: MqttTestResult) => void): void => {
    client.on('connect', () => checkTopic(client, topic, finish))
    client.on('error', (error) => finish(failed(reasonOf(error))))
    client.on('close', () => finish(failed(text('common.mqtt.connectionFailed'))))
}

/** Ends a running test early; gives back what stops listening. */
const watchForEnd = (
    { brokerUrl }: MqttBroker,
    signal: AbortSignal,
    finish: (r: MqttTestResult) => void,
): (() => void) => {
    const giveUp = (): void => finish({ state: 'aborted' })
    const timer = setTimeout(
        () => finish(failed(text('settingsView.iot.testNoAnswer'))),
        CONNECT_TIMEOUT_MS,
    )
    const stopWatchingMode = onLocalOnlyModeChange(() => {
        if (!isBrokerAllowed(brokerUrl)) finish(failed(blockedBrokerMessage(brokerUrl)))
    })
    signal.addEventListener('abort', giveUp)
    return () => {
        clearTimeout(timer)
        stopWatchingMode()
        signal.removeEventListener('abort', giveUp)
    }
}

const runTest = (target: MqttTestTarget, signal: AbortSignal): Promise<MqttTestResult> =>
    new Promise((resolve) => {
        let client: MqttClient | null = null
        const finish = (result: MqttTestResult): void => {
            stopWatching()
            client?.end(true)
            resolve(result)
        }
        // Before connecting: mqtt.js has a timer of the same length, and its message is English only.
        const stopWatching = watchForEnd(target, signal, finish)
        try {
            client = mqtt.connect(target.brokerUrl, {
                ...brokerOptions(target),
                // mqtt.js takes a client id from the query of the address. With the same id the
                // broker would close the live connection, so the test always uses one of its own.
                query: {},
            })
            listen(client, sensorTopic(target.topicPrefix), finish)
        } catch {
            finish(failed(text('common.mqtt.connectionFailed')))
        }
    })

/**
 * Opens one connection of its own, subscribes to the topic of the sensors and closes it again.
 * The connection that receives the readings, and the status it shows, stay untouched.
 */
export const testMqttConnection = (
    target: MqttTestTarget,
    signal: AbortSignal,
): Promise<MqttTestResult> => {
    const refusal = brokerRefusal(target)
    if (refusal !== null) return Promise.resolve(failed(refusal))
    if (signal.aborted) return Promise.resolve({ state: 'aborted' })
    return runTest(target, signal)
}
