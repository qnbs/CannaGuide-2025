import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const mocks = vi.hoisted(() => ({
    store: new Map<string, string>(),
    localOnly: false,
}))

vi.mock('react-i18next', () => {
    const t = (key: string, params?: Record<string, unknown>) =>
        params ? `${key}:${JSON.stringify(params)}` : key
    return { useTranslation: () => ({ t }) }
})

vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: vi.fn((key: string) => Promise.resolve(mocks.store.get(key) ?? null)),
        setItem: vi.fn((key: string, value: string) => {
            mocks.store.set(key, value)
            return Promise.resolve()
        }),
        removeItem: vi.fn((key: string) => {
            mocks.store.delete(key)
            return Promise.resolve()
        }),
    },
}))

vi.mock('@/services/cryptoService', () => ({
    encrypt: vi.fn((value: string) => Promise.resolve(`enc:${value}`)),
    decrypt: vi.fn((value: string) => Promise.resolve(value.replace(/^enc:/, ''))),
    isEncryptedPayload: vi.fn((value: string) => value.startsWith('enc:')),
    ensureEncrypted: vi.fn((value: string) =>
        Promise.resolve({ payload: `enc:${value}`, migrated: true }),
    ),
}))

vi.mock('@/services/localOnlyModeService', () => ({
    isLocalOnlyMode: () => mocks.localOnly,
}))

import { GeminiSecurityCard } from './GeminiSecurityCard'
import { OPENROUTER_KEY_ENDPOINT } from '@/services/ai/openRouterKeyService'

const OR_KEY = ['sk', 'or', 'v1', '0'.repeat(64)].join('-')
const ANTHROPIC_KEY = ['sk', 'ant', '0'.repeat(40)].join('-')

const selectProvider = async (label: string) => {
    const select = screen.getByRole('combobox')
    fireEvent.keyDown(select, { key: 'ArrowDown' })
    const option = await screen.findByRole('option', { name: label })
    fireEvent.click(option)
}

const enterKey = (placeholder: string, value: string) => {
    const input = screen.getByPlaceholderText(placeholder)
    fireEvent.change(input, { target: { value } })
}

describe('GeminiSecurityCard OpenRouter key management', () => {
    beforeEach(() => {
        localStorage.clear()
        mocks.store.clear()
        mocks.localOnly = false
        Element.prototype.scrollIntoView = vi.fn()
    })

    afterEach(() => {
        cleanup()
        vi.unstubAllGlobals()
    })

    it('saves encrypted, tests via /api/v1/key, and removes an OpenRouter key', async () => {
        const fetchMock = vi.fn(() =>
            Promise.resolve(
                new Response(
                    JSON.stringify({
                        data: {
                            is_free_tier: true,
                            free_model_daily_requests: { used: 2, limit: 50, remaining: 48 },
                        },
                    }),
                    { status: 200 },
                ),
            ),
        )
        vi.stubGlobal('fetch', fetchMock)

        render(<GeminiSecurityCard />)
        await selectProvider('OpenRouter')
        expect(screen.getByText('settingsView.security.openRouterNote')).toBeTruthy()

        enterKey('sk-or-...', OR_KEY)
        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.save' }))

        await waitFor(() => {
            expect(screen.getByText('settingsView.security.saved')).toBeTruthy()
        })
        expect(mocks.store.get('openrouterApiKey')).toBe(`enc:${OR_KEY}`)

        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.test' }))
        await waitFor(() => {
            expect(screen.getByText('settingsView.security.testSuccessStored')).toBeTruthy()
        })
        expect(fetchMock).toHaveBeenCalledWith(OPENROUTER_KEY_ENDPOINT, expect.any(Object))
        expect(screen.getByText(/openRouterKeySummaryFree/)).toBeTruthy()

        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.clear' }))
        await waitFor(() => {
            expect(screen.getByText('settingsView.security.cleared')).toBeTruthy()
        })
        expect(mocks.store.has('openrouterApiKey')).toBe(false)
    })

    it('rejects an OpenRouter or Anthropic key pasted into OpenAI and names the right field', async () => {
        render(<GeminiSecurityCard />)
        await selectProvider('OpenAI')

        enterKey('sk-...', OR_KEY)
        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.save' }))
        await waitFor(() => {
            expect(
                screen.getByText(
                    'settingsView.security.wrongProviderKey:{"provider":"OpenRouter"}',
                ),
            ).toBeTruthy()
        })
        expect(mocks.store.has('openaiApiKey')).toBe(false)

        enterKey('sk-...', ANTHROPIC_KEY)
        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.save' }))
        await waitFor(() => {
            expect(
                screen.getByText(
                    'settingsView.security.wrongProviderKey:{"provider":"Anthropic (Claude)"}',
                ),
            ).toBeTruthy()
        })
    })

    it('blocks OpenRouter key test in Local-Only Mode without calling fetch', async () => {
        const fetchMock = vi.fn()
        vi.stubGlobal('fetch', fetchMock)
        mocks.localOnly = true

        render(<GeminiSecurityCard />)
        await selectProvider('OpenRouter')
        enterKey('sk-or-...', OR_KEY)
        fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.test' }))

        await waitFor(() => {
            expect(screen.getByText('settingsView.security.testBlockedLocalOnly')).toBeTruthy()
        })
        expect(fetchMock).not.toHaveBeenCalled()
    })
})
