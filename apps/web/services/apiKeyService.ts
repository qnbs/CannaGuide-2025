import { isValidProviderKeyFormat, PROVIDER_CONFIGS } from '@cannaguide/ai-core'
import { GEMINI_API_KEY_STORAGE_KEY } from '@/constants'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import { encrypt, decrypt, isEncryptedPayload, ensureEncrypted } from '@/services/cryptoService'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'

const GEMINI_API_KEY_METADATA_KEY = 'cg.gemini.apiKey.meta.v1'
const KEY_ROTATION_WINDOW_MS = 90 * 24 * 60 * 60 * 1000

interface ApiKeyMetadata {
    updatedAt: number
}

const isRotationDue = (metadata: ApiKeyMetadata | null): boolean => {
    if (!metadata) return false
    return Date.now() - metadata.updatedAt >= KEY_ROTATION_WINDOW_MS
}

const normalizeApiKey = (apiKey: string): string => apiKey.trim()

const loadMetadata = (): ApiKeyMetadata | null => {
    try {
        const raw = localStorage.getItem(GEMINI_API_KEY_METADATA_KEY)
        if (!raw) return null
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const parsed = JSON.parse(raw) as ApiKeyMetadata
        if (!parsed || typeof parsed.updatedAt !== 'number') return null
        return parsed
    } catch {
        return null
    }
}

const saveMetadata = (metadata: ApiKeyMetadata): void => {
    try {
        localStorage.setItem(GEMINI_API_KEY_METADATA_KEY, JSON.stringify(metadata))
    } catch {
        // Best-effort only.
    }
}

const refuseInLocalOnlyMode = (): void => {
    if (isLocalOnlyMode()) throw new Error('settingsView.security.testBlockedLocalOnly')
}

/** A failed SDK load is a failed test, like any other error before the answer. */
const loadGeminiSdk = async (): Promise<typeof import('@google/genai')> => {
    try {
        return await import('@google/genai')
    } catch {
        throw new Error('settingsView.security.testError')
    }
}

/** A key that cannot be read right now is not one to overwrite without its test. */
const assertReadable = async (stored: string): Promise<void> => {
    if (!isEncryptedPayload(stored)) return
    try {
        await decrypt(stored)
    } catch {
        throw new Error('settingsView.security.saveError')
    }
}

export const apiKeyService = {
    isValidApiKeyFormat(apiKey: string): boolean {
        const normalized = normalizeApiKey(apiKey)
        return isValidProviderKeyFormat('gemini', normalized)
    },

    async getApiKey(): Promise<string | null> {
        const key = await indexedDBStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)
        if (!key || typeof key !== 'string') {
            return null
        }

        let resolved = key
        if (isEncryptedPayload(key)) {
            try {
                resolved = await decrypt(key)
            } catch {
                return null
            }
        } else {
            // Auto-migrate unencrypted key to AES-256-GCM
            try {
                const { payload, migrated } = await ensureEncrypted(key)
                if (migrated) {
                    await indexedDBStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, payload)
                }
            } catch {
                // Migration is best-effort; the plain key still works this call.
            }
        }

        const trimmed = normalizeApiKey(resolved)
        return trimmed.length > 0 ? trimmed : null
    },

    async getMaskedApiKey(): Promise<string | null> {
        const key = await this.getApiKey()
        if (!key) {
            return null
        }

        const prefix = key.slice(0, 6)
        const suffix = key.slice(-4)
        return `${prefix}••••••••••••${suffix}`
    },

    async setApiKey(apiKey: string): Promise<void> {
        const normalized = normalizeApiKey(apiKey)
        if (!this.isValidApiKeyFormat(normalized)) {
            throw new Error('settingsView.security.invalid')
        }

        const encryptedPayload = await encrypt(normalized)
        await indexedDBStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, encryptedPayload)
        saveMetadata({ updatedAt: Date.now() })
    },

    /**
     * Save a key from the settings. A stored key is only overwritten once the new one
     * has passed the live test, so a failed replacement keeps the old key.
     */
    async saveApiKey(apiKey: string): Promise<void> {
        const stored = await indexedDBStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)
        if (typeof stored === 'string' && stored.trim().length > 0) {
            await assertReadable(stored)
            await this.validateApiKey(apiKey)
            // Removed or replaced while the test ran: that decision stands.
            if ((await indexedDBStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)) !== stored) {
                throw new Error('settingsView.security.saveError')
            }
        }
        await this.setApiKey(apiKey)
    },

    async validateApiKey(apiKey: string): Promise<void> {
        const normalized = normalizeApiKey(apiKey)
        if (!this.isValidApiKeyFormat(normalized)) {
            throw new Error('settingsView.security.invalid')
        }
        // The Gemini SDK sends its own requests, outside the egress gate
        // (services/net/egress.ts): refuse before it is loaded, and again after
        // the import, in case Local-Only Mode was switched on meanwhile.
        refuseInLocalOnlyMode()
        const { GoogleGenAI } = await loadGeminiSdk()
        refuseInLocalOnlyMode()

        try {
            const ai = new GoogleGenAI({ apiKey: normalized })
            await ai.models.generateContent({
                model: PROVIDER_CONFIGS.gemini.models.text.model,
                contents: 'Healthcheck: reply with OK only.',
                config: { automaticContinuation: false, store: false },
            })
        } catch {
            throw new Error('settingsView.security.testError')
        }
    },

    async validateStoredApiKey(): Promise<void> {
        const key = await this.getApiKey()
        if (!key) {
            throw new Error('ai.error.missingApiKey')
        }

        await this.validateApiKey(key)
    },

    async clearApiKey(): Promise<void> {
        await indexedDBStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY)
        try {
            localStorage.removeItem(GEMINI_API_KEY_METADATA_KEY)
        } catch {
            // Ignore cleanup failures.
        }
    },

    getApiKeyMetadata(): ApiKeyMetadata | null {
        return loadMetadata()
    },

    isApiKeyRotationDue(): boolean {
        return isRotationDue(loadMetadata())
    },
}
