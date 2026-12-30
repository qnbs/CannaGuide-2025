import { describe, expect, it, vi, beforeEach } from 'vitest'

// Mock dependencies before importing the module under test
vi.mock('@/services/local-ai', () => ({
    localAiPreloadService: { isReady: vi.fn(() => false) },
    localAiService: { test: vi.fn() },
    setEcoModeExplicit: vi.fn(),
    registerModeAccessors: vi.fn(),
    isEcoMode: vi.fn(() => false),
    isCriticalBattery: vi.fn(() => false),
}))

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: vi.fn(() => false),
}))

vi.mock('@/services/errorReporting', () => ({
    captureLocalAiError: vi.fn(),
}))

vi.mock('@/services/geminiService', () => ({
    geminiService: { test: vi.fn() },
}))

// Consent gate mocks — pre-grant consent so existing routing tests are unaffected
vi.mock('@/services/aiConsentService', () => ({
    aiConsentService: {
        hasProviderConsent: vi.fn(() => true),
        grantProviderConsent: vi.fn(),
    },
}))

vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: {
        getActiveProviderId: vi.fn(() => 'gemini'),
    },
}))

const addNotification = vi.hoisted(() => vi.fn())
vi.mock('@/i18n', () => ({
    getT: () => (key: string, values: unknown) => JSON.stringify([key, values]),
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: {
        getState: () => ({
            requestProviderConsent: vi.fn(() => Promise.resolve(true)),
            addNotification,
        }),
    },
}))

