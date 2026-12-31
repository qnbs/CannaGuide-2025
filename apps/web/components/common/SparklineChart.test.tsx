import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { describe, expect, it } from 'vitest'
import SparklineChart from '@/components/common/SparklineChart'

const week = Array.from({ length: 7 }, (_, day) => ({ day, value: 0.8 + day * 0.05 }))

const renderChart = (props: Partial<ComponentProps<typeof SparklineChart>> = {}) => {
    const { container } = render(<SparklineChart points={week} label="VPD" {...props} />)
    return (selector: string) => [...container.querySelectorAll(selector)]
}

describe('SparklineChart', () => {
    it('is an image with a name', () => {
        renderChart({ label: 'VPD trend', height: 120 })
        expect(screen.getByRole('img', { name: 'VPD trend' }).getAttribute('height')).toBe('120')
    })

    it('draws one position per point, from left to right and higher values further up', () => {
        const [line] = renderChart({ color: '#ef4444' })('polyline')
        const positions = (line?.getAttribute('points') ?? '')
            .split(' ')
            .map((pair) => pair.split(',').map(Number))
        expect(positions).toHaveLength(week.length)
        expect(positions[0]).toEqual([40, 60])
        expect(positions.at(-1)).toEqual([252, 8])
        expect(line?.getAttribute('stroke')).toBe('#ef4444')
    })

    it('shows a placeholder instead of an empty chart', () => {
        const all = renderChart({ points: [] })
        expect(all('svg')).toHaveLength(0)
        expect(screen.getByText('--')).toBeDefined()
    })

    it('draws a single point and equal values inside of the chart', () => {
        for (const points of [[{ day: 0, value: 1.2 }], week.map((p) => ({ ...p, value: 1 }))]) {
            for (const dot of renderChart({ points })('circle')) {
                expect(Number(dot.getAttribute('cx'))).toBeGreaterThanOrEqual(40)
                expect(Number(dot.getAttribute('cy'))).toBeLessThanOrEqual(60)
            }
        }
    })

    it('leaves out the area and the dots on request', () => {
        const plain = renderChart({ showArea: false, showDots: false })
        expect([plain('polygon').length, plain('circle').length]).toEqual([0, 0])
        const full = renderChart()
        expect([full('polygon').length, full('circle').length]).toEqual([1, week.length])
    })

    it('labels the first, middle and last day and the last value', () => {
        const texts = renderChart({ unit: ' kPa' })('text').map((text) => text.textContent)
        expect(texts.filter((text) => text?.startsWith('D'))).toEqual(['D1', 'D4', 'D7'])
        expect(texts).toContain('1.10 kPa')
    })
})
