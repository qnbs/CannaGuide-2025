// GH #698: what the card says about the stored key must be true.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GeminiSecurityCard } from './GeminiSecurityCard'

const mocks = vi.hoisted(() => ({
    saveApiKey: vi.fn(),
    getApiKey: vi.fn(),
    getMaskedApiKey: vi.fn(),
    getProviderApiKey: vi.fn(),
    setProviderApiKey: vi.fn(),
}))

// One stable function, as i18next gives: the card reloads whenever `t` changes.
vi.mock('react-i18next', () => {
    const t = (key: string) => key
    return { useTranslation: () => ({ t }) }
})
vi.mock('@/services/apiKeyService', () => ({
    apiKeyService: {
        getApiKey: mocks.getApiKey,
        getMaskedApiKey: mocks.getMaskedApiKey,
        saveApiKey: mocks.saveApiKey,
        isValidApiKeyFormat: () => true,
        getApiKeyMetadata: () => null,
        isApiKeyRotationDue: () => false,
    },
}))
vi.mock('@/services/aiProviderService', () => ({
    aiProviderService: {
        getActiveProviderId: () => 'gemini',
        setActiveProviderId: vi.fn(),
        getAllProviders: () => [
            { id: 'gemini', label: 'Gemini' },
            { id: 'openai', label: 'OpenAI' },
        ],
        getProviderConfig: () => ({ placeholder: '', getKeyUrl: 'https://example.invalid' }),
        getProviderKeyMetadata: () => null,
        isProviderKeyRotationDue: () => false,
        isValidProviderKeyFormat: () => true,
        getProviderApiKey: mocks.getProviderApiKey,
        getMaskedProviderApiKey: vi.fn().mockResolvedValue(null),
        setProviderApiKey: mocks.setProviderApiKey,
    },
}))
vi.mock('@/services/aiRateLimiter', () => ({
    aiRateLimiter: {
        getTodayUsage: () => ({ requestCount: 0, totalTokens: 0 }),
        getAuditLog: () => [],
        getRemainingRequests: () => 0,
        clearAuditLog: () => undefined,
    },
}))
vi.mock('./CostTrackingSection', () => ({ CostTrackingSection: () => null }))
vi.mock('./SettingsShared', () => ({
    SettingsRow: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    SettingsSelect: ({ onChange }: { onChange: (value: string) => void }) => (
        <button type="button" onClick={() => onChange('openai')}>
            switch provider
        </button>
    ),
}))

const enterAndSave = (): void => {
    const input = document.querySelector('input[type="password"]')
    if (!input) throw new Error('no key input')
    fireEvent.change(input, { target: { value: 'made-up-key' } })
    fireEvent.click(screen.getByRole('button', { name: 'settingsView.security.save' }))
}
const storedKeyShown = () =>
    waitFor(() => expect(screen.getByText('settingsView.security.stored')).toBeInTheDocument())

beforeEach(() => {
    mocks.getApiKey.mockReset().mockResolvedValue('stored-key')
    mocks.getMaskedApiKey.mockReset().mockResolvedValue('masked')
    mocks.saveApiKey.mockReset().mockResolvedValue(undefined)
    mocks.getProviderApiKey.mockReset().mockResolvedValue(null)
    mocks.setProviderApiKey.mockReset().mockResolvedValue(undefined)
})

afterEach(cleanup)

describe('saving a key', () => {
    it('does not say the old key was kept when only reading it back failed', async () => {
        render(<GeminiSecurityCard />)
        await storedKeyShown()
        mocks.getMaskedApiKey.mockRejectedValue(new Error('read failed'))

        enterAndSave()

        await waitFor(() =>
            expect(document.body.textContent).toMatch(/security\.loadError|read failed/),
        )
        expect(document.body.textContent).not.toContain('settingsView.security.oldKeyKept')
    })

    it('forgets the stored key of the previous provider', async () => {
        render(<GeminiSecurityCard />)
        await storedKeyShown()
        mocks.getProviderApiKey.mockRejectedValue(new Error('read failed'))
        mocks.setProviderApiKey.mockRejectedValue(new Error('write failed'))

        fireEvent.click(screen.getByRole('button', { name: 'switch provider' }))
        await waitFor(() => expect(mocks.getProviderApiKey).toHaveBeenCalled())
        enterAndSave()

        await waitFor(() => expect(mocks.setProviderApiKey).toHaveBeenCalled())
        await waitFor(() => expect(document.body.textContent).toContain('write failed'))
        expect(document.body.textContent).not.toContain('settingsView.security.oldKeyKept')
    })
})
