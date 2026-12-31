import { act, fireEvent, screen } from '@testing-library/react'
import { type Object3D, type PerspectiveCamera, type Scene, WebGLRenderer } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { plantSimulationService } from '@/services/plantSimulationService'
import { setSetting } from '@/stores/slices/settingsSlice'
import {
    addPlant,
    removePlant,
    setGlobalEnvironment,
    updatePlant,
} from '@/stores/slices/simulationSlice'
import { createTestStore, renderWithProviders } from '@/tests/test-utils'
import { type GrowSetup, PlantStage, type Strain, StrainType } from '@/types'
import { GrowRoom3D } from './GrowRoom3D'

/** What the graphics card would have been asked to draw. jsdom has none. */
const gpu = vi.hoisted(() => ({
    created: 0,
    disposed: 0,
    drawings: [] as { plantsAt: number[]; camera: number[]; parts: string[] }[],
}))

vi.mock('three', async (importOriginal) => {
    const three = await importOriginal<typeof import('three')>()
    // Pots are the only cylinders of this size; each stands where its plant stands.
    const isPot = (object: Object3D): boolean =>
        object instanceof three.Mesh &&
        object.geometry instanceof three.CylinderGeometry &&
        object.geometry.parameters.radiusTop === 0.18

    const WebGLRenderer = vi.fn(function () {
        gpu.created += 1
        return {
            setSize: vi.fn(),
            setPixelRatio: vi.fn(),
            dispose: () => {
                gpu.disposed += 1
            },
            render: (scene: Scene, camera: PerspectiveCamera) => {
                const plantsAt: number[] = []
                const parts: string[] = []
                scene.traverse((object) => {
                    parts.push(object.uuid)
                    if (isPot(object)) plantsAt.push(object.getWorldPosition(new three.Vector3()).x)
                })
                gpu.drawings.push({ plantsAt, camera: camera.position.toArray(), parts })
            },
        }
    })
    return { ...three, WebGLRenderer }
})

const STRAIN: Strain = {
    id: 'strain',
    name: 'Same Name',
    type: StrainType.Hybrid,
    thc: 20,
    cbd: 1,
    floweringTime: 56,
    floweringType: 'Photoperiod',
    agronomic: { difficulty: 'Medium', yield: 'Medium', height: 'Medium' },
    geneticModifiers: {
        pestResistance: 1,
        nutrientUptakeRate: 1,
        stressTolerance: 1,
        rue: 1,
        vpdTolerance: { min: 0.8, max: 1.6 },
        transpirationFactor: 1,
        stomataSensitivity: 1,
    },
}

const SETUP: GrowSetup = {
    lightType: 'LED',
    lightWattage: 300,
    lightHours: 18,
    ventilation: 'medium',
    hasCirculationFan: true,
    potSize: 11,
    potType: 'Fabric',
    medium: 'Soil',
    dynamicLighting: false,
}

const plant = (id: string, stage = PlantStage.Vegetative) => ({
    ...plantSimulationService.createPlant(STRAIN, SETUP, 'Same Name'),
    id,
    stage,
})

const frames = new Map<number, FrameRequestCallback>()
let nextFrame = 1

/** Runs the frames that are waiting now; gives back how many there were. */
const runFrames = (): number => {
    const waiting = [...frames.values()]
    frames.clear()
    act(() => waiting.forEach((frame) => frame(0)))
    return waiting.length
}

const settle = (): number => {
    let rounds = 0
    while (runFrames() > 0 && rounds < 20) rounds += 1
    return rounds
}

const lastDrawing = () => {
    const drawing = gpu.drawings.at(-1)
    if (!drawing) throw new Error('nothing was drawn')
    return drawing
}

const roomWith = (slots: Record<number, ReturnType<typeof plant>>, still = false) => {
    const store = createTestStore()
    store.dispatch(setSetting({ path: 'general.reducedMotion', value: still }))
    for (const [slotIndex, entry] of Object.entries(slots))
        store.dispatch(addPlant({ plant: entry, slotIndex: Number(slotIndex) }))
    return renderWithProviders(<GrowRoom3D />, { store })
}

