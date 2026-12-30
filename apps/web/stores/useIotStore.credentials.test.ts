import { beforeEach, describe, expect, it, vi } from 'vitest'

// The start loads the saved broker credential while the UI is already usable, so a new one
// can be typed while the saved one still decrypts. The newer one must win (GH #945 review).

const crypto = vi.hoisted(() => ({
    releaseDecrypt: (): void => undefined,
    failure: null as Error | null,
    DecryptionError: class extends Error {},
}))
vi.mock('@/services/cryptoService', () => ({
    DecryptionError: crypto.DecryptionError,
    encrypt: async (value: string) => `sealed:${value}`,
    decrypt: (value: string) =>
        new Promise<string>((resolve, reject) => {
            crypto.releaseDecrypt = () =>
                crypto.failure ? reject(crypto.failure) : resolve(value.slice(7))
        }),
}))

const load = async () => {
    vi.resetModules()
    const { useIotStore } = await import('./useIotStore')
    return useIotStore
}

describe('loading the saved broker credential', () => {
    beforeEach(() => {
        localStorage.clear()
        crypto.failure = null
    })

    it('applies the saved value when nothing changed meanwhile', async () => {
        const store = await load()
        const saved = 'grow-room'
        await store.getState().setPassword(saved)
        store.setState({ password: '' })
        const loading = store.getState().loadPersistedPassword()
        crypto.releaseDecrypt()
        await loading
        expect(store.getState().password).toBe(saved)
    })

    it.each([
        ['succeeds', null],
        ['fails', new crypto.DecryptionError()],
    ])(
        'keeps a value typed while the saved one decrypts, when decryption %s',
        async (_, failure) => {
            const store = await load()
            await store.getState().setPassword('grow-room')
            store.setState({ password: '' })
            const loading = store.getState().loadPersistedPassword()
            const typedLater = 'grow-room-2'
            await store.getState().setPassword(typedLater)
            crypto.failure = failure
            crypto.releaseDecrypt()
            await loading
            // Neither the saved value nor a failed decryption may replace the newer one.
            expect(store.getState().password).toBe(typedLater)
            expect(store.getState().encryptedPassword).toBe(`sealed:${typedLater}`)
        },
    )

    it.each([
        ['removes a saved value that is unreadable for good', new crypto.DecryptionError(), ''],
        [
            'keeps the saved value when the key database does not open',
            new Error('blocked'),
            'sealed:grow-room',
        ],
    ])('%s', async (_, failure, expected) => {
        const store = await load()
        await store.getState().setPassword('grow-room')
        store.setState({ password: '' })
        const loading = store.getState().loadPersistedPassword()
        crypto.failure = failure
        crypto.releaseDecrypt()
        await loading
        expect(store.getState().encryptedPassword).toBe(expected)
        expect(store.getState().password).toBe('')
    })
})
