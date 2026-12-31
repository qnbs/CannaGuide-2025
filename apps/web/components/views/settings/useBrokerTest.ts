import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MqttTestResult, MqttTestTarget } from '@/services/mqttConnectionTest'

/** `idle` until the button is pressed, and again as soon as the settings differ from the tested ones. */
export type BrokerTestState = { state: 'idle' | 'running' } | MqttTestResult

/** One test at a time; leaving the page, changing the settings or turning the sensors off ends it. */
export const useBrokerTest = (
    { brokerUrl, username, password, topicPrefix }: MqttTestTarget,
    isEnabled: boolean,
): { result: BrokerTestState; runTest: () => Promise<void> } => {
    const { t } = useTranslation()
    const [result, setResult] = useState<BrokerTestState>({ state: 'idle' })
    const runningRef = useRef<AbortController | null>(null)

    useEffect(
        () => () => {
            runningRef.current?.abort()
            runningRef.current = null
            setResult({ state: 'idle' })
        },
        [brokerUrl, username, password, topicPrefix, isEnabled],
    )

    const runTest = useCallback(async () => {
        const controller = new AbortController()
        runningRef.current?.abort()
        runningRef.current = controller
        setResult({ state: 'running' })
        const target = { brokerUrl, username, password, topicPrefix }
        const outcome = await import('@/services/mqttConnectionTest')
            .then(({ testMqttConnection }) => testMqttConnection(target, controller.signal))
            .catch(() => ({
                state: 'failed' as const,
                message: t('common.errorBoundary.partTitle'),
            }))
        if (!controller.signal.aborted) setResult(outcome)
    }, [brokerUrl, username, password, topicPrefix, t])

    return { result, runTest }
}
