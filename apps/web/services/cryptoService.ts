// ---------------------------------------------------------------------------
// Consolidated AES-256-GCM Encryption Service (Web Crypto API)
// ---------------------------------------------------------------------------
// Single source of truth for all API key encryption/decryption.
// Uses a single non-exportable AES-256-GCM key persisted in IndexedDB.
// ---------------------------------------------------------------------------

const CRYPTO_KEY_STORAGE = 'cg.crypto.key.v1'
const SECURE_DB_NAME = 'CannaGuideSecureDB'
const SECURE_DB_VERSION = 1
const SECURE_STORE = 'crypto_keys'
const SECURE_KEY_ID = 'api-key-encryption'

let secureDb: IDBDatabase | null = null
let secureDbPromise: Promise<IDBDatabase> | null = null
let secureDbEpoch = 0
let secureDbEraseHold = false

const discardSecureDb = (): void => {
    secureDbEpoch += 1
    secureDb?.close()
    secureDb = null
    secureDbPromise = null
}
let cachedEncryptionKey: CryptoKey | null = null

/**
 * The payload is encrypted, but not with this profile's key, or it is damaged. Callers
 * treat the value as missing: the ciphertext itself must never be used as a credential.
 */
export class DecryptionError extends Error {
    override readonly name = 'DecryptionError'

    constructor() {
        super('[cryptoService] The stored value cannot be decrypted.')
    }
}

const toIndexedDbError = (error: DOMException | null, fallbackMessage: string): Error =>
    error ?? new Error(fallbackMessage)

const bytesToBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes))

const base64ToBytes = (value: string): Uint8Array<ArrayBuffer> => {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }
    return bytes
}

interface EncryptedPayload {
    v: number
    iv: string
    data: string
}

const parseEncryptedPayload = (payload: string): EncryptedPayload | null => {
    try {
        const parsed: unknown = JSON.parse(payload)
        if (
            typeof parsed === 'object' &&
            parsed !== null &&
            'v' in parsed &&
            'iv' in parsed &&
            'data' in parsed &&
            (parsed as Record<string, unknown>)['v'] === 1 &&
            typeof (parsed as Record<string, unknown>)['iv'] === 'string' &&
            typeof (parsed as Record<string, unknown>)['data'] === 'string' &&
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            ((parsed as Record<string, unknown>)['iv'] as string).length > 0 &&
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
            ((parsed as Record<string, unknown>)['data'] as string).length > 0
        ) {
            return {
                v: 1,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
                iv: (parsed as Record<string, unknown>)['iv'] as string,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
                data: (parsed as Record<string, unknown>)['data'] as string,
            }
        }
    } catch {
        return null
    }

    return null
}

async function getOrCreateEncryptionKey(): Promise<CryptoKey> {
    if (cachedEncryptionKey) return cachedEncryptionKey

    const persisted = await getPersistedEncryptionKey()
    if (persisted) {
        cachedEncryptionKey = persisted
        return persisted
    }

    const legacy = await importLegacyEncryptionKey()
    if (legacy) return migrateLegacyEncryptionKey(legacy)

    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
        'encrypt',
        'decrypt',
    ])
    cachedEncryptionKey = await storeEncryptionKeyOnce(key)
    return cachedEncryptionKey
}

function openSecureDb(): Promise<IDBDatabase> {
    if (secureDbEraseHold) {
        return Promise.reject(new Error('[cryptoService] Secure database is closed for erase.'))
    }
    if (secureDb) return Promise.resolve(secureDb)
    if (secureDbPromise) return secureDbPromise

    const epoch = secureDbEpoch
    secureDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(SECURE_DB_NAME, SECURE_DB_VERSION)

        request.onupgradeneeded = () => {
            const db = request.result
            if (!db.objectStoreNames.contains(SECURE_STORE)) {
                db.createObjectStore(SECURE_STORE)
            }
        }

        request.onsuccess = () => {
            const opened = request.result
            if (epoch !== secureDbEpoch || secureDbEraseHold) {
                opened.close()
                reject(new Error('[cryptoService] Secure database closed before open finished.'))
                return
            }
            secureDb = opened
            secureDb.onclose = () => {
                secureDb = null
                secureDbPromise = null
            }
            secureDb.onversionchange = () => {
                secureDb?.close()
                secureDb = null
                secureDbPromise = null
            }
            resolve(secureDb)
        }

        request.onerror = () => {
            secureDbPromise = null
            reject(
                toIndexedDbError(request.error, '[cryptoService] Failed to open secure database.'),
            )
        }
    })

    return secureDbPromise
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () =>
            reject(toIndexedDbError(request.error, '[cryptoService] IndexedDB request failed.'))
    })
}

async function getPersistedEncryptionKey(): Promise<CryptoKey | null> {
    const db = await openSecureDb()
    const transaction = db.transaction(SECURE_STORE, 'readonly')
    const store = transaction.objectStore(SECURE_STORE)
    const result = await requestToPromise(store.get(SECURE_KEY_ID))
    return result instanceof CryptoKey ? result : null
}

