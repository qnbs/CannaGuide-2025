import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('react-i18next', () => {
    const t = (key: string, params?: Record<string, unknown>) =>
        params ? `${key}:${JSON.stringify(params)}` : key
    return { useTranslation: () => ({ t }) }
})

import { OPENROUTER_MODEL_CATALOG_KEY } from '@/constants'
import { setLocalOnlyMode } from '@/services/localOnlyModeService'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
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

beforeEach(async () => {
    localStorage.clear()
    await clearOpenRouterModelCache()
    setLocalOnlyMode(false)
})

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

describe('OpenRouterModelCatalogSection', () => {
    it('loads models, filters by free and vision, and selects a model', async () => {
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

    it('follows a model choice and a favorite made in another tab', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify(CATALOG_RESPONSE)))),
        )
        render(<OpenRouterModelCatalogSection />)
        await screen.findByText('GPT 6.2 Sol')
        const chosen = 'openai/gpt-6.2-sol'
        const saveInOtherTab = (key: string, value: unknown): void => {
            localStorage.setItem(key, JSON.stringify(value))
            fireEvent(window, new StorageEvent('storage', { key }))
        }

        saveInOtherTab('cg.ai.provider.openrouter.taskModels.v1', { default: chosen })
        saveInOtherTab('cg.ai.provider.openrouter.favorites.v1', [chosen])

        expect(
            screen.getByRole('button', { name: 'settingsView.openRouter.selected' }),
        ).toBeTruthy()
        expect(
            screen.getAllByRole('button', { name: /toggleFavoriteAria/, pressed: true }),
        ).toHaveLength(1)
    })

    it('searches the catalog and shows only favorites on request', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify(CATALOG_RESPONSE)))),
        )
        render(<OpenRouterModelCatalogSection />)
        await screen.findByText('GPT 6.2 Sol')

        const search = screen.getByRole('searchbox')
        fireEvent.change(search, { target: { value: 'sol' } })
        expect(screen.getByText('GPT 6.2 Sol')).toBeTruthy()
        expect(screen.queryByText('GLM 5.3 Free')).toBeNull()

        const favorite = screen.getByRole('button', { name: /toggleFavoriteAria.*GPT 6\.2 Sol/ })
        expect(favorite).toHaveAttribute('aria-pressed', 'false')
        fireEvent.click(favorite)
        fireEvent.change(search, { target: { value: '' } })
        expect(screen.getByText('GLM 5.3 Free')).toBeTruthy()

        fireEvent.click(
            screen.getByRole('button', { name: 'settingsView.openRouter.filterFavorites' }),
        )
        expect(screen.getByText('GPT 6.2 Sol')).toBeTruthy()
        expect(screen.queryByText('GLM 5.3 Free')).toBeNull()
    })

    it('names a fee per request or image instead of showing only free tokens', async () => {
        const charged = {
            id: 'fee/per-call',
            name: 'Charged Per Call',
            architecture: { modality: 'text+image->text' },
            pricing: { prompt: '0', completion: '0', request: '0.005', image: '0.00001' },
        }
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify({ data: [charged] })))),
        )
        render(<OpenRouterModelCatalogSection />)
        await screen.findByText('Charged Per Call')

        const price = screen.getByText(/pricePerMillion/).textContent
        expect(price).toContain('pricePerRequest:{"fee":"$0.0050"}')
        expect(price).toContain('pricePerImage:{"fee":"<$0.0001"}')
    })

    it('shows only the stored catalog in Local-Only Mode, with a visible reason', async () => {
        await indexedDBStorage.setItem(
            OPENROUTER_MODEL_CATALOG_KEY,
            JSON.stringify({
                fetchedAt: Date.now() - 2 * 60 * 60 * 1000,
                models: [{ id: 'stored/model', name: 'Stored Model', isFree: true }],
            }),
        )
        const fetchMock = vi.fn()
        vi.stubGlobal('fetch', fetchMock)
        setLocalOnlyMode(true)

        render(<OpenRouterModelCatalogSection />)
        expect(screen.getByText('settingsView.openRouter.catalogBlockedLocalOnly')).toBeTruthy()
        expect(await screen.findByText('Stored Model')).toBeTruthy()
        expect(
            screen.getByRole('button', { name: 'settingsView.openRouter.refreshCatalog' }),
        ).toBeDisabled()
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('drops an older failure to load when the mode is switched on', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
        render(<OpenRouterModelCatalogSection />)
        await screen.findByRole('alert')
        act(() => setLocalOnlyMode(true))
        expect(screen.queryByRole('alert')).toBeNull()
        screen.getByText('settingsView.openRouter.catalogBlockedLocalOnly')
    })

    it('says once that the mode stopped a running request, and ends the request', async () => {
        const signals: AbortSignal[] = []
        const fetchMock = vi.fn((_url: string, { signal }: { signal: AbortSignal }) => {
            signals.push(signal)
            return new Promise<Response>(() => {})
        })
        vi.stubGlobal('fetch', fetchMock)
        render(<OpenRouterModelCatalogSection />)
        await waitFor(() => expect(signals).toHaveLength(1))
        expect(screen.queryByText('settingsView.openRouter.catalogBlockedLocalOnly')).toBeNull()

        // The mode changes while the section is open, for example in another tab.
        act(() => setLocalOnlyMode(true))
        // getBy fails when the page says it twice.
        screen.getByText('settingsView.openRouter.catalogBlockedLocalOnly')
        expect(screen.queryByRole('alert')).toBeNull()
        expect(signals[0]?.aborted).toBe(true)
        expect(
            screen.getByRole('button', { name: 'settingsView.openRouter.refreshCatalog' }),
        ).toBeDisabled()
    })

    it('revalidates an expired cached catalog automatically on mount', async () => {
        await indexedDBStorage.setItem(
            OPENROUTER_MODEL_CATALOG_KEY,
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
