// GH #694: a failing local model must end in one rule-based answer, never in the cloud.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Plant } from '@/types'

const mocks = vi.hoisted(() => ({
    model: {
        getPlantAdvice: vi.fn(),
        getEquipmentRecommendation: vi.fn(),
        getNutrientRecommendation: vi.fn(),
        generateTextStream: vi.fn(),
    },
    heuristic: {
        getPlantAdvice: vi.fn(),
        getEquipmentRecommendation: vi.fn(),
        getNutrientRecommendation: vi.fn(),
    },
    cloud: {
        getPlantAdvice: vi.fn(),
        getEquipmentRecommendation: vi.fn(),
    },
    addNotification: vi.fn(),
    localOnly: vi.fn(() => false),
}))

vi.mock('@/services/local-ai', () => ({
    localAiService: mocks.model,
    localAiFallbackService: mocks.heuristic,
    localizeStr: (lang: string, strings: Record<string, string>) => strings[lang] ?? strings.en,
    localAiPreloadService: { isReady: () => false },
    setEcoModeExplicit: vi.fn(),
    registerModeAccessors: vi.fn(),
    isEcoMode: () => false,
    isCriticalBattery: () => false,
}))
vi.mock('@/services/localOnlyModeService', () => ({ isLocalOnlyMode: mocks.localOnly }))
vi.mock('@/services/geminiService', () => ({ geminiService: mocks.cloud }))
vi.mock('@/services/aiConsentService', () => ({
    aiConsentService: { hasProviderConsent: () => true, grantProviderConsent: vi.fn() },
}))
vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: { getActiveProviderId: () => 'gemini' },
}))
vi.mock('@/stores/useUIStore', () => ({
    useUIStore: { getState: () => ({ addNotification: mocks.addNotification }) },
}))
vi.mock('@/i18n', () => ({ getT: () => (key: string) => key }))

import { aiService, setAiMode } from './aiService'

const item = { name: 'n', price: 1, rationale: 'r' }
const recommendation = {
    tent: item,
    light: item,
    ventilation: item,
    circulationFan: item,
    pots: item,
    soil: item,
    nutrients: item,
    extra: item,
    proTip: 'tip',
}
const advice = { title: 'Rules', content: 'Check pH.' }
const plant = {
    name: 'P1',
    strain: { name: 'S1' },
    stage: 'VEGETATIVE',
    health: 80,
    environment: { internalTemperature: 24, internalHumidity: 55, vpd: 1 },
} as unknown as Plant

const cloudSpies = () => Object.values(mocks.cloud)

beforeEach(() => {
    vi.clearAllMocks()
    mocks.localOnly.mockReturnValue(false)
    setAiMode('local')
    mocks.heuristic.getPlantAdvice.mockReturnValue(advice)
    mocks.heuristic.getEquipmentRecommendation.mockReturnValue(recommendation)
    mocks.heuristic.getNutrientRecommendation.mockReturnValue('Raise EC slowly.')
})

