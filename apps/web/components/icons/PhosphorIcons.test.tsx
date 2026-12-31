import { createHash } from 'node:crypto'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import phosphor from './phosphorPaths.json'
import { PhosphorIcons } from './PhosphorIcons'

const drawingOf = (icon: ReactElement) =>
    [...render(icon).container.querySelectorAll('path')].map((path) => path.getAttribute('d'))

describe('PhosphorIcons', () => {
    // 91 of 100 paths were made up. Half of the icons were shapes nobody could read, and the one
    // for an upload had an arrow that pointed down.
    it('holds the original drawings, as the generator wrote them', () => {
        const found = createHash('sha256').update(JSON.stringify(phosphor.icons)).digest('hex')
        expect(found, 'run scripts/generate-phosphor-icons.mjs, never edit a path').toBe(
            phosphor.sha256,
        )
    })

    it('draws every icon, and no two alike', () => {
        const drawings = Object.values(PhosphorIcons).map((Icon) => drawingOf(<Icon />).join())
        expect(drawings.every((drawing) => drawing.length > 20)).toBe(true)
        expect(new Set(drawings).size).toBe(Object.keys(phosphor.icons).length + 1)
    })

    it('draws the filled form where there is one, and passes on class and style', () => {
        const { Heart, ThumbsUp, Fan } = PhosphorIcons
        expect(drawingOf(<Heart weight="fill" />)).toEqual([phosphor.icons.Heart.fill])
        expect(drawingOf(<ThumbsUp weight="fill" />)).toEqual([phosphor.icons.ThumbsUp.fill])
        expect(drawingOf(<ThumbsUp />)).toEqual([phosphor.icons.ThumbsUp.regular])
        const { container } = render(<Fan className="text-lg" style={{ opacity: 0.5 }} />)
        const svg = container.querySelector('svg')
        expect(svg?.getAttribute('class')).toBe('text-lg')
        expect(svg?.style.opacity).toBe('0.5')
        expect(svg?.getAttribute('aria-hidden')).toBe('true')
    })
})
