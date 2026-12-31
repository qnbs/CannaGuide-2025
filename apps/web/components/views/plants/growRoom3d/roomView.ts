import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Plant } from '@/types'
import type { RoomSlot } from '@/utils/roomSlots'
import { ASPECT_RATIO, MAX_PIXEL_RATIO, ROOM_HEIGHT } from './constants'
import {
    type Atmosphere,
    atmosphereOf,
    createAtmosphereParticles,
    createGrowRoom,
    createPlant3D,
    disposeObject,
    lookOf,
} from './sceneBuilders'

/** Keyboard camera steps -- one keypress should be noticeable but not jarring. */
const ORBIT_STEP = 0.12
const DOLLY_STEP = 0.5
const MIN_POLAR_ANGLE = 0.1
const CAMERA_START = new THREE.Vector3(3.5, 2.8, 4)
const CAMERA_TARGET = new THREE.Vector3(0, 0.5, 0)
/** Where the pots of slot 1, 2 and 3 stand. */
const SLOT_X = [-0.8, 0, 0.8]

/** The room in one canvas. React hands in what changed; the camera and the scene stay. */
export interface RoomView {
    showSlots: (slots: readonly RoomSlot[]) => void
    showVpd: (vpd: number) => void
    setStill: (still: boolean) => void
    /** One camera step; false when the key has no meaning here. */
    press: (key: string) => boolean
    dispose: () => void
}

type CameraStep = (position: THREE.Spherical, controls: OrbitControls) => void

const nearer: CameraStep = (position, controls) => {
    position.radius = Math.max(controls.minDistance, position.radius - DOLLY_STEP)
}
const farther: CameraStep = (position, controls) => {
    position.radius = Math.min(controls.maxDistance, position.radius + DOLLY_STEP)
}

const CAMERA_STEPS = new Map<string, CameraStep>([
    ['ArrowLeft', (position) => (position.theta -= ORBIT_STEP)],
    ['ArrowRight', (position) => (position.theta += ORBIT_STEP)],
    [
        'ArrowUp',
        (position) => (position.phi = Math.max(MIN_POLAR_ANGLE, position.phi - ORBIT_STEP)),
    ],
    [
        'ArrowDown',
        (position, controls) =>
            (position.phi = Math.min(controls.maxPolarAngle, position.phi + ORBIT_STEP)),
    ],
    ['+', nearer],
    ['=', nearer],
    ['-', farther],
    ['_', farther],
    ['Home', (position) => position.setFromVector3(CAMERA_START.clone().sub(CAMERA_TARGET))],
])

const createScene = (): THREE.Scene => {
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a1a)
    scene.fog = new THREE.FogExp2(0x0a0a1a, 0.15)

    const growLight = new THREE.PointLight(0xffe4b5, 1.5, 6)
    growLight.position.set(0, ROOM_HEIGHT - 0.2, 0)
    const rimLight = new THREE.DirectionalLight(0x4466aa, 0.4)
    rimLight.position.set(-3, 2, 3)
    scene.add(new THREE.AmbientLight(0x404060, 0.5), growLight, rimLight, createGrowRoom())
    return scene
}

const createControls = (camera: THREE.Camera, canvas: HTMLCanvasElement): OrbitControls => {
    const controls = new OrbitControls(camera, canvas)
    controls.dampingFactor = 0.08
    controls.target.copy(CAMERA_TARGET)
    controls.minDistance = 2
    controls.maxDistance = 10
    controls.maxPolarAngle = Math.PI * 0.85
    controls.enablePan = false
    return controls
}

const removeFrom = (scene: THREE.Scene, object: THREE.Object3D): void => {
    scene.remove(object)
    disposeObject(object)
}

const modelOf = (plant: Plant | null, x: number): THREE.Group => {
    const model = plant ? createPlant3D(plant) : new THREE.Group()
    model.position.x = x
    return model
}

/** Puts plants at the places of their slots; a model is built again only when its look changes. */
const createPlaces = (scene: THREE.Scene) => {
    const places = SLOT_X.map((x) => ({ x, look: '', model: new THREE.Group() }))
    return (slots: readonly RoomSlot[]): void => {
        for (const [index, place] of places.entries()) {
            const plant = slots[index]?.plant ?? null
            const look = lookOf(plant)
            if (place.look === look) continue
            removeFrom(scene, place.model)
            place.look = look
            place.model = modelOf(plant, place.x)
            scene.add(place.model)
        }
    }
}

