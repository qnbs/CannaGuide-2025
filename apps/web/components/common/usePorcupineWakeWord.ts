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
    lastStatusTextRef: Ref<string | null>
    statusMessageRef: Ref<string | null>
    setVoiceStatusMessage: (message: string | null) => void
    addNotification: (notification: { message: string; type: 'info' | 'error' }) => void
    translate: (key: string) => string
}

interface FailureReport {
    reporter: FailureReporter
    configuration: string
    errorKey: string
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

interface ConfigKeyInput {
    keyVersion: number
    keyword: string
    legacyKeyVersion: number
    hasLegacyKey: boolean
}

type ResolvedPorcupineKey =
    { status: 'ok'; key: string } | { status: 'missing' } | { status: 'store-error' }

const reportPorcupineFailure = ({ reporter, configuration, errorKey }: FailureReport): void => {
    const failureToken = `${configuration}:${errorKey}`
    if (reporter.lastFailureRef.current === failureToken) return
    reporter.lastFailureRef.current = failureToken
    const message = reporter.translate(errorKey)
    reporter.lastStatusTextRef.current = message
    reporter.setVoiceStatusMessage(message)
    reporter.addNotification({ message, type: 'error' })
}

const clearPorcupineFailure = (reporter: FailureReporter): void => {
    reporter.lastFailureRef.current = null
    const previousMessage = reporter.lastStatusTextRef.current
    reporter.lastStatusTextRef.current = null
    if (previousMessage !== null && reporter.statusMessageRef.current === previousMessage) {
        reporter.setVoiceStatusMessage(null)
    }
}

const resolvePorcupineKey = async (legacyKey: string | null): Promise<ResolvedPorcupineKey> => {
    try {
        const storedKey = await porcupineKeyService.getApiKey()
        if (storedKey) return { status: 'ok', key: storedKey }
        return legacyKey ? { status: 'ok', key: legacyKey } : { status: 'missing' }
    } catch {
        return legacyKey ? { status: 'ok', key: legacyKey } : { status: 'store-error' }
    }
}

const resetStalePorcupineConfig = async (attempt: PorcupineAttempt): Promise<void> => {
    if (attempt.configRef.current === null || attempt.configRef.current === attempt.configuration) {
        return
    }
    await porcupineWakeWordService.dispose()
    attempt.configRef.current = null
}

const handleStartFailure = async (attempt: PorcupineAttempt): Promise<void> => {
    await attempt.releasePorcupine()
    if (!attempt.isDisposed()) {
        reportPorcupineFailure({
            reporter: attempt.reporter,
            configuration: attempt.configuration,
            errorKey: PORCUPINE_START_FAILED,
        })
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
    if (attempt.isDisposed()) return
    if (porcupineWakeWordService.getState() !== 'listening') {
        await handleStartFailure(attempt)
        return
    }
    clearPorcupineFailure(attempt.reporter)
}

const initializePorcupineEngine = async (
    attempt: PorcupineAttempt,
    accessKey: string,
): Promise<void> => {
    attempt.configRef.current = attempt.configuration
    const initialized = await porcupineWakeWordService.init(accessKey, attempt.keyword)
    if (!initialized) {
        await handleStartFailure(attempt)
        return
    }
    await startInitializedPorcupine(attempt)
}

const reportKeyResolutionFailure = (
    attempt: PorcupineAttempt,
    status: 'missing' | 'store-error',
): void => {
    const errorKey = status === 'missing' ? PORCUPINE_MISSING_KEY : PORCUPINE_START_FAILED
    reportPorcupineFailure({
        reporter: attempt.reporter,
        configuration: attempt.configuration,
        errorKey,
    })
}

const runPorcupineAttempt = async (attempt: PorcupineAttempt): Promise<void> => {
    try {
        const keyResult = await resolvePorcupineKey(attempt.legacyKey)
        if (attempt.isDisposed()) return
        await resetStalePorcupineConfig(attempt)
        if (attempt.isDisposed()) return
        if (keyResult.status !== 'ok') {
            reportKeyResolutionFailure(attempt, keyResult.status)
            return
        }
        await initializePorcupineEngine(attempt, keyResult.key)
    } catch {
        console.debug('[VoiceControl] Porcupine init failed')
        await handleStartFailure(attempt)
    }
}

const createReporter = (
    latestRef: Ref<UsePorcupineWakeWordOptions>,
    lastFailureRef: Ref<string | null>,
    lastStatusTextRef: Ref<string | null>,
): FailureReporter => ({
    lastFailureRef,
    lastStatusTextRef,
    statusMessageRef: latestRef.current.statusMessageRef,
    setVoiceStatusMessage: (message) => latestRef.current.setVoiceStatusMessage(message),
    addNotification: (notification) => latestRef.current.addNotification(notification),
    translate: (key) => latestRef.current.translate(key),
})

const buildConfigurationKey = (input: ConfigKeyInput): string =>
    [
        input.keyVersion,
        input.keyword,
        input.hasLegacyKey ? `legacy:${input.legacyKeyVersion}` : 'store',
    ].join('|')

const useLegacyKeyVersion = (legacyKey: string | null): number => {
    const trackingRef = useRef<{ value: string | null; version: number }>({
        value: legacyKey,
        version: 0,
    })
    if (trackingRef.current.value !== legacyKey) {
        trackingRef.current = { value: legacyKey, version: trackingRef.current.version + 1 }
    }
    return trackingRef.current.version
}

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
    const lastStatusTextRef = useRef<string | null>(null)
    const legacyKeyVersion = useLegacyKeyVersion(options.legacyPorcupineKey)

    useEffect(
        () => porcupineKeyService.subscribe(() => setPorcupineKeyVersion((version) => version + 1)),
        [],
    )

    const engineSelected =
        options.wakeWordEngine === 'porcupine' &&
        wakeWordAllowed(options.hotwordEnabled, options.isAvailable, options.speechBlocked)
    const configuration = buildConfigurationKey({
        keyVersion: porcupineKeyVersion,
        keyword: options.porcupineKeyword,
        legacyKeyVersion,
        hasLegacyKey: options.legacyPorcupineKey !== null,
    })
    const lifecycleKey = JSON.stringify([
        engineSelected,
        options.isListening,
        configuration,
        options.recoveryRevision,
    ])

    useEffect(() => {
        const current = latestOptionsRef.current
        const reporter = createReporter(latestOptionsRef, lastFailureRef, lastStatusTextRef)
        if (!engineSelected || current.isListening) {
            if (!engineSelected) clearPorcupineFailure(reporter)
            else lastFailureRef.current = null
            current.enqueuePorcupine(current.releasePorcupine)
            return undefined
        }

        let disposed = false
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

    useEffect(
        () => () => {
            latestOptionsRef.current.enqueuePorcupine(() =>
                latestOptionsRef.current.releasePorcupine(),
            )
        },
        [],
    )
}
