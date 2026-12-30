import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GEMINI_API_KEY_STORAGE_KEY } from '@/constants'
import { aiProviderService } from '@/services/aiProviderService'
import { apiKeyService } from '@/services/apiKeyService'
import { indexedDBStorage } from '@/stores/indexedDBStorage'

vi.mock('@/services/localOnlyModeService', () => ({ isLocalOnlyMode: () => false }))

/** Well-formed, but encrypted with a key this profile does not have. */
const FOREIGN_PAYLOAD = JSON.stringify({
    v: 1,
    iv: btoa('0'.repeat(12)),
    data: btoa('x'.repeat(40)),
})

describe('a stored key that cannot be decrypted (#660)', () => {
    beforeEach(() => {
        localStorage.clear()
    })

    it('counts as no Gemini key, so the ciphertext is never sent as one', async () => {
        await indexedDBStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, FOREIGN_PAYLOAD)

        await expect(apiKeyService.getApiKey()).resolves.toBeNull()
        // Not deleted: only the user removes a key.
        await expect(indexedDBStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)).resolves.toBe(
            FOREIGN_PAYLOAD,
        )
    })

    it('counts as no key for the other providers', async () => {
        const setItem = vi.spyOn(indexedDBStorage, 'setItem')
        await aiProviderService.setProviderApiKey('openai', `sk-${'a1B2'.repeat(12)}`)
        const storageKey = setItem.mock.calls[0]?.[0]
        if (!storageKey) throw new Error('The key was not stored')
        await indexedDBStorage.setItem(storageKey, FOREIGN_PAYLOAD)

        await expect(aiProviderService.getProviderApiKey('openai')).resolves.toBeNull()
    })
})
