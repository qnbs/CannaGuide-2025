import { describe, expect, it } from 'vitest'
import { APP_VERSION, SLICE_SCHEMA_VERSIONS } from '@/constants'
import { buildPreUpgradeCopy } from './preUpgradeCopy'

const current = { version: APP_VERSION, _sliceVersions: SLICE_SCHEMA_VERSIONS }
const older = { ...current, version: APP_VERSION - 1 }

describe('buildPreUpgradeCopy (#1073)', () => {
    it('copies nothing on the current schema, a newer one or unreadable text', () => {
        expect(buildPreUpgradeCopy(JSON.stringify(current))).toBeNull()
        expect(
            buildPreUpgradeCopy(JSON.stringify({ ...current, version: APP_VERSION + 1 })),
        ).toBeNull()
        expect(buildPreUpgradeCopy('{corrupt')).toBeNull()
        expect(buildPreUpgradeCopy('[]')).toBeNull()
    })

    it('copies a snapshot with an older, missing or unknown version', () => {
        const { simulation: _simulation, ...withoutSimulation } = SLICE_SCHEMA_VERSIONS
        for (const snapshot of [
            older,
            { ...current, version: undefined },
            { ...current, _sliceVersions: undefined },
            { ...current, _sliceVersions: withoutSimulation },
            {
                ...current,
                _sliceVersions: {
                    ...SLICE_SCHEMA_VERSIONS,
                    simulation: SLICE_SCHEMA_VERSIONS.simulation - 1,
                },
            },
        ]) {
            const text = JSON.stringify(snapshot)
            expect(buildPreUpgradeCopy(text)).toBe(text)
        }
    })

    it('holds no credential', () => {
        const copy = buildPreUpgradeCopy(
            JSON.stringify({
                ...older,
                settings: {
                    settings: {
                        tts: { cloudTtsApiKey: 'canary-tts' },
                        voiceControl: { porcupineAccessKey: 'canary-wake' },
                    },
                },
            }),
        )
        expect(copy).not.toBeNull()
        expect(copy).not.toContain('canary-')
    })

    it('leaves the AI history out when it is to be cleared on exit', () => {
        const snapshot = (clearAiHistoryOnExit: boolean) =>
            JSON.stringify({
                ...older,
                settings: { settings: { privacy: { clearAiHistoryOnExit } } },
                archives: { archivedMentorResponses: [{ content: 'saved answer' }] },
                notes: { strainNotes: { a: 'my note' } },
            })
        expect(buildPreUpgradeCopy(snapshot(true))).not.toContain('saved answer')
        expect(buildPreUpgradeCopy(snapshot(true))).toContain('my note')
        expect(buildPreUpgradeCopy(snapshot(false))).toContain('saved answer')
    })
})