/**
 * Stores `key` unless a key exists, and resolves to the stored one when the transaction
 * is complete. Two tabs that both start without a key thus end up with the same one;
 * replacing a key would make everything encrypted with it unreadable (#660).
 */
async function storeEncryptionKeyOnce(key: CryptoKey): Promise<CryptoKey> {
    const db = await openSecureDb()
    return new Promise<CryptoKey>((resolve, reject) => {
        const transaction = db.transaction(SECURE_STORE, 'readwrite')
        const store = transaction.objectStore(SECURE_STORE)
        const existing: IDBRequest<unknown> = store.get(SECURE_KEY_ID)
        let stored = key
        existing.onsuccess = () => {
            if (existing.result instanceof CryptoKey) stored = existing.result
            else store.put(key, SECURE_KEY_ID)
        }
        transaction.oncomplete = () => resolve(stored)
        transaction.onabort = () =>
            reject(
                toIndexedDbError(
                    transaction.error,
                    '[cryptoService] The encryption key could not be stored.',
                ),
            )
    })
}

/** The key that older versions kept in localStorage, or null when there is no usable one. */
async function importLegacyEncryptionKey(): Promise<CryptoKey | null> {
    try {
        const storedRaw = localStorage.getItem(CRYPTO_KEY_STORAGE)
        if (!storedRaw) return null
        // Pass Uint8Array directly as BufferSource -- avoids Node.js
        // ArrayBuffer pool issues where .buffer returns oversized backing store.
        return await crypto.subtle.importKey(
            'raw',
            base64ToBytes(storedRaw),
            { name: 'AES-GCM' },
            false,
            ['encrypt', 'decrypt'],
        )
    } catch (error) {
        console.debug('[cryptoService] The legacy key cannot be read.', error)
        return null
    }
}

/**
 * Moves the legacy key into the secure database. It is removed from localStorage only
 * once it is stored there: until then it is the only key that can read the user's
 * credentials, so a failed move keeps it, works with it and is tried again later.
 */
async function migrateLegacyEncryptionKey(legacy: CryptoKey): Promise<CryptoKey> {
    try {
        cachedEncryptionKey = await storeEncryptionKeyOnce(legacy)
    } catch (error) {
        console.debug('[cryptoService] The legacy key stays in place for now.', error)
        return legacy
    }
    try {
        localStorage.removeItem(CRYPTO_KEY_STORAGE)
    } catch {
        // Ignore cleanup failures after successful migration.
    }
    return cachedEncryptionKey
}

/** Close the secure-key database connection and refuse new opens until release. */
export function closeSecureDb(): void {
    secureDbEraseHold = true
    discardSecureDb()
}

/** Allow new opens after a failed erase. A successful full erase reloads instead. */
export function releaseSecureDbAfterErase(): void {
    secureDbEraseHold = false
}

export async function encrypt(plaintext: string): Promise<string> {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await getOrCreateEncryptionKey()
    const encoded = new TextEncoder().encode(plaintext)
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
    return JSON.stringify({
        v: 1,
        iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(encrypted)),
    })
}

/** Decrypts a payload of `encrypt`; other text is returned as it is. Throws DecryptionError. */
export async function decrypt(payload: string): Promise<string> {
    const parsed = parseEncryptedPayload(payload)
    if (!parsed) return payload

    const key = await getOrCreateEncryptionKey()
    try {
        const iv = base64ToBytes(parsed.iv)
        const encrypted = base64ToBytes(parsed.data)
        // Pass Uint8Array directly as BufferSource -- consistent with encrypt()
        // and avoids Node.js ArrayBuffer pool issues (see 3d064a4).
        const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted)
        return new TextDecoder().decode(decrypted)
    } catch {
        throw new DecryptionError()
    }
}

/** Check if a string looks like an encrypted payload (starts with `{`) */
export function isEncryptedPayload(value: string): boolean {
    return value.trim().startsWith('{')
}

/**
 * If the value is not already encrypted, encrypt it and return the encrypted
 * payload together with a migration flag.  Callers can use the flag to
 * persist the encrypted value back to IndexedDB (best-effort migration).
 */
export async function ensureEncrypted(
    value: string,
): Promise<{ payload: string; migrated: boolean }> {
    if (isEncryptedPayload(value)) {
        return { payload: value, migrated: false }
    }
    const encrypted = await encrypt(value)
    return { payload: encrypted, migrated: true }
}

/**
 * Emergency key deletion: wipe the encryption key and close the secure DB.
 * After calling this, all encrypted data becomes irrecoverable.
 */
export async function deleteEncryptionKey(): Promise<void> {
    cachedEncryptionKey = null
    try {
        const db = await openSecureDb()
        const transaction = db.transaction(SECURE_STORE, 'readwrite')
        const store = transaction.objectStore(SECURE_STORE)
        await requestToPromise(store.delete(SECURE_KEY_ID))
    } catch {
        // Best-effort: if DB is already gone, that is fine.
    }
    try {
        localStorage.removeItem(CRYPTO_KEY_STORAGE)
    } catch {
        // Ignore cleanup failures.
    }
}
