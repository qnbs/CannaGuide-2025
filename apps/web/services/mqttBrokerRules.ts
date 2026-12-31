import { getT } from '@/i18n'
import { EgressBlockedError, isEgressAllowed } from '@/services/net/egress'

export interface MqttBroker {
    brokerUrl: string
    username: string
    password: string
}

const protocolOf = (url: string): string | null => {
    try {
        return new URL(url).protocol
    } catch {
        return null
    }
}

/** Only WebSocket addresses; a browser cannot open any other connection to a broker. */
export const isValidBrokerUrl = (url: string): boolean =>
    ['ws:', 'wss:'].includes(protocolOf(url) ?? '')

/** Credentials never travel over an unencrypted connection. */
export const sendsCredentialsInClear = ({ brokerUrl, username, password }: MqttBroker): boolean =>
    protocolOf(brokerUrl) === 'ws:' && Boolean(username || password)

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
