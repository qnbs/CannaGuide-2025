import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => ({
    localOnly: false,
}))

vi.mock('react-i18next', () => {
    const t = (key: string, params?: Record<string, unknown>) =>
        params ? `${key}:${JSON.stringify(params)}` : key
    return { useTranslation: () => ({ t }) }
})

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: () => mocks.localOnly,
}))

import { clearOpenRouterModelCache } from '@/services/ai/openRouterModelsService'
import { OpenRouterModelCatalogSection } from './OpenRouterModelCatalogSection'

const CATALOG_RESPONSE = {
    data: [
        {
            id: 'z-ai/glm-5.3:free',
            name: 'GLM 5.3 Free',
            context_length: 131072,
            architecture: { input_modalities: ['text'], output_modalities: ['text'] },
            pricing: { prompt: '0', completion: '0' },
            supported_parameters: ['response_format'],
        },
        {
            id: 'qwen/qwen2.5-vl-72b-instruct:free',
            name: 'Qwen VL Free',
            context_length: 32768,
            architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
            pricing: { prompt: '0', completion: '0' },
        },
        {
            id: 'openai/gpt-6.2-sol',
            name: 'GPT 6.2 Sol',
            context_length: 256000,
            architecture: { input_modalities: ['text', 'image'], output_modalities: ['text'] },
            pricing: { prompt: '0.000002', completion: '0.00001' },
            supported_parameters: ['response_format'],
        },
        {
            id: 'mystery/unpriced',
            name: 'Unpriced Model',
            architecture: { modality: 'text->text' },
        },
    ],
}

beforeEach(() => {
    localStorage.clear()
    clearOpenRouterModelCache()
    mocks.localOnly = false
})

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

describe('OpenRouterModelCatalogSection', () => {
    it('loads models, filters by free/vision/search, toggles favorites, and selects a model', async () => {
        const fetchMock = vi.fn(() =>
            Promise.resolve(new Response(JSON.stringify(CATALOG_RESPONSE), { status: 200 })),
        )
        vi.stubGlobal('fetch', fetchMock)

        render(<OpenRouterModelCatalogSection />)

        await waitFor(() => {
            expect(screen.getByText('GPT 6.2 Sol')).toBeTruthy()
        })
        expect(screen.getByText('settingsView.openRouter.priceUnknown')).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: 'settingsView.openRouter.filterFree' }))
        expect(screen.queryByText('GPT 6.2 Sol')).toBeNull()
        expect(screen.getByText('Qwen VL Free')).toBeTruthy()

        fireEvent.click(
            screen.getByRole('button', { name: 'settingsView.openRouter.filterVision' }),
        )
        expect(screen.queryByText('GLM 5.3 Free')).toBeNull()
        expect(screen.getByText('Qwen VL Free')).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: 'settingsView.openRouter.select' }))
        expect(screen.getAllByText('qwen/qwen2.5-vl-72b-instruct:free').length).toBeGreaterThan(0)
        expect(
            screen.getByRole('button', { name: 'settingsView.openRouter.selected' }),
        ).toBeTruthy()
    })

    it('blocks catalog fetch in Local-Only Mode with a visible reason', () => {
        const fetchMock = vi.fn()
        vi.stubGlobal('fetch', fetchMock)
        mocks.localOnly = true

        render(<OpenRouterModelCatalogSection />)
        expect(screen.getByText('settingsView.openRouter.catalogBlockedLocalOnly')).toBeTruthy()
        expect(
            screen.getByRole('button', { name: 'settingsView.openRouter.refreshCatalog' }),
        ).toBeDisabled()
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('revalidates an expired cached catalog automatically on mount', async () => {
        localStorage.setItem(
            'cg.ai.provider.openrouter.models.v1',
            JSON.stringify({
                fetchedAt: Date.now() - 2 * 60 * 60 * 1000,
                models: [{ id: 'stale/model', name: 'Stale Model', isFree: true }],
            }),
        )
        const fetchMock = vi.fn(() =>
            Promise.resolve(new Response(JSON.stringify(CATALOG_RESPONSE), { status: 200 })),
        )
        vi.stubGlobal('fetch', fetchMock)

        render(<OpenRouterModelCatalogSection />)

        await waitFor(() => {
            expect(fetchMock).toHaveBeenCalledTimes(1)
            expect(screen.getByText('GPT 6.2 Sol')).toBeTruthy()
        })
    })

    it('warns about missing JSON support only while a structured task uses the default', async () => {
        const plain = {
            id: 'plain/text-only',
            name: 'Plain Text',
            architecture: { modality: 'text->text' },
            pricing: { prompt: '0', completion: '0' },
            supported_parameters: ['max_tokens'],
        }
        vi.stubGlobal(
            'fetch',
            vi.fn(() =>
                Promise.resolve(
                    new Response(JSON.stringify({ data: [...CATALOG_RESPONSE.data, plain] })),
                ),
            ),
        )
        const jsonModel = 'openai/gpt-6.2-sol'
        const store = (models: Record<string, string>) =>
            localStorage.setItem(
                'cg.ai.provider.openrouter.taskModels.v1',
                JSON.stringify({ default: plain.id, ...models }),
            )
        const warning = /jsonUnsupportedNotice/

        store({ mentor: jsonModel })
        const first = render(<OpenRouterModelCatalogSection />)
        expect(await screen.findByText(warning)).toBeTruthy()
        first.unmount()

        store({
            mentor: jsonModel,
            strainTips: jsonModel,
            equipment: jsonModel,
            deepDive: jsonModel,
        })
        render(<OpenRouterModelCatalogSection />)
        await screen.findByText('Plain Text')
        expect(screen.queryByText(warning)).toBeNull()
    })
})