describe('local model failure', () => {
    it('answers from the rules, labels the answer and says so', async () => {
        mocks.model.getPlantAdvice.mockRejectedValue(new Error('WebGPU out of memory'))

        const result = await aiService.getPlantAdvice(plant, 'en')

        expect(result).toEqual({ title: 'Rules (ai.localFallback.label)', content: 'Check pH.' })
        expect(mocks.addNotification).toHaveBeenCalledExactlyOnceWith({
            message: 'ai.localFallback.notice',
            type: 'info',
        })
        for (const spy of cloudSpies()) expect(spy).not.toHaveBeenCalled()
    })

    it('keeps a labelled title within the schema limit', async () => {
        mocks.model.getPlantAdvice.mockRejectedValue(new Error('crash'))
        mocks.heuristic.getPlantAdvice.mockReturnValue({ ...advice, title: 'x'.repeat(200) })

        const { title } = await aiService.getPlantAdvice(plant, 'en')

        expect(title).toHaveLength(200)
        expect(title.endsWith(' (ai.localFallback.label)')).toBe(true)
    })

    it('does not call the failed model a second time', async () => {
        mocks.model.getEquipmentRecommendation.mockRejectedValue(new Error('model missing'))
        mocks.model.getNutrientRecommendation.mockRejectedValue(new Error('load timeout'))

        await expect(aiService.getEquipmentRecommendation('tent', 'en')).resolves.toEqual(
            recommendation,
        )
        await expect(aiService.getNutrientRecommendation({} as never, 'en')).resolves.toBe(
            'Raise EC slowly.',
        )

        expect(mocks.model.getEquipmentRecommendation).toHaveBeenCalledTimes(1)
        expect(mocks.model.getNutrientRecommendation).toHaveBeenCalledTimes(1)
    })

    it('replaces invalid model output with the rules after one model call', async () => {
        mocks.model.getEquipmentRecommendation.mockResolvedValue({ proTip: '' })

        await expect(aiService.getEquipmentRecommendation('tent', 'en')).resolves.toEqual(
            recommendation,
        )

        expect(mocks.model.getEquipmentRecommendation).toHaveBeenCalledTimes(1)
        expect(mocks.addNotification).toHaveBeenCalledTimes(1)
    })

    it('keeps a cancelled request cancelled', async () => {
        mocks.model.getPlantAdvice.mockRejectedValue(new DOMException('stop', 'AbortError'))

        await expect(aiService.getPlantAdvice(plant, 'en')).rejects.toMatchObject({
            name: 'AbortError',
        })
        expect(mocks.heuristic.getPlantAdvice).not.toHaveBeenCalled()
        expect(mocks.addNotification).not.toHaveBeenCalled()
    })

    it.each([
        ['rejects', () => mocks.model.generateTextStream.mockRejectedValue(new Error('crash'))],
        ['returns nothing', () => mocks.model.generateTextStream.mockResolvedValue(null)],
    ])('answers a stream from the rules when the model %s', async (_name, arrange) => {
        arrange()

        const result = await aiService.getPlantAdviceStream(plant, 'en', vi.fn())

        expect(result.title).toBe('Rules (ai.localFallback.label)')
        expect(mocks.addNotification).toHaveBeenCalledTimes(1)
    })

    it('never reaches the cloud in Local-Only Mode', async () => {
        setAiMode('cloud')
        mocks.localOnly.mockReturnValue(true)
        mocks.model.getPlantAdvice.mockRejectedValue(new Error('worker crash'))

        await aiService.getPlantAdvice(plant, 'en')

        for (const spy of cloudSpies()) expect(spy).not.toHaveBeenCalled()
    })
})

describe('cloud failure', () => {
    beforeEach(() => setAiMode('cloud'))

    it('still tries the local model first, then the rules, each once', async () => {
        mocks.cloud.getEquipmentRecommendation.mockRejectedValue(new Error('quota'))
        mocks.model.getEquipmentRecommendation.mockRejectedValue(new Error('model missing'))

        await expect(aiService.getEquipmentRecommendation('tent', 'en')).resolves.toEqual(
            recommendation,
        )

        expect(mocks.cloud.getEquipmentRecommendation).toHaveBeenCalledTimes(1)
        expect(mocks.model.getEquipmentRecommendation).toHaveBeenCalledTimes(1)
    })

    it('keeps the local model answer for an invalid cloud answer', async () => {
        mocks.cloud.getEquipmentRecommendation.mockResolvedValue({ proTip: '' })
        mocks.model.getEquipmentRecommendation.mockResolvedValue(recommendation)

        await expect(aiService.getEquipmentRecommendation('tent', 'en')).resolves.toEqual(
            recommendation,
        )

        expect(mocks.model.getEquipmentRecommendation).toHaveBeenCalledTimes(1)
        expect(mocks.addNotification).not.toHaveBeenCalled()
    })

    it('does not blame the local model for an invalid cloud answer', async () => {
        mocks.cloud.getPlantAdvice.mockResolvedValue({ title: '' })

        await expect(aiService.getPlantAdvice(plant, 'en')).resolves.toEqual(advice)

        expect(mocks.model.getPlantAdvice).not.toHaveBeenCalled()
        expect(mocks.addNotification).not.toHaveBeenCalled()
    })
})
