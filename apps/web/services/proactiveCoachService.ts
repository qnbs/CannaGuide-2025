// ---------------------------------------------------------------------------
// Proactive Smart Coach Service
//
// Subscribes to the Redux store and monitors plant environment values after
// each simulation tick (plantStateUpdated).  When a metric exceeds safe
// thresholds and the per-metric cooldown has elapsed, the service requests
// plant-specific advice from the AI facade and pushes a SmartAlert into the
// transient Zustand alerts store.
//
// Initialised once from the app bootstrap (index.tsx) after store hydration.
// ---------------------------------------------------------------------------

import type { AppStore, RootState } from '@/stores/store'
import { useAlertsStore, type AlertBreach, type AlertMetric } from '@/stores/useAlertsStore'
import { getT } from '@/i18n'
import { secureRandom } from '@/utils/random'
import { PlantStage, type Plant } from '@/types'
import { DEFAULT_GROW_ID, DEFAULT_GROW_NAME } from '@/constants'
import {
    getStageVpdTarget,
    isPostHarvestStage,
    STAGE_HUMIDITY_THRESHOLDS,
    type StageThresholdRange,
} from '@/services/simulation/plantStageDetails'

// ---------------------------------------------------------------------------
// Threshold configuration
// ---------------------------------------------------------------------------

/** Global fallback thresholds (all stages). */
const THRESHOLDS: Record<AlertMetric, StageThresholdRange> = {
    temperature: { min: 16, max: 30 },
    humidity: { min: 30, max: 75 },
    vpd: { min: 0.4, max: 1.6 },
    ph: { min: 5.5, max: 7.0 },
    ec: { min: 0.5, max: 3.0 },
    co2: { min: 300, max: 1500 },
    moisture: { min: 20, max: 100 },
}

const STAGE_TEMPERATURE_THRESHOLDS: Partial<Record<PlantStage, StageThresholdRange>> = {
    [PlantStage.Seed]: { min: 20, max: 28 },
    [PlantStage.Germination]: { min: 20, max: 28 },
    [PlantStage.Seedling]: { min: 20, max: 28 },
    [PlantStage.Vegetative]: { min: 18, max: 28 },
    [PlantStage.Flowering]: { min: 17, max: 27 },
}

/** Cooldown per metric per plant in milliseconds (2 hours). */
const COOLDOWN_MS = 2 * 60 * 60 * 1000

/** sessionStorage key prefix for persistent cooldown entries. */
const COOLDOWN_SESSION_KEY = 'cannaguide_coach_cooldown'

// ---------------------------------------------------------------------------
// Internal state
// ---------------------------------------------------------------------------

/** In-memory mirror of sessionStorage cooldown (faster lookup). */
const cooldownMap = new Map<string, number>()

/** Tracks plant:metric keys with an in-flight AI request to prevent duplicates without locking out failures. */
const inFlightBreaches = new Set<string>()

/** Prevents concurrent AI calls from stacking up. */
let pendingCalls = 0
const MAX_CONCURRENT_CALLS = 2

let unsubscribe: (() => void) | null = null
let debounceTimer: number | undefined
let serviceGeneration = 0

// ---------------------------------------------------------------------------
// Stage-aware threshold resolution
// ---------------------------------------------------------------------------

const STAGE_THRESHOLD_RESOLVERS: Partial<
    Record<AlertMetric, (stage: PlantStage) => StageThresholdRange | null | undefined>
> = {
    vpd: getStageVpdTarget,
    humidity: (stage) => STAGE_HUMIDITY_THRESHOLDS[stage],
    temperature: (stage) => STAGE_TEMPERATURE_THRESHOLDS[stage],
}

