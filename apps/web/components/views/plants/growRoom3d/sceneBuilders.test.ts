import { describe, expect, it } from 'vitest'
import { atmosphereOf } from './sceneBuilders'

describe('atmosphereOf', () => {
    it('gives the same, drawable air for every value that is no number', () => {
        const still = atmosphereOf(0)
        expect(still.count).toBeGreaterThan(0)
        for (const value of [Number.NaN, Number.POSITIVE_INFINITY]) {
            expect(atmosphereOf(value)).toEqual(still)
        }
        expect(atmosphereOf(1.2)).not.toEqual(still)
    })
})
