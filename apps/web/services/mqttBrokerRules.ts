import type { IClientOptions } from 'mqtt'
import { getT } from '@/i18n'
import { EgressBlockedError, isEgressAllowed } from '@/services/net/egress'

export interface MqttBroker {
    brokerUrl: string
    username: string
    password: string
}

const parse = (url: string): URL | null => {
    try {
        return new URL(url)
    } catch {
        return null
    }
}

/** Only WebSocket addresses; a browser cannot open any other connection to a broker. */
export const isValidBrokerUrl = (url: string): boolean =>
    ['ws:', 'wss:'].includes(parse(url)?.protocol ?? '')

/**
 * Credentials never travel over an unencrypted connection. They can also be part of the
 * address (`ws://name:password@broker`), and mqtt.js sends those as well.
 */
export const sendsCredentialsInClear = ({ brokerUrl, username, password }: MqttBroker): boolean => {
    const url = parse(brokerUrl)
    if (url?.protocol !== 'ws:') return false
    return [username, password, url.username, url.password].some(Boolean)
}

/** In Local-Only Mode a broker on the user's own network is fine, one on the internet is not. */
export const isBrokerAllowed = (brokerUrl: string): boolean =>
    isEgressAllowed(brokerUrl, { allowPrivateNetwork: true })

export const blockedBrokerMessage = (brokerUrl: string): string => {
    const { destination } = new EgressBlockedError(brokerUrl)
    return String(getT()('common.egress.blockedByLocalOnly', { destination }))
}

/** Why the app must not open a connection to this broker, in the user's language, or null. */
export const brokerRefusal = (broker: MqttBroker): string | null => {
    if (!isValidBrokerUrl(broker.brokerUrl)) return String(getT()('common.mqtt.invalidBrokerUrl'))
    if (!isBrokerAllowed(broker.brokerUrl)) return blockedBrokerMessage(broker.brokerUrl)
    return sendsCredentialsInClear(broker) ? String(getT()('common.mqtt.credentialsNeedWss')) : null
}

export const CONNECT_TIMEOUT_MS = 10_000

/** The live connection and its test use the same options, or the test would prove nothing. */
export const brokerOptions = ({ username, password }: MqttBroker): IClientOptions => ({
    reconnectPeriod: 0,
    connectTimeout: CONNECT_TIMEOUT_MS,
    ...(username ? { username } : {}),
    ...(password ? { password } : {}),
})

/** Everything the sensors send below the prefix from the settings. */
export const sensorTopic = (topicPrefix: string): string => `${topicPrefix}/#`
