import { platform } from '@/services/platformService'
import { createAppStore, createAppStoreSync, type AppStore } from '@/stores/store'
import { renderAppWithStore } from './render'

export type HydratedStores = {
    shellStore: AppStore
    hydratedStore: AppStore
}

/** Paint shell immediately, then swap in IndexedDB-hydrated Redux state. */
export const hydrateApplicationStores = async (): Promise<HydratedStores> => {
    const shellStore = createAppStoreSync()
    renderAppWithStore(shellStore)

    // The desktop shell reports and shows the stop (GH #987); the web build keeps its
    // existing handling of a store it cannot read.
    const hydratedStore = await createAppStore({ stopWhenStorageUnreadable: platform.isTauri })
    renderAppWithStore(hydratedStore)

    return { shellStore, hydratedStore }
}
