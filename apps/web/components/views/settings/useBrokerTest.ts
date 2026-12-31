import { useCallback, useEffect, useRef, useState } from 'react'
import type { MqttTestResult, MqttTestTarget } from '@/services/mqttConnectionTest'

/** `idle` until the button is pressed, and again as soon as the settings differ from the tested ones. */
export type BrokerTestState = { state: 'idle' | 'running' } | MqttTestResult

/** One test at a time; leaving the page or changing the settings ends it. */
export const useBrokerTest = ({ brokerUrl, username, password, topicPrefix }: MqttTestTarget) => {
    const [result, setResult] = useState<BrokerTestState>({ state: 'idle' })
    const runningRef = useRef<AbortController | null>(null)

    useEffect(
        () => () => {
            runningRef.current?.abort()
            runningRef.current = null
            setResult({ state: 'idle' })
        },
        [brokerUrl, username, password, topicPrefix],
    )

    const runTest = useCallback(async () => {
        const controller = new AbortController()
        runningRef.current?.abort()
        runningRef.current = controller
        setResult({ state: 'running' })
        const { testMqttConnection } = await import('@/services/mqttConnectionTest')
        const target = { brokerUrl, username, password, topicPrefix }
        const outcome = await testMqttConnection(target, controller.signal)
        if (!controller.signal.aborted) setResult(outcome)
    }, [brokerUrl, username, password, topicPrefix])

    return { result, runTest }
}
