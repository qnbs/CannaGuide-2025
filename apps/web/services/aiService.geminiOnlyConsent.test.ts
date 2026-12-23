// Photo diagnosis and strain images exist only on Gemini, so the consent that counts is Google's.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Plant, Strain } from '@/types'

const mocks = vi.hoisted(() => ({
    model: { diagnosePlant: vi.fn(), generateStrainImage: vi.fn() },
    cloud: { diagnosePlant: vi.fn(), generateStrainImage: vi.fn() },
    consented: new Set<string>(),
    grant: vi.fn(),
    ask: vi.fn(),
}))

vi.mock('@/services/local-ai', () => ({
    localAiService: mocks.model,
    localAiFallbackService: { generateStrainImage: vi.fn(() => 'drawn-locally') },
    localizeStr: (lang: string, strings: Record<string, string>) => strings[lang] ?? strings.en,
    localAiPreloadService: { isReady: () => false },
    setEcoModeExplicit: vi.fn(),
    registerModeAccessors: vi.fn(),
    isEcoMode: () => false,
    isCriticalBattery: () => false,
}))
vi.mock('@/services/localOnlyModeService', () => ({ isLocalOnlyMode: () => false }))
vi.mock('@/services/geminiService', () => ({ geminiService: mocks.cloud }))
vi.mock('@/services/aiConsentService', () => ({
    aiConsentService: {
        hasProviderConsent: (provider: string) => mocks.consented.has(provider),
        grantProviderConsent: mocks.grant,
    },
}))
vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: { getActiveProviderId: () => 'openai' },
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: {
        getState: () => ({ requestProviderConsent: mocks.ask, addNotification: vi.fn() }),
    },
}))
vi.mock('@/i18n', () => ({ getT: () => (key: string) => key }))

import { aiService, setAiMode } from './aiService'

const diagnosis = {
    title: 't',
    content: 'c',
    confidence: 0.5,
    immediateActions: 'i',
    longTermSolution: 'l',
    prevention: 'p',
    diagnosis: 'd',
}
const plant = { name: 'P1', strain: { name: 'S1' } } as unknown as Plant
const strain = { name: 'S1' } as unknown as Strain
const criteria = { focus: 'f', composition: 'c', mood: 'm' }

const diagnose = () => aiService.diagnosePlant('aGk=', 'image/png', plant, '', 'en')
const draw = () => aiService.generateStrainImage(strain, 'random', criteria, 'en')

beforeEach(() => {
    vi.clearAllMocks()
    mocks.consented.clear()
    mocks.consented.add('openai')
    setAiMode('hybrid')
    mocks.ask.mockResolvedValue(false)
    mocks.model.diagnosePlant.mockResolvedValue({ ...diagnosis, title: 'local' })
    mocks.model.generateStrainImage.mockResolvedValue('local-image')
    mocks.cloud.diagnosePlant.mockResolvedValue(diagnosis)
    mocks.cloud.generateStrainImage.mockResolvedValue('google-image')
})

describe('features that only Gemini offers', () => {
    it('does not send the photo to Google on the strength of an OpenAI consent', async () => {
        const result = await diagnose()

        expect(mocks.ask).toHaveBeenCalledExactlyOnceWith('gemini')
        expect(mocks.cloud.diagnosePlant).not.toHaveBeenCalled()
        expect(result.title).toBe('local')
    })

    it('does not ask Google for a strain image without that consent', async () => {
        await expect(draw()).resolves.toBe('local-image')

        expect(mocks.ask).toHaveBeenCalledExactlyOnceWith('gemini')
        expect(mocks.cloud.generateStrainImage).not.toHaveBeenCalled()
    })

    it('uses Gemini once the user agrees to Google, and remembers that answer', async () => {
        mocks.ask.mockResolvedValue(true)

        await expect(diagnose()).resolves.toMatchObject({ title: 't' })
        await expect(draw()).resolves.toBe('google-image')

        expect(mocks.grant).toHaveBeenCalledWith('gemini')
        expect(mocks.grant).not.toHaveBeenCalledWith('openai')
    })
})
