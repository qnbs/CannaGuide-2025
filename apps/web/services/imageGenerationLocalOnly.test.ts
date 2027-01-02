/** Local-Only Mode never starts the image generator, which would fetch weights (GH #700). */
import { describe, it, expect, vi, afterEach } from 'vitest'
import type { Strain } from '@/types'
import { StrainType } from '@/types'

const acquireGpu = vi.hoisted(() => vi.fn())
const cachedImage = vi.hoisted(() => vi.fn())
const releaseGpu = vi.hoisted(() => vi.fn())

vi.mock('@/i18n', () => ({ getT: () => (key: string) => key }))
vi.mock('./textToImagePipelineSupport', () => ({
    TEXT_TO_IMAGE_PIPELINE_CLASS: 'AutoPipelineForText2Image',
    isTextToImagePipelineSupported: () => true,
}))
vi.mock('@/services/local-ai', () => ({
    acquireGpu,
    releaseGpu,
    getGpuLockState: () => ({ locked: false }),
    detectOnnxBackend: () => 'webgpu',
    classifyDevice: () => 'high-end',
    isVramInsufficient: () => false,
}))
vi.mock('./imageGenerationCacheService', () => ({
    getCachedGeneratedImage: cachedImage,
    setCachedGeneratedImage: vi.fn(),
}))

import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import { generateStrainImageLocal } from './imageGenerationService'

const mockStrain: Strain = {
    id: 'test-strain-1',
    name: 'Purple Haze',
    type: StrainType.Sativa,
    genetics: 'Purple Thai × Haze',
    floweringType: 'Photoperiod',
    thc: 22,
    cbd: 0.1,
    floweringTime: 65,
    description: 'A legendary sativa strain.',
    aromas: ['Berry', 'Spicy', 'Earthy'],
    dominantTerpenes: ['Myrcene', 'Caryophyllene'],
    agronomic: {
        difficulty: 'Medium',
        yield: 'High',
        height: 'Tall',
    },
    geneticModifiers: {
        pestResistance: 0.5,
        nutrientUptakeRate: 1.0,
        stressTolerance: 0.6,
        rue: 1.2,
        vpdTolerance: { min: 0.4, max: 1.6 },
        transpirationFactor: 1.0,
        stomataSensitivity: 0.5,
    },
}

const request: Parameters<typeof generateStrainImageLocal>[0] = {
    id: 'local-only-request',
    strain: mockStrain,
    style: 'botanical',
    lang: 'en',
    criteria: { focus: 'buds', composition: 'closeup', mood: 'natural' },
}

afterEach(() => {
    setLocalOnlyMode(false)
    vi.clearAllMocks()
})

describe('image generation in Local-Only Mode', () => {
    it('refuses before the GPU or a model is touched, and says why', async () => {
        cachedImage.mockResolvedValue(null)
        setLocalOnlyMode(true)

        await expect(generateStrainImageLocal(request)).rejects.toThrow(
            'common.imageGenCapability.localOnly',
        )
        expect(acquireGpu).not.toHaveBeenCalled()
    })

    it('does not dispatch when the mode is switched on while waiting for the GPU', async () => {
        cachedImage.mockResolvedValue(null)
        acquireGpu.mockImplementationOnce(async () => setLocalOnlyMode(true))

        await expect(generateStrainImageLocal(request)).rejects.toThrow(
            'common.imageGenCapability.localOnly',
        )
        expect(releaseGpu).toHaveBeenCalledWith('image-gen')
    })

    it('still returns an image generated earlier', async () => {
        cachedImage.mockResolvedValue({ dataUrl: 'data:image/png;base64,AA==' })
        setLocalOnlyMode(true)

        await expect(generateStrainImageLocal(request)).resolves.toMatchObject({
            backend: 'cache',
        })
    })
})
