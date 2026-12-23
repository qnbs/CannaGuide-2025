// GH #698: an old key is a warning, not a reason to delete it, and it is only
// replaced once the new one has been verified and stored.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GEMINI_API_KEY_STORAGE_KEY } from '@/constants'
import { aiProviderService } from '@/services/aiProviderService'
import { apiKeyService } from '@/services/apiKeyService'
import { decrypt } from '@/services/cryptoService'

const mocks = vi.hoisted(() => ({
    store: new Map<string, string>(),
    setItem: vi.fn(),
    generateContent: vi.fn(),
    localOnly: false,
}))

vi.mock('@/stores/indexedDBStorage', () => ({
    indexedDBStorage: {
        getItem: vi.fn(async (key: string) => mocks.store.get(key) ?? null),
        setItem: mocks.setItem,
        removeItem: vi.fn(async (key: string) => {
            mocks.store.delete(key)
        }),
    },
}))
vi.mock('@/services/cryptoService', () => ({
    encrypt: vi.fn(async (value: string) => `enc:${value}`),
    decrypt: vi.fn(async (value: string) => value.slice(4)),
    isEncryptedPayload: (value: string) => value.startsWith('enc:'),
    ensureEncrypted: vi.fn(),
}))
vi.mock('@/services/localOnlyModeService', () => ({ isLocalOnlyMode: () => mocks.localOnly }))
vi.mock('@google/genai', () => ({
    GoogleGenAI: class {
        models = { generateContent: mocks.generateContent }
    },
}))

const OLD_KEY = 'AIzaSyOLD1234567890abcdefgh'
const NEW_KEY = 'AIzaSyNEW1234567890abcdefgh'
const stored = () => mocks.store.get(GEMINI_API_KEY_STORAGE_KEY)
const longAgo = JSON.stringify({ updatedAt: Date.now() - 400 * 24 * 60 * 60 * 1000 })

beforeEach(() => {
    localStorage.clear()
    mocks.store.clear()
    mocks.localOnly = false
    mocks.generateContent.mockReset().mockResolvedValue({ text: 'OK' })
    mocks.setItem.mockReset().mockImplementation(async (key: string, value: string) => {
        mocks.store.set(key, value)
    })
})

describe('a key past the rotation window', () => {
    it('keeps working and stays stored (Gemini)', async () => {
        mocks.store.set(GEMINI_API_KEY_STORAGE_KEY, `enc:${OLD_KEY}`)
        localStorage.setItem('cg.gemini.apiKey.meta.v1', longAgo)

        await expect(apiKeyService.getApiKey()).resolves.toBe(OLD_KEY)
        await expect(apiKeyService.getApiKey()).resolves.toBe(OLD_KEY)
        expect(apiKeyService.isApiKeyRotationDue()).toBe(true)
        expect(stored()).toBe(`enc:${OLD_KEY}`)
    })

    it.each(aiProviderService.getAllProviders())(
        'keeps working and stays stored ($id)',
        async ({ id, keyStorageKey }) => {
            mocks.store.set(keyStorageKey, 'enc:secret-value')
            localStorage.setItem(`cg.ai.provider.${id}.meta.v1`, longAgo)

            await expect(aiProviderService.getProviderApiKey(id)).resolves.toBe('secret-value')
            expect(aiProviderService.isProviderKeyRotationDue(id)).toBe(true)
            expect(mocks.store.get(keyStorageKey)).toBe('enc:secret-value')
        },
    )
})

describe('replacing a stored Gemini key', () => {
    beforeEach(() => {
        mocks.store.set(GEMINI_API_KEY_STORAGE_KEY, `enc:${OLD_KEY}`)
    })

    it('stores the new key once it passed the test', async () => {
        await apiKeyService.saveApiKey(NEW_KEY)

        expect(mocks.generateContent).toHaveBeenCalledOnce()
        expect(stored()).toBe(`enc:${NEW_KEY}`)
    })

    it('keeps the old key when the new one fails the test', async () => {
        mocks.generateContent.mockRejectedValue(new Error('API key not valid'))

        await expect(apiKeyService.saveApiKey(NEW_KEY)).rejects.toThrow(
            'settingsView.security.testError',
        )
        expect(stored()).toBe(`enc:${OLD_KEY}`)
    })

    it('keeps the old key when the new one cannot be stored', async () => {
        mocks.setItem.mockRejectedValue(new Error('quota'))

        await expect(apiKeyService.saveApiKey(NEW_KEY)).rejects.toThrow('quota')
        expect(stored()).toBe(`enc:${OLD_KEY}`)
    })

    it('keeps the old key in Local-Only Mode, where no test can be sent', async () => {
        mocks.localOnly = true

        await expect(apiKeyService.saveApiKey(NEW_KEY)).rejects.toThrow(
            'settingsView.security.testBlockedLocalOnly',
        )
        expect(mocks.generateContent).not.toHaveBeenCalled()
        expect(stored()).toBe(`enc:${OLD_KEY}`)
    })

    it('replaces a value that cannot be read, without a request', async () => {
        mocks.store.set(GEMINI_API_KEY_STORAGE_KEY, '   ')
        mocks.localOnly = true

        await apiKeyService.saveApiKey(NEW_KEY)

        expect(stored()).toBe(`enc:${NEW_KEY}`)
        expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('keeps the old key when the encryption key cannot be loaded', async () => {
        mocks.store.set(GEMINI_API_KEY_STORAGE_KEY, `enc:${OLD_KEY}`)
        vi.mocked(decrypt).mockRejectedValueOnce(new Error('key load failed'))

        await expect(apiKeyService.saveApiKey(NEW_KEY)).rejects.toThrow(
            'settingsView.security.saveError',
        )
        expect(stored()).toBe(`enc:${OLD_KEY}`)
    })

    it('does not bring back a key that was removed during the test', async () => {
        mocks.store.set(GEMINI_API_KEY_STORAGE_KEY, `enc:${OLD_KEY}`)
        mocks.generateContent.mockImplementation(async () => {
            await apiKeyService.clearApiKey()
            return { text: 'OK' }
        })

        await expect(apiKeyService.saveApiKey(NEW_KEY)).rejects.toThrow(
            'settingsView.security.saveError',
        )
        expect(stored()).toBeUndefined()
    })

    it('saves a first key without a request, also in Local-Only Mode', async () => {
        mocks.store.clear()
        mocks.localOnly = true

        await apiKeyService.saveApiKey(NEW_KEY)

        expect(mocks.generateContent).not.toHaveBeenCalled()
        expect(stored()).toBe(`enc:${NEW_KEY}`)
    })
})
