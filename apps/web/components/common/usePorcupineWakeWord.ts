import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { porcupineKeyService } from '@/services/porcupineKeyService'
import { porcupineWakeWordService } from '@/services/porcupineWakeWordService'
import { voiceTelemetryService } from '@/services/voiceTelemetryService'
import { wakeWordAllowed } from './voiceRecognition'

type Ref<T> = { current: T }

const PORCUPINE_MISSING_KEY = 'common.voiceControl.errors.porcupineMissingKey'
const PORCUPINE_START_FAILED = 'common.voiceControl.errors.porcupineStartFailed'

export interface UsePorcupineWakeWordOptions {
    wakeWordEngine: string
    legacyPorcupineKey: string | null
    porcupineKeyword: string
    hotwordEnabled: boolean
    isAvailable: boolean
    isListening: boolean
    speechBlocked: boolean
    recoveryRevision: number
    activateFromHotword: () => void
    enqueuePorcupine: (step: () => Promise<unknown>) => void
    releasePorcupine: () => Promise<void>
    setVoiceStatusMessage: (message: string | null) => void
    addNotification: (notification: { message: string; type: 'info' | 'error' }) => void
    translate: (key: string) => string
    porcupineConfigRef: Ref<string | null>
    porcupineWasScheduledRef: Ref<boolean>
    statusMessageRef: Ref<string | null>
}

interface FailureReporter {
    lastFailureRef: Ref<string | null>
    statusMessageRef: Ref<string | null>
    setVoiceStatusMessage: (message: string | null) => void
    addNotification: (notification: { message: string; type: 'info' | 'error' }) => void
    translate: (key: string) => string
}

interface PorcupineAttempt {
    configuration: string
    keyword: string
    legacyKey: string | null
    isDisposed: () => boolean
    configRef: Ref<string | null>
    releasePorcupine: () => Promise<void>
    activateFromHotword: () => void
    reporter: FailureReporter
}

const reportPorcupineFailure = (
    reporter: FailureReporter,
    configuration: string,
    errorKey: string,
): void => {
    const failureToken = `${configuration}:${errorKey}`
    if (reporter.lastFailureRef.current === failureToken) return
    reporter.lastFailureRef.current = failureToken
    const message = reporter.translate(errorKey)
    reporter.setVoiceStatusMessage(message)
    reporter.addNotification({ message, type: 'error' })
}

const clearPorcupineFailure = (reporter: FailureReporter): void => {
    reporter.lastFailureRef.current = null
    const current = reporter.statusMessageRef.current
    const missingText = reporter.translate(PORCUPINE_MISSING_KEY)
    const failedText = reporter.translate(PORCUPINE_START_FAILED)
    if (current === missingText || current === failedText) {
        reporter.setVoiceStatusMessage(null)
    }
}

const resolvePorcupineKey = async (legacyKey: string | null): Promise<string | null> => {
    const storedKey = await porcupineKeyService.getApiKey().catch(() => null)
    return storedKey ?? legacyKey
}

const resetStalePorcupineConfig = async (
    configRef: Ref<string | null>,
    configuration: string,
): Promise<void> => {
    if (configRef.current === null || configRef.current === configuration) return
    await porcupineWakeWordService.dispose()
    configRef.current = null
}

const handleStartFailure = async (attempt: PorcupineAttempt): Promise<void> => {
    await attempt.releasePorcupine()
    if (!attempt.isDisposed()) {
        reportPorcupineFailure(attempt.reporter, attempt.configuration, PORCUPINE_START_FAILED)
    }
}

const startInitializedPorcupine = async (attempt: PorcupineAttempt): Promise<void> => {
    if (attempt.isDisposed()) return
    porcupineWakeWordService.setCallback(() => {
        if (attempt.isDisposed()) return
        voiceTelemetryService.recordVoiceEvent('hotwordDetected', { engine: 'porcupine' })
        attempt.activateFromHotword()
    })
    await porcupineWakeWordService.start()
    clearPorcupineFailure(attempt.reporter)
}

