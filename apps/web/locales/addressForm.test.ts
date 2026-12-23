import { describe, expect, it } from 'vitest'
import { de } from './de'
import { nl } from './nl'

// The app addresses the reader informally ("du", "je"). A capital "Sie" or "Ihr"
// after a lower-case word or a comma can only be formal address in German; at the
// start of a sentence it may also mean "they", so that position is not checked.
const GERMAN_FORMAL = /(?<=[a-zäöüß,] )(Sie|Ihnen|Ihr|Ihre[mnrs]?)\b/u
// Dutch "u" is formal address, except as the hour unit in "18 u" or "u/dag".
const DUTCH_FORMAL = /(?<![\p{L}\p{N}/(])(?<!\p{N} )([Uu]|[Uu]w)(?![\p{L}\p{N}/'-])/u

const strings = (value: unknown, path = ''): [string, string][] => {
    if (typeof value === 'string') return [[path, value]]
    if (value === null || typeof value !== 'object') return []
    return Object.entries(value).flatMap(([key, child]) => strings(child, `${path}.${key}`))
}

const offenders = (locale: unknown, formal: RegExp): string[] =>
    strings(locale)
        .filter(([, text]) => formal.test(text))
        .map(([path, text]) => `${path}: ${text}`)

describe('form of address', () => {
    it('detects formal address and leaves third person and hours alone', () => {
        expect(offenders({ a: 'Bitte warten Sie kurz.' }, GERMAN_FORMAL)).toHaveLength(1)
        expect(offenders({ a: 'Sie vermehren sich schnell.' }, GERMAN_FORMAL)).toHaveLength(0)
        expect(offenders({ a: 'Stemt u in?' }, DUTCH_FORMAL)).toHaveLength(1)
        expect(offenders({ a: 'DLI (18 u), u/dag' }, DUTCH_FORMAL)).toHaveLength(0)
    })

    it('addresses the reader with "du" in German', () => {
        expect(offenders(de, GERMAN_FORMAL)).toEqual([])
    })

    it('addresses the reader with "je" in Dutch', () => {
        expect(offenders(nl, DUTCH_FORMAL)).toEqual([])
    })
})
