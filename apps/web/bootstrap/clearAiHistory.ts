import type { AppStore } from '@/stores/store'
import { clearArchives } from '@/stores/slices/archivesSlice'

/** The local AI keeps its answers for up to 30 days in a database of its own (#678). */
const clearLocalAiAnswers = async (): Promise<void> => {
    try {
        const { clearPersistentCache } = await import('@/services/local-ai/cache/cacheService')
        await clearPersistentCache()
    } catch (error) {
        console.debug('[ClearAiHistory] The local AI answers could not be cleared:', error)
    }
}

/**
 * "Clear AI History on Exit" (#678): every start follows an exit, and only the loaded
 * store holds the saved answers, so the setting is honoured here.
 */
export const clearAiHistoryIfAsked = async (hydratedStore: AppStore): Promise<void> => {
    const { privacy } = hydratedStore.getState().settings.settings
    if (!privacy?.clearAiHistoryOnExit) return
    hydratedStore.dispatch(clearArchives())
    await clearLocalAiAnswers()
}
