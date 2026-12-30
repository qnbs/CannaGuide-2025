import { APP_VERSION, REDUX_STATE_PRE_UPGRADE_KEY, SLICE_SCHEMA_VERSIONS } from '@/constants'
import { indexedDBStorage } from '@/stores/indexedDBStorage'
import { editPendingCopy } from '@/stores/snapshotRevision'
import { redactSnapshotSecrets, scrubSecretsInText } from '@/utils/redactSecrets'
import { isNewerThanThisBuild } from './newerSnapshot'

/**
 * The copy of a snapshot from before this build upgraded its schema (#1073).
 *
 * The startup backup is refreshed at every start, so one start after an upgrade it holds
 * migrated data, and whatever a migration got wrong is in both copies. This copy is made
 * once per upgrade and stays until the next one, so there is never more than one.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

const parseRecord = (snapshot: string): Record<string, unknown> | null => {
    try {
        const parsed: unknown = JSON.parse(snapshot)
        return isRecord(parsed) ? parsed : null
    } catch {
        return null
    }
}

/** A version that is missing or not a number was written before versions were stored. */
const isOlder = (stored: unknown, current: number): boolean =>
    typeof stored !== 'number' || stored < current

const isOlderThanThisBuild = (state: Record<string, unknown>): boolean => {
    if (isOlder(state.version, APP_VERSION)) return true
    const stored = isRecord(state._sliceVersions) ? state._sliceVersions : {}
    return Object.entries(SLICE_SCHEMA_VERSIONS).some(([name, current]) =>
        isOlder(stored[name], current),
    )
}

const clearsAiHistory = (state: Record<string, unknown>): boolean => {
    const slice = state.settings
    const settings = isRecord(slice) ? slice.settings : undefined
    const privacy = isRecord(settings) ? settings.privacy : undefined
    return isRecord(privacy) && privacy.clearAiHistoryOnExit === true
}

const withoutAiHistory = (snapshot: string): string => {
    const state = parseRecord(snapshot)
    if (!state || !('archives' in state)) return snapshot
    const { archives: _archives, ...rest } = state
    return JSON.stringify(rest)
}

/**
 * What to keep of `snapshot` before its first save under this build, or null when its
 * schema is current (or not this build's to upgrade). It stays for a long time, so it
 * holds no credential, and no AI history when the user has that cleared on exit.
 */
export const buildPreUpgradeCopy = (snapshot: string): string | null => {
    const state = parseRecord(snapshot)
    if (!state || isNewerThanThisBuild(state) || !isOlderThanThisBuild(state)) return null
    const kept = clearsAiHistory(state) ? withoutAiHistory(snapshot) : snapshot
    return scrubSecretsInText(redactSnapshotSecrets(kept))
}

/**
 * Clearing the AI history covers this copy as well: the one still waiting for the first
 * save, and the stored one.
 */
export const removeAiHistoryFromPreUpgradeCopy = async (): Promise<void> => {
    editPendingCopy(withoutAiHistory)
    try {
        const copy = await indexedDBStorage.getItem(REDUX_STATE_PRE_UPGRADE_KEY)
        if (!copy) return
        const kept = withoutAiHistory(copy)
        if (kept !== copy) await indexedDBStorage.setItem(REDUX_STATE_PRE_UPGRADE_KEY, kept)
    } catch (error) {
        console.debug('[Migration] The pre-upgrade copy still holds AI history:', error)
    }
}
