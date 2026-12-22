/**
 * Rule-based answers for a failed local model (GH #694).
 *
 * A heuristic answer must never pass as a model answer: it gets a label on its
 * title, and the user is told where to look.
 */
import { captureLocalAiError } from '@/services/errorReporting'

/** A cancelled request stays cancelled; it is not a model failure. */
const isAbort = (error: unknown): boolean =>
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'

export const announceHeuristic = async <T>(answer: T): Promise<T> => {
    try {
        const { useUIStore } = await import('@/stores/useUIStore')
        const { getT } = await import('@/i18n')
        const t = getT()
        useUIStore
            .getState()
            .addNotification({ message: t('ai.localFallback.notice'), type: 'info' })

        if (
            typeof answer === 'object' &&
            answer !== null &&
            'title' in answer &&
            typeof answer.title === 'string'
        ) {
            return { ...answer, title: `${answer.title} (${t('ai.localFallback.label')})` }
        }
    } catch (error) {
        // The answer matters more than its announcement.
        console.debug('[AI] Could not announce the rule-based answer', error)
    }
    return answer
}

/** One attempt with the local model, then one rule-based answer. No cloud path. */
export const withHeuristicOnError = async <T>(
    localCall: () => Promise<T>,
    heuristicCall: () => Promise<T> | T,
): Promise<T> => {
    try {
        return await localCall()
    } catch (error) {
        if (isAbort(error)) throw error
        captureLocalAiError(error, { stage: 'inference' })
        return announceHeuristic(await heuristicCall())
    }
}
