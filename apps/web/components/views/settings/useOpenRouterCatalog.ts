import { useCallback, useEffect, useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import type {
    OpenRouterCatalogModel,
    OpenRouterTaskSlot,
} from '@/services/ai/openRouterModelParser'
import {
    fetchOpenRouterModels,
    getAllOpenRouterTaskModels,
    getCachedOpenRouterModels,
    getOpenRouterFavorites,
    getSelectedOpenRouterModel,
    isOpenRouterCatalogCacheFresh,
    loadOpenRouterCatalog,
    onOpenRouterPreferencesChange,
    setSelectedOpenRouterModel,
    toggleOpenRouterFavorite,
} from '@/services/ai/openRouterModelsService'
import { isLocalOnlyMode } from '@/services/localOnlyModeService'
import { EgressBlockedError } from '@/services/net/egress'
import { formatSecurityError } from './securityKeyHelpers'

interface FetchCatalogParams {
    forceRefresh: boolean
    controller: AbortController
    t: TFunction
    onLoaded: (models: OpenRouterCatalogModel[]) => void
    onError: (message: string) => void
    onDone: (controller: AbortController) => void
}

/** The shared helper words a blocked request as a key test; here it was the catalog. */
const catalogErrorText = (error: unknown, t: TFunction): string =>
    error instanceof EgressBlockedError
        ? t('settingsView.openRouter.catalogBlockedLocalOnly')
        : formatSecurityError(error, 'settingsView.openRouter.catalogError', t)

const executeCatalogFetch = async ({
    forceRefresh,
    controller,
    t,
    onLoaded,
    onError,
    onDone,
}: FetchCatalogParams): Promise<void> => {
    try {
        const loaded = await fetchOpenRouterModels({ forceRefresh, signal: controller.signal })
        if (!controller.signal.aborted) onLoaded(loaded)
    } catch (error) {
        if (!controller.signal.aborted) {
            onError(catalogErrorText(error, t))
        }
    } finally {
        onDone(controller)
    }
}

const useCatalogFetcher = (
    localOnly: boolean,
    t: TFunction,
    setModels: (models: OpenRouterCatalogModel[]) => void,
    setErrorMessage: (message: string | null) => void,
) => {
    // True from the start: the stored catalog is read first.
    const [isLoading, setIsLoading] = useState(true)
    const abortRef = useRef<AbortController | null>(null)

    const cancelPendingFetch = useCallback(() => {
        abortRef.current?.abort()
        abortRef.current = null
    }, [])

    const finishFetch = useCallback((controller: AbortController) => {
        if (abortRef.current === controller) {
            abortRef.current = null
            setIsLoading(false)
        }
    }, [])

    const startCatalogFetch = useCallback(
        async (forceRefresh: boolean) => {
            if (isLocalOnlyMode()) {
                setErrorMessage(t('settingsView.openRouter.catalogBlockedLocalOnly'))
                return
            }
            cancelPendingFetch()
            const controller = new AbortController()
            abortRef.current = controller
            setIsLoading(true)
            setErrorMessage(null)
            await executeCatalogFetch({
                forceRefresh,
                controller,
                t,
                onLoaded: setModels,
                onError: setErrorMessage,
                onDone: finishFetch,
            })
        },
        [cancelPendingFetch, finishFetch, setErrorMessage, setModels, t],
    )

    useEffect(() => {
        let active = true
        const showStoredThenRefresh = async (): Promise<void> => {
            await loadOpenRouterCatalog()
            if (!active) return
            setModels(getCachedOpenRouterModels())
            setIsLoading(false)
            if (!localOnly && !isOpenRouterCatalogCacheFresh()) await startCatalogFetch(false)
        }
        void showStoredThenRefresh()
        return () => {
            active = false
            cancelPendingFetch()
            setIsLoading(false)
        }
    }, [localOnly, setModels, startCatalogFetch, cancelPendingFetch])

    return { isLoading, refreshCatalog: () => void startCatalogFetch(true) }
}

/** The catalog, the saved choices, and what the settings page can do with them. */
export interface OpenRouterCatalogState {
    localOnly: boolean
    models: OpenRouterCatalogModel[]
    selectedModelId: string
    taskModels: Partial<Record<OpenRouterTaskSlot, string>>
    favorites: string[]
    isLoading: boolean
    errorMessage: string | null
    refreshCatalog: () => void
    selectDefault: (modelId: string) => void
    changeTaskModel: (slot: OpenRouterTaskSlot, modelId: string) => void
    toggleFavorite: (modelId: string) => void
}

export const useOpenRouterCatalog = (t: TFunction): OpenRouterCatalogState => {
    const localOnly = isLocalOnlyMode()
    const [models, setModels] = useState<OpenRouterCatalogModel[]>(() =>
        getCachedOpenRouterModels(),
    )
    const [selectedModelId, setSelectedModelId] = useState<string>(() =>
        getSelectedOpenRouterModel('default'),
    )
    const [taskModels, setTaskModels] = useState<Partial<Record<OpenRouterTaskSlot, string>>>(() =>
        getAllOpenRouterTaskModels(),
    )
    const [favorites, setFavorites] = useState<string[]>(() => getOpenRouterFavorites())
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const { isLoading, refreshCatalog } = useCatalogFetcher(
        localOnly,
        t,
        setModels,
        setErrorMessage,
    )

    useEffect(
        () =>
            onOpenRouterPreferencesChange(() => {
                setSelectedModelId(getSelectedOpenRouterModel('default'))
                setTaskModels(getAllOpenRouterTaskModels())
                setFavorites(getOpenRouterFavorites())
            }),
        [],
    )

    const persistSelection = useCallback(
        (modelId: string, slot: OpenRouterTaskSlot) => {
            if (!setSelectedOpenRouterModel(modelId, slot)) {
                setErrorMessage(t('settingsView.openRouter.saveSelectionError'))
                return
            }
            setErrorMessage(null)
            if (slot === 'default') setSelectedModelId(getSelectedOpenRouterModel('default'))
            setTaskModels(getAllOpenRouterTaskModels())
        },
        [t],
    )

    const selectDefault = useCallback(
        (modelId: string) => persistSelection(modelId, 'default'),
        [persistSelection],
    )
    const changeTaskModel = useCallback(
        (slot: OpenRouterTaskSlot, modelId: string) => persistSelection(modelId, slot),
        [persistSelection],
    )
    const toggleFavorite = useCallback((modelId: string) => {
        setFavorites(toggleOpenRouterFavorite(modelId))
    }, [])

    return {
        localOnly,
        models,
        selectedModelId,
        taskModels,
        favorites,
        isLoading,
        errorMessage,
        refreshCatalog,
        selectDefault,
        changeTaskModel,
        toggleFavorite,
    }
}
