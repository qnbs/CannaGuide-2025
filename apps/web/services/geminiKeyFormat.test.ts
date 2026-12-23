import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROVIDER_CONFIGS, isValidProviderKeyFormat, redactApiKeys } from '@cannaguide/ai-core'
import { apiKeyService } from '@/services/apiKeyService'
import { logProviderError } from '@/utils/logProviderError'

// Made-up values, assembled at run time so that no scanner reads them as keys.
const authKey = `AQ.${'Ab8_-x'.repeat(8)}`
const dottedAuthKey = `AQ.${'Ab8x'.repeat(5)}.${'Cd9y'.repeat(5)}`
const standardKey = `AIza${'x'.repeat(35)}`

describe('Gemini key formats', () => {
    it.each([
        ['auth key', authKey],
        ['auth key containing a dot', dottedAuthKey],
        ['standard key', standardKey],
        ['pasted with spaces around it', `  ${authKey}  `],
    ])('accepts a %s', (_name, key) => {
        expect(apiKeyService.isValidApiKeyFormat(key)).toBe(true)
        expect(isValidProviderKeyFormat('gemini', key)).toBe(true)
    })

    it.each([
        ['only the prefix', 'AQ.'],
        ['too short', 'AQ.abc123'],
        ['prefix without the dot', `AQ${'x'.repeat(40)}`],
        ['a space inside', `AQ.${'x'.repeat(20)} ${'x'.repeat(20)}`],
        ['another prefix', `BQ.${'x'.repeat(40)}`],
    ])('rejects %s', (_name, key) => {
        expect(apiKeyService.isValidApiKeyFormat(key)).toBe(false)
        expect(isValidProviderKeyFormat('gemini', key)).toBe(false)
    })

    it('names both formats in the placeholder', () => {
        expect(PROVIDER_CONFIGS.gemini.placeholder).toContain('AQ.')
        expect(PROVIDER_CONFIGS.gemini.placeholder).toContain('AIza')
    })
})

describe('Gemini keys in logs', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    it.each([
        ['auth', authKey],
        ['dotted auth', dottedAuthKey],
        ['standard', standardKey],
        ['OpenAI project', `sk-proj-${'x'.repeat(40)}`],
        ['Anthropic', `sk-ant-${'x'.repeat(40)}`],
        ['xAI', `xai-${'x'.repeat(40)}`],
    ])('removes a %s key from a text and keeps the rest', (_name, key) => {
        const redacted = redactApiKeys(`request with key="${key}" failed (401)`)

        expect(redacted).toBe('request with key="[redacted]" failed (401)')
    })

    it('leaves ordinary text alone', () => {
        const text = 'See FAQ.entries-and-more, AQ.tsx or a task-runner-configuration'

        expect(redactApiKeys(text)).toBe(text)
    })

    it.each([
        ['an Error', new Error(`bad key ${authKey}`)],
        ['a string', `bad key ${authKey}`],
    ])('logs %s without the key', (_name, error) => {
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => undefined)

        logProviderError('Gemini API Error:', error)

        const logged = debug.mock.calls.flat().join(' ')
        expect(logged).toContain('bad key [redacted]')
        expect(logged).not.toContain(authKey)
    })

    it.each([
        ['a plain object', { status: 401, message: `bad key ${authKey}` }],
        ['an Error with a cause', new Error('request failed', { cause: `bad key ${authKey}` })],
    ])('keeps the details of %s', (_name, error) => {
        const debug = vi.spyOn(console, 'debug').mockImplementation(() => undefined)

        logProviderError('Gemini API Error:', error)

        const logged = debug.mock.calls.flat().join(' ')
        expect(logged).toContain('bad key [redacted]')
        expect(logged).not.toContain(authKey)
    })
})
