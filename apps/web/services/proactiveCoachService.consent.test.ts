// The coach works by itself, so it must never open the window that asks for consent to send
// data to a cloud provider (GH #1105). Routing and AI service are the real ones here.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    hasConsent: false,
    ask: vi.fn(() => Promise.resolve(true)),
    cloudAdvice: vi.fn(),
}))

vi.mock('@/services/local-ai', () => ({
    localAiFallbackService: {
        getPlantAdvice: () => ({ title: 'Local Advice', content: 'from the device' }),
    },
    localizeStr: (lang: string, strings: Record<string, string>) => strings[lang] ?? strings.en,
    localAiPreloadService: { isReady: () => false },
    setEcoModeExplicit: vi.fn(),
    registerModeAccessors: vi.fn(),
    isEcoMode: () => false,
    isCriticalBattery: () => false,
}))
vi.mock('@/services/localOnlyModeService', () => ({ isLocalOnlyMode: () => false }))
vi.mock('@/services/geminiService', () => ({
    geminiService: { getPlantAdvice: mocks.cloudAdvice },
}))
vi.mock('@/services/aiConsentService', () => ({
    aiConsentService: {
        hasProviderConsent: () => mocks.hasConsent,
        grantProviderConsent: vi.fn(),
    },
}))
vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: { getActiveProviderId: () => 'gemini' },
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: {
        getState: () => ({ requestProviderConsent: mocks.ask, addNotification: vi.fn() }),
    },
}))
vi.mock('@/services/aiFacade', () => import('@/services/ai/unaskedPlantAdvice'))
vi.mock('@/services/nativeBridgeService', () => ({ sendNotification: vi.fn() }))

import { useAlertsStore } from '@/stores/useAlertsStore'
import { proactiveCoachService } from './proactiveCoachService'

const tooHot = {
    id: 'p1',
    name: 'Hot Plant',
    environment: { internalTemperature: 35, internalHumidity: 55, vpd: 1 },
    medium: { ph: 6.2, ec: 1.5 },
}
const store = {
    getState: () => ({ simulation: { plants: { entities: { p1: tooHot } } } }),
    subscribe: (listener: () => void) => {
        listener()
        return () => undefined
    },
}

beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.removeItem('cannaguide_coach_cooldown')
    useAlertsStore.getState().clearAlerts()
    mocks.cloudAdvice.mockResolvedValue({ title: 'Cloud', content: 'from the cloud' })
})
afterEach(() => proactiveCoachService.dispose())

it.each([
    ['without consent the device answers', false, 'from the device', 0],
    ['with consent the selected AI answers', true, 'from the cloud', 1],
])(
    '%s, and nobody is asked',
    async (_name, hasConsent, advice, cloudCalls) => {
        mocks.hasConsent = hasConsent
        proactiveCoachService.init(store as never)

        await vi.waitFor(
            () => expect(useAlertsStore.getState().alerts.map((a) => a.aiAdvice)).toEqual([advice]),
            { timeout: 8000 },
        )
        expect(mocks.ask).not.toHaveBeenCalled()
        expect(mocks.cloudAdvice).toHaveBeenCalledTimes(cloudCalls)
    },
    15_000,
)