function resolveThreshold(stage: PlantStage, metric: AlertMetric): StageThresholdRange {
    return STAGE_THRESHOLD_RESOLVERS[metric]?.(stage) ?? THRESHOLDS[metric]
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateAlertId(): string {
    return `coach_${Date.now()}_${Math.floor(secureRandom() * 1e9)}`
}

function loadCooldownFromSession(): void {
    try {
        const raw = sessionStorage.getItem(COOLDOWN_SESSION_KEY)
        if (!raw) return
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
        const map = JSON.parse(raw) as Record<string, number>
        for (const [k, v] of Object.entries(map)) {
            cooldownMap.set(k, v)
        }
    } catch {
        // sessionStorage unavailable or corrupted -- proceed without persistence
    }
}

function saveCooldownToSession(): void {
    try {
        const obj: Record<string, number> = {}
        cooldownMap.forEach((v, k) => {
            obj[k] = v
        })
        sessionStorage.setItem(COOLDOWN_SESSION_KEY, JSON.stringify(obj))
    } catch {
        // sessionStorage write failure is non-critical
    }
}

const breachKey = (plantId: string, metric: AlertMetric): string => `${plantId}:${metric}`

function isCooldownActive(plantId: string, metric: AlertMetric): boolean {
    const lastAlert = cooldownMap.get(breachKey(plantId, metric))
    if (lastAlert === undefined) return false
    return Date.now() - lastAlert < COOLDOWN_MS
}

function isBreachSuppressed(plantId: string, metric: AlertMetric): boolean {
    return inFlightBreaches.has(breachKey(plantId, metric)) || isCooldownActive(plantId, metric)
}

function setCooldown(plantId: string, metric: AlertMetric): void {
    cooldownMap.set(breachKey(plantId, metric), Date.now())
    saveCooldownToSession()
}

function markBreachesInFlight(plantId: string, breaches: readonly AlertBreach[]): void {
    for (const breach of breaches) {
        inFlightBreaches.add(breachKey(plantId, breach.metric))
    }
}

function clearBreachesInFlight(plantId: string, breaches: readonly AlertBreach[]): void {
    for (const breach of breaches) {
        inFlightBreaches.delete(breachKey(plantId, breach.metric))
    }
}

interface DetectedBreach extends AlertBreach {
    direction: 'low' | 'high'
}

function detectBreaches(plant: Plant): DetectedBreach[] {
    const stage: PlantStage = (plant.stage as PlantStage) ?? PlantStage.Vegetative
    if (isPostHarvestStage(stage)) {
        return []
    }

    const breaches: DetectedBreach[] = []
    const env = plant.environment
    const med = plant.medium

    const check = (metric: AlertMetric, value: number): void => {
        const range = resolveThreshold(stage, metric)
        if (value < range.min) {
            breaches.push({ metric, value, direction: 'low' })
        } else if (value > range.max) {
            breaches.push({ metric, value, direction: 'high' })
        }
    }

    check('temperature', env.internalTemperature)
    check('humidity', env.internalHumidity)
    check('vpd', env.vpd)
    check('ph', med.ph)
    check('ec', med.ec)

    if (env.co2Level !== undefined) {
        check('co2', env.co2Level)
    }

    if (med.moisture !== undefined) {
        check('moisture', med.moisture)
    }

    return breaches
}

// ---------------------------------------------------------------------------
// AI call (fire-and-forget, non-blocking)
// ---------------------------------------------------------------------------

interface AdviceRequestContext {
    growId: string
    growName: string
    mayNotify: () => boolean
    getLivePlant: (plantId: string) => Plant | undefined
}

/** One getT() call per metric with a fixed key string so the i18n usage check sees every key. */
const METRIC_NOTIFICATION_LABELS: Record<AlertMetric, () => string> = {
    temperature: () => String(getT()('common.metrics.temperature')),
    humidity: () => String(getT()('common.metrics.humidity')),
    vpd: () => String(getT()('common.metrics.vpd')),
    ph: () => String(getT()('common.metrics.ph')),
    ec: () => String(getT()('common.metrics.ec')),
    co2: () => String(getT()('common.metrics.co2')),
    moisture: () => String(getT()('common.metrics.moisture')),
}

function formatNotificationMetrics(breaches: readonly AlertBreach[]): string {
    return breaches.map((breach) => METRIC_NOTIFICATION_LABELS[breach.metric]()).join(', ')
}

async function dispatchProactiveNotification(
    plant: Plant,
    breaches: readonly AlertBreach[],
    advice: string,
    mayNotify: () => boolean,
): Promise<void> {
    try {
        if (!mayNotify() || breaches.length === 0) return
        const { sendNotification } = await import('@/services/nativeBridgeService')
        const metricTag = breaches.map((breach) => breach.metric).join('_')
        const criticalLabel = String(getT()('common.critical'))
        void sendNotification(
            {
                title: `${plant.name}: ${formatNotificationMetrics(breaches)} ${criticalLabel}`,
                body: advice.slice(0, 200),
                tag: `coach_${plant.id}_${metricTag}`,
            },
            mayNotify,
        )
    } catch {
        // Native notification is best-effort -- never block the alert flow
    }
}

interface RecordCoachAlertInput {
    plant: Plant
    primary: AlertBreach
    breaches: readonly AlertBreach[]
    advice: string
    context: AdviceRequestContext
}

function recordCoachAlert({
    plant,
    primary,
    breaches,
    advice,
    context,
}: RecordCoachAlertInput): void {
    useAlertsStore.getState().addAlert({
        id: generateAlertId(),
        timestamp: Date.now(),
        triggerValue: primary.value,
        metric: primary.metric,
        breaches: breaches.map((breach) => ({ metric: breach.metric, value: breach.value })),
        aiAdvice: advice,
        isDismissed: false,
        plantId: plant.id,
        plantName: plant.name,
        growId: context.growId,
        growName: context.growName,
    })
}

function markBreachCooldowns(plantId: string, breaches: readonly AlertBreach[]): void {
    for (const breach of breaches) {
        setCooldown(plantId, breach.metric)
    }
}

const getCoachLanguage = (): 'de' | 'en' => (document.documentElement.lang === 'de' ? 'de' : 'en')

interface InFlightRequestToken {
    generation: number
    plantId: string
    breaches: readonly AlertBreach[]
}

const isSameLiveBreach = (
    breach: DetectedBreach,
    liveBreachesByMetric: ReadonlyMap<AlertMetric, DetectedBreach>,
): DetectedBreach | undefined => {
    const live = liveBreachesByMetric.get(breach.metric)
    return live?.direction === breach.direction ? live : undefined
}

const filterStillActiveBreaches = (
    plant: Plant,
    breaches: readonly DetectedBreach[],
    context: AdviceRequestContext,
): DetectedBreach[] => {
    const livePlant = context.getLivePlant(plant.id)
    if (!livePlant) return []
    if (livePlant.stage !== plant.stage || livePlant.growId !== plant.growId) return []
    const liveBreachesByMetric = new Map(
        detectBreaches(livePlant).map((breach) => [breach.metric, breach]),
    )
    return breaches
        .map((breach) => isSameLiveBreach(breach, liveBreachesByMetric))
        .filter((breach): breach is DetectedBreach => breach !== undefined)
}

interface ResolveActiveBreachesInput {
    token: InFlightRequestToken
    advice: string
    plant: Plant
    breaches: readonly DetectedBreach[]
    context: AdviceRequestContext
}

const resolveActiveAdviceBreaches = ({
    token,
    advice,
    plant,
    breaches,
    context,
}: ResolveActiveBreachesInput): DetectedBreach[] => {
    if (token.generation !== serviceGeneration || advice.length === 0) return []
    return filterStillActiveBreaches(plant, breaches, context)
}

function finishInFlightRequest(token: InFlightRequestToken): void {
    if (token.generation === serviceGeneration) {
        clearBreachesInFlight(token.plantId, token.breaches)
    }
    pendingCalls--
}

async function requestAiAdvice(
    plant: Plant,
    breaches: readonly DetectedBreach[],
    context: AdviceRequestContext,
): Promise<void> {
    const primary = breaches[0]
    if (!primary || pendingCalls >= MAX_CONCURRENT_CALLS) return

    pendingCalls++
    const token: InFlightRequestToken = {
        generation: serviceGeneration,
        plantId: plant.id,
        breaches,
    }
    markBreachesInFlight(plant.id, breaches)
    try {
        const { getUnaskedPlantAdvice } = await import('@/services/aiFacade')
        const response = await getUnaskedPlantAdvice(plant, getCoachLanguage())
        const advice = response.content.trim()
        const activeBreaches = resolveActiveAdviceBreaches({
            token,
            advice,
            plant,
            breaches,
            context,
        })
        const activePrimary = activeBreaches[0]
        if (!activePrimary) return

        recordCoachAlert({
            plant,
            primary: activePrimary,
            breaches: activeBreaches,
            advice,
            context,
        })
        markBreachCooldowns(plant.id, activeBreaches)
        await dispatchProactiveNotification(plant, activeBreaches, advice, context.mayNotify)
    } catch {
        // Silently swallow -- the coach is best-effort
        console.debug('[ProactiveCoach] AI advice request failed for', primary.metric)
    } finally {
        finishInFlightRequest(token)
    }
}

// ---------------------------------------------------------------------------
// Store subscriber
// ---------------------------------------------------------------------------

function handleStateChange(getState: () => RootState, mayNotify: () => boolean): void {
    const state = getState()
    const plants = Object.values(state.simulation.plants.entities)
    const growEntities = state.grows?.grows?.entities ?? {}
    const getLivePlant = (plantId: string): Plant | undefined =>
        getState().simulation.plants.entities[plantId]

    for (const plant of plants) {
        if (!plant) continue

        const growId = plant.growId ?? DEFAULT_GROW_ID
        const growEntity = growEntities[growId]
        const growName = growEntity?.name ?? DEFAULT_GROW_NAME

        const breaches = detectBreaches(plant).filter(
            (breach) => !isBreachSuppressed(plant.id, breach.metric),
        )
        if (breaches.length === 0) continue

        // Fire-and-forget -- non-blocking; requestAiAdvice marks breaches in-flight
        // synchronously and only records the 2h cooldown once an alert is created.
        void requestAiAdvice(plant, breaches, { growId, growName, mayNotify, getLivePlant })
    }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const proactiveCoachService = {
    /**
     * Subscribe to the Redux store and begin monitoring plant environments.
     * Call once after store hydration in the app bootstrap.
     */
    init(store: AppStore): void {
        if (unsubscribe) return // Already initialised

        loadCooldownFromSession()

        // Debounce: only evaluate after 2 seconds of no state changes to
        // avoid thrashing during rapid simulation ticks.
        unsubscribe = store.subscribe(() => {
            clearTimeout(debounceTimer)
            debounceTimer = window.setTimeout(() => {
                debounceTimer = undefined
                const mayNotify = () => {
                    const notifications = store.getState().settings?.settings?.notifications
                    return (
                        notifications?.enabled === true &&
                        notifications.userOptedIn === true &&
                        notifications.problemDetected === true
                    )
                }
                handleStateChange(() => store.getState() as RootState, mayNotify)
            }, 2000)
        })
    },

    /** Tear down the subscription (used in tests or cleanup). */
    dispose(): void {
        clearTimeout(debounceTimer)
        debounceTimer = undefined
        if (unsubscribe) {
            unsubscribe()
            unsubscribe = null
        }
        serviceGeneration++
        cooldownMap.clear()
        inFlightBreaches.clear()
    },
}