const initializePorcupineEngine = async (
    attempt: PorcupineAttempt,
    accessKey: string,
): Promise<void> => {
    const initialized = await porcupineWakeWordService.init(accessKey, attempt.keyword)
    attempt.configRef.current = attempt.configuration
    if (!initialized) {
        await handleStartFailure(attempt)
        return
    }
    await startInitializedPorcupine(attempt)
}

const runPorcupineAttempt = async (attempt: PorcupineAttempt): Promise<void> => {
    try {
        const accessKey = await resolvePorcupineKey(attempt.legacyKey)
        if (attempt.isDisposed()) return
        await resetStalePorcupineConfig(attempt.configRef, attempt.configuration)
        if (attempt.isDisposed()) return
        if (!accessKey) {
            reportPorcupineFailure(attempt.reporter, attempt.configuration, PORCUPINE_MISSING_KEY)
            return
        }
        await initializePorcupineEngine(attempt, accessKey)
    } catch {
        console.debug('[VoiceControl] Porcupine init failed')
        await handleStartFailure(attempt)
    }
}

const createReporter = (
    latestRef: Ref<UsePorcupineWakeWordOptions>,
    lastFailureRef: Ref<string | null>,
): FailureReporter => ({
    lastFailureRef,
    statusMessageRef: latestRef.current.statusMessageRef,
    setVoiceStatusMessage: (message) => latestRef.current.setVoiceStatusMessage(message),
    addNotification: (notification) => latestRef.current.addNotification(notification),
    translate: (key) => latestRef.current.translate(key),
})

const buildConfigurationKey = (
    keyVersion: number,
    keyword: string,
    legacyKey: string | null,
): string => [keyVersion, keyword, legacyKey === null ? 'store' : 'legacy'].join('|')

/**
 * Owns the Porcupine WASM wake-word lifecycle and announces missing-key or
 * startup failures visibly and to screen readers without falling back to
 * browser speech recognition (GH #709, GH #1072).
 */
export const usePorcupineWakeWord = (options: UsePorcupineWakeWordOptions): void => {
    const latestOptionsRef = useRef(options)
    useLayoutEffect(() => {
        latestOptionsRef.current = options
    }, [options])

    const [porcupineKeyVersion, setPorcupineKeyVersion] = useState(0)
    const lastFailureRef = useRef<string | null>(null)

    useEffect(
        () => porcupineKeyService.subscribe(() => setPorcupineKeyVersion((version) => version + 1)),
        [],
    )

    const engineSelected =
        options.wakeWordEngine === 'porcupine' &&
        wakeWordAllowed(options.hotwordEnabled, options.isAvailable, options.speechBlocked)
    const configuration = buildConfigurationKey(
        porcupineKeyVersion,
        options.porcupineKeyword,
        options.legacyPorcupineKey,
    )
    const lifecycleKey = JSON.stringify([
        engineSelected,
        options.isListening,
        configuration,
        options.recoveryRevision,
    ])

    useEffect(() => {
        const current = latestOptionsRef.current
        if (!engineSelected || current.isListening) {
            if (!engineSelected) lastFailureRef.current = null
            current.enqueuePorcupine(current.releasePorcupine)
            return undefined
        }

        let disposed = false
        const reporter = createReporter(latestOptionsRef, lastFailureRef)
        current.porcupineWasScheduledRef.current = true
        current.enqueuePorcupine(() =>
            runPorcupineAttempt({
                configuration,
                keyword: current.porcupineKeyword,
                legacyKey: current.legacyPorcupineKey,
                isDisposed: () => disposed,
                configRef: current.porcupineConfigRef,
                releasePorcupine: () => latestOptionsRef.current.releasePorcupine(),
                activateFromHotword: () => latestOptionsRef.current.activateFromHotword(),
                reporter,
            }),
        )

        return () => {
            disposed = true
            latestOptionsRef.current.enqueuePorcupine(() => porcupineWakeWordService.stop())
        }
    }, [lifecycleKey, engineSelected, configuration])
}
