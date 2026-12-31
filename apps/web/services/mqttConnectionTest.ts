import mqtt from 'mqtt'
import type { IClientOptions, MqttClient } from 'mqtt'
import { getT } from '@/i18n'
import { onLocalOnlyModeChange } from '@/services/localOnlyModeService'
import {
    blockedBrokerMessage,
    brokerRefusal,
    isBrokerAllowed,
    type MqttBroker,
} from '@/services/mqttBrokerRules'

export const TEST_TIMEOUT_MS = 10_000

/** A grant of 0x80 or more is a refusal of the topic. */
const FIRST_REFUSED_GRANT = 0x80

export interface MqttTestTarget extends MqttBroker {
    topicPrefix: string
}

/** `aborted` is a test that the page or the user gave up; it says nothing about the broker. */
export type MqttTestResult = { state: 'ok' | 'aborted' } | { state: 'failed'; message: string }

const failed = (message: string): MqttTestResult => ({ state: 'failed', message })
const text = (key: string): string => String(getT()(key))

const optionsFor = ({ username, password }: MqttBroker): IClientOptions => ({
    reconnectPeriod: 0,
    connectTimeout: TEST_TIMEOUT_MS,
    ...(username ? { username } : {}),
    ...(password ? { password } : {}),
})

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
    const lost = (): void => finish(failed(text('common.mqtt.connectionFailed')))
    client.on('connect', () => checkTopic(client, topic, finish))
    client.on('error', ({ message }) => (message ? finish(failed(message)) : lost()))
    client.on('close', lost)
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
        TEST_TIMEOUT_MS,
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
        const client = mqtt.connect(target.brokerUrl, optionsFor(target))
        const stopWatching = watchForEnd(target, signal, (result) => finish(result))
        const finish = (result: MqttTestResult): void => {
            stopWatching()
            client.end(true)
            resolve(result)
        }
        listen(client, `${target.topicPrefix}/#`, finish)
    })

/**
 * Opens one connection of its own, subscribes to the topic of the sensors and closes it again.
 * The connection that receives the readings, and the status it shows, stay untouched.
 */
export const testMqttConnection = async (
    target: MqttTestTarget,
    signal: AbortSignal,
): Promise<MqttTestResult> => {
    const refusal = brokerRefusal(target)
    if (refusal !== null) return failed(refusal)
    if (signal.aborted) return { state: 'aborted' }
    try {
        return await runTest(target, signal)
    } catch {
        return failed(text('common.mqtt.connectionFailed'))
    }
}