const moveParticles = (particles: THREE.Points, time: number): void => {
    const positions = particles.geometry.attributes.position
    if (!positions) return
    for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i)
        positions.setY(i, y > ROOM_HEIGHT * 0.9 ? 0.3 : y + Math.sin(time * 3 + i) * 0.001)
    }
    positions.needsUpdate = true
}

const buildView = (
    renderer: THREE.WebGLRenderer,
    canvas: HTMLCanvasElement,
    container: HTMLElement,
    onDispose: (cleanup: () => void) => void,
): Omit<RoomView, 'dispose'> => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1

    const scene = createScene()
    onDispose(() => disposeObject(scene))
    const camera = new THREE.PerspectiveCamera(45, ASPECT_RATIO, 0.1, 50)
    camera.position.copy(CAMERA_START)
    const controls = createControls(camera, canvas)
    onDispose(() => controls.dispose())

    const placePlants = createPlaces(scene)
    let particles: THREE.Points | null = null
    let air: Atmosphere | null = null
    let still = false
    let touched = false
    let closed = false
    let frame = 0

    /** The slow movement of an untouched room: the camera goes round, the air shimmers. */
    const move = (): void => {
        const time = performance.now() * 0.0003
        if (!touched) {
            camera.position.set(
                Math.cos(time) * 4.5,
                2.4 + Math.sin(time * 0.5) * 0.3,
                Math.sin(time) * 4,
            )
        }
        if (particles) moveParticles(particles, time)
    }

    const draw = (): void => {
        frame = 0
        if (closed || document.hidden) return
        if (!still) move()
        controls.update()
        renderer.render(scene, camera)
        if (!still) requestDraw()
    }

    /** Any number of changes until the next frame give one picture. */
    const requestDraw = (): void => {
        if (frame === 0 && !closed) frame = requestAnimationFrame(draw)
    }

    const resize = (width: number): void => {
        if (width < 1) return
        renderer.setSize(width, Math.round(width / ASPECT_RATIO), false)
        requestDraw()
    }

    const handleStart = (): void => {
        touched = true
    }
    onDispose(() => {
        closed = true
        cancelAnimationFrame(frame)
        document.removeEventListener('visibilitychange', requestDraw)
        controls.removeEventListener('start', handleStart)
        controls.removeEventListener('change', requestDraw)
    })
    controls.addEventListener('start', handleStart)
    controls.addEventListener('change', requestDraw)
    document.addEventListener('visibilitychange', requestDraw)
    const observer = new ResizeObserver(([entry]) => {
        if (entry) resize(Math.round(entry.contentRect.width))
    })
    onDispose(() => observer.disconnect())
    observer.observe(container)
    resize(container.clientWidth || 640)

    return {
        showSlots: (slots) => {
            placePlants(slots)
            requestDraw()
        },
        showVpd: (vpd) => {
            const next = atmosphereOf(vpd)
            if (next.count === air?.count && next.color === air.color) return
            air = next
            if (particles) removeFrom(scene, particles)
            particles = createAtmosphereParticles(next)
            scene.add(particles)
            requestDraw()
        },
        setStill: (value) => {
            still = value
            controls.enableDamping = !value
            requestDraw()
        },
        press: (key) => {
            const step = CAMERA_STEPS.get(key)
            if (!step) return false
            const offset = camera.position.clone().sub(controls.target)
            const position = new THREE.Spherical().setFromVector3(offset)
            step(position, controls)
            // Like the pointer: whoever moves the camera wants it to stay there.
            touched = true
            camera.position.copy(controls.target).add(offset.setFromSpherical(position))
            requestDraw()
            return true
        },
    }
}

/** Throws when the browser gives no graphics context, and then leaves nothing behind. */
export const createRoomView = (canvas: HTMLCanvasElement, container: HTMLElement): RoomView => {
    // Request the context on the room's canvas before Three.js attaches its error logger.
    // Three.js requests an alpha channel even for this room's opaque scene.
    const attributes = {
        alpha: true,
        antialias: true,
        failIfMajorPerformanceCaveat: true,
    }
    const context = canvas.getContext('webgl2', attributes)
    if (!context || !(context instanceof WebGL2RenderingContext)) {
        throw new Error('The WebGL2 context is unavailable.')
    }

    const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: attributes.antialias })
    const cleanups = [() => renderer.dispose()]
    // The last thing that was set up goes first, also when only a part of the room exists.
    const dispose = (): void => {
        for (const cleanup of cleanups.splice(0).toReversed()) cleanup()
    }
    try {
        const view = buildView(renderer, canvas, container, (cleanup) => cleanups.push(cleanup))
        return { ...view, dispose }
    } catch (error) {
        dispose()
        throw error
    }
}
