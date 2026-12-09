import { afterEach, describe, it, expect, vi } from 'vitest'
import { escapeXml, resolveStyle } from './strainImageSvgUtils'

vi.mock('@/utils/random', () => ({
    secureRandom: vi.fn(() => 0.99),
}))

// Delegates to the real DOMPurify; a test can make it return no fragment, which DOMPurify
// 3.5 allows for RETURN_DOM_FRAGMENT.
const dompurifyState = vi.hoisted(() => ({ returnNoFragment: false }))
vi.mock('dompurify', async () => {
    const actual = await vi.importActual<typeof import('dompurify')>('dompurify')
    return {
        default: {
            sanitize: (value: string, config: object) =>
                dompurifyState.returnNoFragment ? null : actual.default.sanitize(value, config),
        },
    }
})

afterEach(() => {
    dompurifyState.returnNoFragment = false
})

describe('strainImageSvgUtils', () => {
    describe('escapeXml', () => {
        it('escapes XML special characters', () => {
            expect(escapeXml('Tom & "Jerry"')).toBe('Tom &amp; &quot;Jerry&quot;')
        })

        it('preserves plain text with ampersands', () => {
            expect(escapeXml('N-P-K & Ca')).toBe('N-P-K &amp; Ca')
        })

        it('strips HTML tags via DOMPurify', () => {
            expect(escapeXml('<b>bold</b>')).toBe('bold')
        })

        it('escapes text with a < once, not twice', () => {
            expect(escapeXml('8<9 & up')).toBe('8&lt;9 &amp; up')
            expect(escapeXml('a & <b>x</b>')).toBe('a &amp; x')
        })

        it('yields no text, never the raw input, when sanitization returns no fragment', () => {
            dompurifyState.returnNoFragment = true
            expect(escapeXml('<img src=x onerror=alert(1)> & more')).toBe('')
        })
    })

    describe('resolveStyle', () => {
        it('returns concrete style unchanged', () => {
            expect(resolveStyle('botanical')).toBe('botanical')
            expect(resolveStyle('cyberpunk')).toBe('cyberpunk')
        })

        it('picks a random style when style is random', () => {
            expect(resolveStyle('random')).toBe('cyberpunk')
        })
    })
})
