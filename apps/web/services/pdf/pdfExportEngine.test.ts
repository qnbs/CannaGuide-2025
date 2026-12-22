import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PlantStage, StrainType } from '@/types'
import type { Plant, RecommendationItem, SavedSetup } from '@/types'

const saved = vi.hoisted(() => [] as { name: string; pdf: string }[])

// The real jsPDF and jspdf-autotable run here; only save() is replaced so the document can be
// inspected. Mocking the whole library hides broken plugin wiring and a broken fflate.
vi.mock('jspdf', async (importOriginal) => {
    const actual = await importOriginal<typeof import('jspdf')>()
    function CapturingPdf() {
        const doc = new actual.jsPDF()
        vi.spyOn(doc, 'save').mockImplementation((name?: string) => {
            saved.push({ name: name ?? '', pdf: doc.output() })
            return doc
        })
        return doc
    }
    // Plugins register on the static API object, so the wrapper must expose the real one.
    CapturingPdf.API = actual.jsPDF.API
    return { ...actual, default: CapturingPdf, jsPDF: CapturingPdf }
})

// The enhanced report asks the AI service first; offline it falls back to its own summary.
vi.mock('@/services/aiFacade', () => ({
    aiService: { getPlantAdvice: vi.fn().mockRejectedValue(new Error('offline')) },
}))

import { exportEquipmentPlanPdf } from '../equipmentPlanExportService'
import { exportPlantReportPdf } from '../export/plantReportExport'
import { exportSetupsAsPdf } from '../export/setupExport'
import { exportStrainsAsPdf } from '../export/strainExport'
import { generateEnhancedGrowReport } from './generateEnhancedGrowReport'
import { generateGrowReport } from './generateGrowReport'

const t = ((key: string) => key) as never

const ONE_PIXEL_PNG =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const strain: Plant['strain'] = {
    id: 'strain-1',
    name: 'Engine Haze',
    type: StrainType.Hybrid,
    floweringType: 'Photoperiod',
    thc: 20,
    cbd: 1,
    floweringTime: 63,
    agronomic: { difficulty: 'Medium', yield: 'High', height: 'Medium' },
    geneticModifiers: {
        pestResistance: 1,
        nutrientUptakeRate: 1,
        stressTolerance: 1,
        rue: 1.4,
        vpdTolerance: { min: 0.8, max: 1.4 },
        transpirationFactor: 1,
        stomataSensitivity: 1,
    },
}

const item = (name: string): RecommendationItem => ({ name, price: 10, rationale: 'fits' })

const setup: SavedSetup = {
    id: 'setup-1',
    name: 'Engine Setup',
    createdAt: 0,
    totalCost: 80,
    recommendation: {
        tent: item('Engine Tent'),
        light: item('Light'),
        ventilation: item('Fan'),
        circulationFan: item('Clip fan'),
        pots: item('Pots'),
        soil: item('Soil'),
        nutrients: item('Feed'),
        extra: item('Extra'),
        proTip: 'Keep it cool.',
    },
    sourceDetails: {
        plantCount: '1',
        experience: 'beginner',
        budget: 500,
        priorities: ['yield'],
        customNotes: '',
        growSpace: { width: 80, depth: 80 },
        floweringTypePreference: 'any',
    },
}

const plant = {
    id: 'plant-1',
    name: 'Engine Plant',
    strain,
    stage: PlantStage.Flowering,
    age: 30,
    createdAt: 0,
    health: 85,
    harvestData: null,
    environment: { vpd: 1.2, internalTemperature: 24, internalHumidity: 55 },
    journal: [{ id: 'j1', createdAt: 0, type: 'OBSERVATION', notes: 'engine-journal-note' }],
} as unknown as Plant

const readBlob = (blob: Blob): Promise<string> =>
    new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.readAsText(blob)
    })

const onlyDocument = () => {
    expect(saved).toHaveLength(1)
    expect(saved[0]?.pdf.startsWith('%PDF-')).toBe(true)
    return saved[0]!
}

describe('PDF export with the real PDF engine', () => {
    beforeEach(() => {
        saved.length = 0
    })

    it('writes the strain export', () => {
        exportStrainsAsPdf([strain], 'strains', t)
        expect(onlyDocument().pdf).toContain('Engine Haze')
    })

    it('writes the setup export including its tables', () => {
        exportSetupsAsPdf([setup], 'setups', t)
        expect(onlyDocument().pdf).toContain('Engine Tent')
    })

    it('writes the plant report including a table and an embedded PNG', async () => {
        await exportPlantReportPdf({ plant, t, photos: [ONE_PIXEL_PNG] })
        const { pdf } = onlyDocument()
        expect(pdf).toContain('engine-journal-note')
        expect(pdf).toContain('/Subtype /Image')
    })

    it('writes the equipment plan including its tables', async () => {
        const blobs: Blob[] = []
        vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
            if (blob instanceof Blob) blobs.push(blob)
            return 'blob:test'
        })
        exportEquipmentPlanPdf(
            {
                roomDimensions: { width: 80, depth: 80, height: 180 },
                sharedLightWattage: 200,
                budgetItems: { 'engine-budget-line': 25 },
                budgetTotal: 25,
            },
            'en',
        )
        expect(blobs).toHaveLength(1)
        expect(await readBlob(blobs[0]!)).toContain('Engine-budget-line')
    })

    it.each([
        ['grow report', () => generateGrowReport(plant, [...plant.journal])],
        ['enhanced grow report', () => generateEnhancedGrowReport(plant, [...plant.journal], [], [])],
    ])('writes the %s including its tables', async (_name, generate) => {
        const { blob } = await generate()
        const pdf = await readBlob(blob)
        expect(pdf.startsWith('%PDF-')).toBe(true)
        expect(pdf).toContain('engine-journal-note')
    })
})