describe('localRoutingService', () => {
    beforeEach(() => {
        vi.resetModules()
    })

    it('exports setAiMode and getAiMode', async () => {
        const { setAiMode, getAiMode } = await import('./localRoutingService')
        expect(getAiMode()).toBe('hybrid')
        setAiMode('local')
        expect(getAiMode()).toBe('local')
    })

    it('shouldRouteLocally returns true in local mode', async () => {
        const { shouldRouteLocally, setAiMode } = await import('./localRoutingService')
        setAiMode('local')
        expect(shouldRouteLocally()).toBe(true)
    })

    it('shouldRouteLocally returns true in eco mode', async () => {
        const { shouldRouteLocally, setAiMode } = await import('./localRoutingService')
        setAiMode('eco')
        expect(shouldRouteLocally()).toBe(true)
    })

    it('shouldRouteLocally returns false in cloud mode when online', async () => {
        const { shouldRouteLocally, setAiMode } = await import('./localRoutingService')
        setAiMode('cloud')
        // jsdom navigator.onLine defaults to true
        expect(shouldRouteLocally()).toBe(false)
    })

    it('runRouted calls localCall when routing locally', async () => {
        const { runRouted, setAiMode } = await import('./localRoutingService')
        setAiMode('local')
        const localCall = vi.fn().mockResolvedValue('local-result')
        const cloudCall = vi.fn().mockResolvedValue('cloud-result')
        const fallback = vi.fn().mockReturnValue('fallback-result')

        const result = await runRouted(localCall, cloudCall, fallback)
        expect(result).toBe('local-result')
        expect(localCall).toHaveBeenCalledOnce()
        expect(cloudCall).not.toHaveBeenCalled()
    })

    it('runRouted calls cloudCall when in cloud mode and online', async () => {
        const { runRouted, setAiMode } = await import('./localRoutingService')
        setAiMode('cloud')
        const localCall = vi.fn().mockResolvedValue('local-result')
        const cloudCall = vi.fn().mockResolvedValue('cloud-result')
        const fallback = vi.fn().mockReturnValue('fallback-result')

        const result = await runRouted(localCall, cloudCall, fallback)
        expect(result).toBe('cloud-result')
        expect(cloudCall).toHaveBeenCalledOnce()
        expect(localCall).not.toHaveBeenCalled()
    })

    it.each([
        ['cloud', false, false, true],
        ['cloud', true, false, false],
        ['cloud', false, true, false],
        ['local', false, false, false],
    ] as const)(
        'wouldAskForConsent: mode %s, consent %s, Local-Only %s -> %s',
        async (mode, hasConsent, localOnly, expected) => {
            const { wouldAskForConsent, setAiMode } = await import('./localRoutingService')
            const { aiConsentService } = await import('@/services/aiConsentService')
            const { isLocalOnlyMode } = await import('@/services/localOnlyModeService')
            vi.mocked(aiConsentService.hasProviderConsent).mockReturnValueOnce(hasConsent)
            vi.mocked(isLocalOnlyMode).mockReturnValue(localOnly)
            setAiMode(mode)

            await expect(wouldAskForConsent()).resolves.toBe(expected)

            vi.mocked(isLocalOnlyMode).mockReturnValue(false)
            vi.mocked(aiConsentService.hasProviderConsent).mockReset().mockReturnValue(true)
        },
    )

    it('withLocalFallback skips cloud in local mode', async () => {
        const { withLocalFallback, setAiMode } = await import('./localRoutingService')
        setAiMode('local')
        const cloudFn = vi.fn().mockResolvedValue('cloud')
        const fallbackFn = vi.fn().mockReturnValue('fallback')

        const result = await withLocalFallback(cloudFn, fallbackFn)
        expect(result).toBe('fallback')
        expect(cloudFn).not.toHaveBeenCalled()
    })

    it('withLocalFallback re-checks the mode after the consent step', async () => {
        const { withLocalFallback, setAiMode } = await import('./localRoutingService')
        const { isLocalOnlyMode } = await import('@/services/localOnlyModeService')
        setAiMode('cloud')
        // Off when the call starts, switched on while the consent step was pending.
        vi.mocked(isLocalOnlyMode).mockReturnValueOnce(false).mockReturnValue(true)
        const cloudFn = vi.fn().mockResolvedValue('cloud')
        const fallbackFn = vi.fn().mockReturnValue('fallback')

        const result = await withLocalFallback(cloudFn, fallbackFn)
        expect(result).toBe('fallback')
        expect(cloudFn).not.toHaveBeenCalled()
        vi.mocked(isLocalOnlyMode).mockReturnValue(false)
    })

    it('withLocalFallback catches cloud errors and falls back', async () => {
        const { withLocalFallback, setAiMode } = await import('./localRoutingService')
        setAiMode('hybrid')
        const cloudFn = vi.fn().mockRejectedValue(new Error('network error'))
        const fallbackFn = vi.fn().mockReturnValue('fallback-value')

        const result = await withLocalFallback(cloudFn, fallbackFn)
        expect(result).toBe('fallback-value')
        expect(fallbackFn).toHaveBeenCalledOnce()
    })

    it.each([
        ['a rate limit', () => new Error('ai.error.rateLimited:12'), { seconds: '12' }],
        [
            'a provider failure',
            async () => {
                const { CloudProviderError } = await import('@/services/ai/cloudProviderError')
                return new CloudProviderError('noCredit', 'openrouter', 'a/b')
            },
            { provider: 'OpenRouter', model: 'a/b' },
        ],
    ])('withLocalFallback explains %s before answering locally', async (_name, make, values) => {
        const { withLocalFallback, setAiMode } = await import('./localRoutingService')
        setAiMode('cloud')
        addNotification.mockClear()
        const error = await make()
        const cloudFn = vi.fn().mockRejectedValue(error)

        await expect(withLocalFallback(cloudFn, () => 'local')).resolves.toBe('local')
        expect(addNotification).toHaveBeenCalledExactlyOnceWith({
            message: JSON.stringify([error.message.split(':')[0], values]),
            type: 'error',
        })
    })

    it('getGeminiService dynamically imports geminiService', async () => {
        const { getGeminiService } = await import('./localRoutingService')
        const gemini = await getGeminiService()
        expect(gemini).toBeDefined()
    })

    it('getLocalAiService dynamically imports localAiService', async () => {
        const { getLocalAiService } = await import('./localRoutingService')
        const localAi = await getLocalAiService()
        expect(localAi).toBeDefined()
    })

    it('withLocalService passes local service to callback', async () => {
        const { withLocalService } = await import('./localRoutingService')
        const callback = vi.fn().mockResolvedValue('result')
        const result = await withLocalService(callback)
        expect(result).toBe('result')
        expect(callback).toHaveBeenCalledOnce()
    })
})
