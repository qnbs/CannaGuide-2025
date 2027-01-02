import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Strain } from '@/types'
import { StrainType } from '@/types'

const UNAVAILABLE_TEXT = 'Local image generation is currently unavailable in this build.'

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: { returnObjects?: boolean }) => {
            if (options?.returnObjects) return {}
            if (key === 'common.imageGenCapability.pipelineUnavailable') return UNAVAILABLE_TEXT
            return key
        },
    }),
}))

vi.mock('@/i18n', () => ({
    getT: () => (key: string) =>
        key === 'common.imageGenCapability.pipelineUnavailable' ? UNAVAILABLE_TEXT : key,
}))

vi.mock('@/stores/store', () => ({
    useAppSelector: () => 'en',
}))

vi.mock('@/services/local-ai', () => ({
    acquireGpu: vi.fn(),
    releaseGpu: vi.fn(),
    getGpuLockState: () => ({ locked: false }),
    detectOnnxBackend: () => 'webgpu',
    classifyDevice: () => 'high-end',
    isVramInsufficient: () => false,
    getCachedVramInfo: () => ({ vramMB: 8192 }),
}))

import { StrainImageGenerator } from './StrainImageGenerator'

const mockStrain: Strain = {
    id: 'strain-1074',
    name: 'Northern Lights',
    type: StrainType.Indica,
    genetics: 'Afghani x Thai',
    floweringType: 'Photoperiod',
    thc: 18,
    cbd: 0.5,
    floweringTime: 56,
    description: 'Classic indica.',
    aromas: ['Earthy'],
    dominantTerpenes: ['Myrcene'],
    agronomic: { difficulty: 'Easy', yield: 'Medium', height: 'Short' },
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

describe('StrainImageGenerator (GH #1074)', () => {
    it('does not offer a Generate button when the bundled Transformers.js lacks AutoPipelineForText2Image', async () => {
        render(<StrainImageGenerator strain={mockStrain} />)

        await waitFor(() => {
            expect(screen.getByText(UNAVAILABLE_TEXT)).toBeTruthy()
        })

        expect(screen.queryByRole('button')).toBeNull()
    })
})
