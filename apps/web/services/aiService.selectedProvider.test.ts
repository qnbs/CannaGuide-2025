// Photo diagnosis and strain images go to the selected provider or to none.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Plant, Strain } from '@/types'

const mocks = vi.hoisted(() => ({
    model: { diagnosePlant: vi.fn(), generateStrainImage: vi.fn() },
    cloud: { diagnosePlant: vi.fn(), generateStrainImage: vi.fn() },
    consented: new Set<string>(),
    grant: vi.fn(),
    ask: vi.fn(),
    provider: 'openai',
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
    aiProviderService: { getActiveProviderId: () => mocks.provider },
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: {
        getState: () => ({ requestProviderConsent: mocks.ask, addNotification: vi.fn() }),
    },
}))
vi.mock('@/i18n', () => ({ getT: () => (key: string) => key }))

import type { AiProvider } from '@cannaguide/ai-core'
import { assertProviderSupports } from './ai/cloudTaskSupport'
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
    mocks.provider = 'openai'
    setAiMode('hybrid')
    mocks.ask.mockResolvedValue(false)
    mocks.model.diagnosePlant.mockResolvedValue({ ...diagnosis, title: 'local' })
    mocks.model.generateStrainImage.mockResolvedValue('local-image')
    mocks.cloud.diagnosePlant.mockResolvedValue(diagnosis)
    mocks.cloud.generateStrainImage.mockResolvedValue('google-image')
})

describe('photos and images with a provider that cannot do them', () => {
    it('says so, and neither sends the photo nor asks for Google', async () => {
        await expect(diagnose()).rejects.toMatchObject({
            message: 'ai.error.photoUnsupported',
            providerLabel: 'OpenAI',
        })

        expect(mocks.ask).not.toHaveBeenCalled()
        expect(mocks.cloud.diagnosePlant).not.toHaveBeenCalled()
        expect(mocks.model.diagnosePlant).not.toHaveBeenCalled()
    })

    it('does so even when Google consent was given earlier', async () => {
        mocks.consented.add('gemini')

        await expect(diagnose()).rejects.toThrow('ai.error.photoUnsupported')
        await expect(draw()).rejects.toThrow('ai.error.imageUnsupported')

        expect(mocks.cloud.diagnosePlant).not.toHaveBeenCalled()
        expect(mocks.cloud.generateStrainImage).not.toHaveBeenCalled()
    })

    it('diagnoses on the device when asked to, without any consent prompt', async () => {
        mocks.consented.clear()

        const result = await aiService.diagnosePlantOnDevice({
            base64Image: 'aGk=',
            mimeType: 'image/png',
            plant,
            userNotes: '',
            lang: 'en',
        })

        expect(result.title).toBe('local')
        expect(mocks.ask).not.toHaveBeenCalled()
        expect(mocks.cloud.diagnosePlant).not.toHaveBeenCalled()
    })

    it('still answers on the device in local mode', async () => {
        setAiMode('local')

        await expect(diagnose()).resolves.toMatchObject({ title: 'local' })
        await expect(draw()).resolves.toBe('local-image')
    })
})

describe('photos and images with Gemini selected', () => {
    beforeEach(() => {
        mocks.provider = 'gemini'
    })

    it('stays on the device without consent', async () => {
        await expect(diagnose()).resolves.toMatchObject({ title: 'local' })
        await expect(draw()).resolves.toBe('local-image')

        expect(mocks.ask).toHaveBeenCalledWith('gemini')
        expect(mocks.cloud.diagnosePlant).not.toHaveBeenCalled()
        expect(mocks.cloud.generateStrainImage).not.toHaveBeenCalled()
    })

    it('says so when another provider was selected while the consent was open', async () => {
        mocks.ask.mockImplementation(async () => {
            mocks.provider = 'openai'
            return true
        })
        // As geminiService does right before it sends.
        const recheck = (task: 'photo' | 'image') => async () =>
            assertProviderSupports(mocks.provider as AiProvider, task)
        mocks.cloud.diagnosePlant.mockImplementation(recheck('photo'))
        mocks.cloud.generateStrainImage.mockImplementation(recheck('image'))

        await expect(diagnose()).rejects.toThrow('ai.error.photoUnsupported')
        mocks.provider = 'gemini'
        await expect(draw()).rejects.toThrow('ai.error.imageUnsupported')
        expect(mocks.model.diagnosePlant).not.toHaveBeenCalled()
        expect(mocks.model.generateStrainImage).not.toHaveBeenCalled()
    })

    it('uses Gemini once the user agrees', async () => {
        mocks.ask.mockResolvedValue(true)

        await expect(diagnose()).resolves.toMatchObject({ title: 't' })
        await expect(draw()).resolves.toBe('google-image')
        expect(mocks.grant).toHaveBeenCalledWith('gemini')
    })
})