const canvas = () => screen.getByRole('img', { hidden: true })

// Select the WebGL2 overload because Vitest otherwise uses the last overload (WebGPU).
const webglCanvas: {
    getContext(type: 'webgl2', attributes?: WebGLContextAttributes): WebGL2RenderingContext | null
} = HTMLCanvasElement.prototype
class TestWebGL2Context {}
const webglContext = new TestWebGL2Context() as WebGL2RenderingContext

beforeEach(() => {
    Object.assign(gpu, { created: 0, disposed: 0, drawings: [] })
    vi.mocked(WebGLRenderer).mockClear()
    vi.stubGlobal('WebGL2RenderingContext', TestWebGL2Context)
    vi.spyOn(webglCanvas, 'getContext').mockReturnValue(webglContext)
    frames.clear()
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        frames.set(nextFrame, callback)
        return nextFrame++
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
    vi.stubGlobal(
        'ResizeObserver',
        vi.fn(function () {
            return { observe: vi.fn(), disconnect: vi.fn() }
        }),
    )
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

describe('GrowRoom3D', () => {
    it('leaves the middle empty when slot 2 is free, also for plants of the same name', () => {
        roomWith({ 0: plant('one'), 2: plant('three') })
        settle()
        expect(lastDrawing().plantsAt).toEqual([-0.8, 0.8])
    })

    it('does not show a plant that the slot cards hide', () => {
        const { store } = roomWith({
            0: plant('dried', PlantStage.Curing),
            2: plant('three'),
        })
        act(() => {
            store.dispatch(setSetting({ path: 'plantsView.showArchived', value: false }))
        })
        settle()
        expect(lastDrawing().plantsAt).toEqual([0.8])
        expect(canvas()).toHaveAccessibleName(/\b1\b/)
    })

    it('draws every camera step with reduced motion, and then rests', () => {
        roomWith({ 0: plant('one') }, true)
        expect(settle()).toBeLessThan(5)
        for (const key of ['ArrowLeft', 'ArrowUp', '+', '-', 'Home']) {
            const before = gpu.drawings.length
            const { camera } = lastDrawing()
            fireEvent.keyDown(canvas(), { key })
            expect(settle(), `${key} never comes to rest`).toBeLessThan(5)
            expect(gpu.drawings.length, `${key} is not drawn`).toBeGreaterThan(before)
            expect(lastDrawing().camera, key).not.toEqual(camera)
        }
    })

    it('follows the reduced motion setting while the room is open', () => {
        const { store } = roomWith({ 0: plant('one') })
        expect(settle()).toBe(20)
        act(() => {
            store.dispatch(setSetting({ path: 'general.reducedMotion', value: true }))
        })
        expect(settle()).toBeLessThan(5)
    })

    it('keeps the camera and the renderer when only the plants or the air change', () => {
        const { store } = roomWith({ 0: plant('one') }, true)
        settle()
        fireEvent.keyDown(canvas(), { key: 'ArrowLeft' })
        settle()
        const { camera } = lastDrawing()
        act(() => {
            store.dispatch(setGlobalEnvironment({ temperature: 31, humidity: 30 }))
            store.dispatch(addPlant({ plant: plant('two'), slotIndex: 1 }))
            store.dispatch(updatePlant({ id: 'one', changes: { health: 40 } }))
        })
        settle()
        expect(gpu.created).toBe(1)
        expect(lastDrawing().camera).toEqual(camera)
        expect(lastDrawing().plantsAt.toSorted()).toEqual([-0.8, 0])
        act(() => {
            store.dispatch(removePlant('one'))
        })
        settle()
        expect(lastDrawing().plantsAt).toEqual([0])
    })

    it('comes back with a new picture and working keys after the context was lost', () => {
        roomWith({ 0: plant('one') }, true)
        settle()
        canvas().focus()
        fireEvent(canvas(), new Event('webglcontextlost', { cancelable: true }))
        expect(screen.getByRole('alert')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Try Again' })).toHaveFocus()
        expect(gpu.disposed).toBe(1)
        expect(settle()).toBe(0)

        const before = gpu.drawings.length
        fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
        settle()
        expect(screen.queryByRole('alert')).toBeNull()
        expect(canvas()).toHaveFocus()
        expect(gpu.drawings.length).toBeGreaterThan(before)
        const { camera } = lastDrawing()
        fireEvent.keyDown(canvas(), { key: 'ArrowRight' })
        settle()
        expect(lastDrawing().camera).not.toEqual(camera)
        expect(gpu.created - gpu.disposed).toBe(1)
    })

    it('shows the fallback without a renderer error when the browser refuses WebGL2', () => {
        const getContext = vi.mocked(webglCanvas.getContext).mockReturnValue(null)
        const consoleError = vi.spyOn(console, 'error')
        roomWith({ 0: plant('one') })
        expect(screen.getByRole('alert')).toBeInTheDocument()
        // Nobody was working in the room yet, so the focus stays where it is.
        expect(document.body).toHaveFocus()
        fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
        expect(screen.getByRole('button', { name: 'Try Again' })).toHaveFocus()
        expect(WebGLRenderer).not.toHaveBeenCalled()
        expect(consoleError).not.toHaveBeenCalled()

        getContext.mockReturnValue(webglContext)
        fireEvent.click(screen.getByRole('button', { name: 'Try Again' }))
        settle()
        expect(getContext).toHaveBeenLastCalledWith('webgl2', {
            alpha: true,
            antialias: true,
            failIfMajorPerformanceCaveat: true,
        })
        expect(WebGLRenderer).toHaveBeenCalledExactlyOnceWith({
            canvas: canvas(),
            context: webglContext,
        })
        expect(lastDrawing().plantsAt).toEqual([-0.8])
    })

    it('gives the graphics context back when the rest of the room cannot be built', () => {
        vi.stubGlobal(
            'ResizeObserver',
            vi.fn(function () {
                throw new Error('not here')
            }),
        )
        roomWith({ 0: plant('one') })
        expect(screen.getByRole('alert')).toBeInTheDocument()
        expect([gpu.created, gpu.disposed]).toEqual([1, 1])
        // Coming back to the tab must not wake the half-built room.
        document.dispatchEvent(new Event('visibilitychange'))
        expect(settle()).toBe(0)
    })

    it('keeps still when only the device asks for less motion, and follows a change', () => {
        const media = Object.assign(new EventTarget(), { matches: true })
        vi.stubGlobal('matchMedia', () => media)
        roomWith({ 0: plant('one') })
        settle()
        expect(settle()).toBe(0)
        media.matches = false
        act(() => {
            media.dispatchEvent(new Event('change'))
        })
        expect(settle()).toBeGreaterThan(0)
    })

    it('builds a plant or the air again only when it looks different', () => {
        const { store } = roomWith({ 0: plant('seed', PlantStage.Seed), 1: plant('leaves') }, true)
        const partsAfter = (change: () => void) => {
            act(change)
            settle()
            return lastDrawing().parts
        }
        const climate = (humidity: number) => () => {
            store.dispatch(setGlobalEnvironment({ temperature: 25, humidity }))
        }
        const health = (id: string) => () => {
            store.dispatch(updatePlant({ id, changes: { health: 35 } }))
        }
        const first = partsAfter(climate(60))
        const drawings = gpu.drawings.length
        expect(partsAfter(climate(60.1))).toEqual(first)
        expect(partsAfter(health('seed'))).toEqual(first)
        // The changes did arrive, there was only nothing new to build.
        expect(gpu.drawings.length).toBeGreaterThan(drawings)

        const dry = partsAfter(climate(20))
        expect(dry).not.toEqual(first)
        expect(partsAfter(health('leaves'))).not.toEqual(dry)
    })

    it('leaves nothing running after it is closed twenty times', () => {
        for (let round = 0; round < 20; round += 1) roomWith({ 0: plant('one') }).unmount()
        expect(gpu.created).toBe(20)
        expect(gpu.disposed).toBe(20)
        expect(frames.size).toBe(0)
    })
})
