import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import test from 'node:test'
import { MessageChannel } from 'node:worker_threads'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const serviceWorkerSource = readFileSync(join(repositoryRoot, 'apps/web/public/sw.js'), 'utf8')
const clientHelpersStart = serviceWorkerSource.indexOf('function isApplicationWindowClient(')
const clientHelpersEnd = serviceWorkerSource.indexOf(
    '// Note: This app is client-only',
    clientHelpersStart,
)
assert.ok(clientHelpersStart >= 0 && clientHelpersEnd > clientHelpersStart)
const clientHelpersSource = serviceWorkerSource.slice(clientHelpersStart, clientHelpersEnd)
const syncHelpersStart = serviceWorkerSource.indexOf('function openDB()')
const syncHelpersEnd = serviceWorkerSource.indexOf(
    '// Background Sync event listener',
    syncHelpersStart,
)
assert.ok(syncHelpersStart >= 0 && syncHelpersEnd > syncHelpersStart)
const syncHelpersSource = serviceWorkerSource.slice(syncHelpersStart, syncHelpersEnd)
const replayConstants = serviceWorkerSource.match(
    /const REPLAY_ACTION_PROBE_TYPE = .*\nconst REPLAY_ACTION_READY_ACK_TYPE = .*\nconst REPLAY_ACTION_ACK_TYPE = .*\nconst REPLAY_ACTION_ACK_TIMEOUT_MS = .*/u,
)
assert.ok(replayConstants, 'the service worker declares its replay acknowledgement contract')

function createSyncHarness({ records, clients }) {
    const remaining = records.map(({ key, value }) => ({ key, value: { ...value } }))
    const deleted = []
    const eventOrder = []

    const database = {
        transaction: (_storeName, mode) => {
            const transaction = {}
            let completedReads = 0
            let readCompletionScheduled = false
            const maybeCompleteReads = () => {
                if (mode !== 'readonly' || completedReads !== 2 || readCompletionScheduled) return
                readCompletionScheduled = true
                setImmediate(() => transaction.oncomplete?.())
            }
            const store = {
                getAll: () => {
                    const request = {}
                    setImmediate(() => {
                        request.result = remaining.map(({ value }) => ({ ...value }))
                        request.onsuccess?.()
                        completedReads += 1
                        maybeCompleteReads()
                    })
                    return request
                },
                getAllKeys: () => {
                    const request = {}
                    setImmediate(() => {
                        request.result = remaining.map(({ key }) => key)
                        request.onsuccess?.()
                        completedReads += 1
                        maybeCompleteReads()
                    })
                    return request
                },
                get: (key) => {
                    const request = {}
                    setImmediate(() => {
                        request.result = remaining.find((record) => record.key === key)?.value
                        request.onsuccess?.()
                    })
                    return request
                },
                put: (value, key) => {
                    eventOrder.push(`put:${key}`)
                    const record = remaining.find((item) => item.key === key)
                    if (record) record.value = { ...value }
                    setImmediate(() => transaction.oncomplete?.())
                },
                delete: (key) => {
                    eventOrder.push(`delete:${key}`)
                    deleted.push(key)
                    const index = remaining.findIndex((record) => record.key === key)
                    if (index >= 0) remaining.splice(index, 1)
                    setImmediate(() => transaction.oncomplete?.())
                },
            }
            transaction.objectStore = () => store
            return transaction
        },
    }

    const scope = 'https://example.test/CannaGuide-2025/'
    const windowClients = clients.map((client) => ({
        url: scope,
        visibilityState: 'visible',
        focused: false,
        ...client,
    }))
    const context = {
        indexedDB: {
            open: () => {
                const request = {}
                setImmediate(() => {
                    request.result = database
                    request.onsuccess?.()
                })
                return request
            },
        },
        self: {
            registration: { scope },
            clients: { matchAll: async () => windowClients },
        },
        MessageChannel,
        URL,
        setTimeout: (callback, delay, ...args) =>
            setTimeout(callback, Math.min(delay, 25), ...args),
        clearTimeout,
        console: { debug: () => undefined },
        eventOrder,
    }
    const executable = `
        const DB_NAME = 'CannaGuideDB'
        const DB_VERSION = 4
        const OFFLINE_ACTIONS_STORE = 'offline_actions'
        const REMINDER_DB_NAME = 'CannaGuideReminderDB'
        const REMINDER_DB_VERSION = 2
        const REMINDER_STORE = 'grow_reminders'
        const REMINDER_COOLDOWN_MS = 14400000
        ${replayConstants[0]}
        ${clientHelpersSource}
        ${syncHelpersSource}
        globalThis.syncData = syncData
    `
    runInNewContext(executable, context)
    return {
        deleted,
        eventOrder,
        remaining,
        syncData: context.syncData,
    }
}

const reminderHelpersStart = serviceWorkerSource.indexOf('function openReminderDB()')
const reminderHelpersEnd = serviceWorkerSource.indexOf(
    '/**\n * The core sync logic.',
    reminderHelpersStart,
)
assert.ok(reminderHelpersStart >= 0 && reminderHelpersEnd > reminderHelpersStart)
const reminderHelpersSource = serviceWorkerSource.slice(reminderHelpersStart, reminderHelpersEnd)

function createReminderHarness(initialReminders = []) {
    const reminders = new Map(initialReminders.map((reminder) => [reminder.id, { ...reminder }]))
    const consent = new Map()
    const notifications = []
    const syncEvents = []
    const stores = new Set(['grow_reminders', 'notification_consent'])
    const database = {
        objectStoreNames: { contains: (name) => stores.has(name) },
        transaction: (_storeNames, _mode) => {
            const transaction = {}
            let pendingReads = 0
            let hasWrite = false
            const finishReadOnlyTransaction = () => {
                if (!hasWrite && pendingReads === 0) {
                    setImmediate(() => transaction.oncomplete?.())
                }
            }
            transaction.objectStore = (name) => {
                const records = name === 'notification_consent' ? consent : reminders
                return {
                    clear: () => {
                        hasWrite = true
                        const request = {}
                        setImmediate(() => {
                            records.clear()
                            request.onsuccess?.()
                        })
                        return request
                    },
                    get: (id) => {
                        pendingReads += 1
                        const request = {}
                        setImmediate(() => {
                            request.result = records.get(id)
                            request.onsuccess?.()
                            pendingReads -= 1
                            finishReadOnlyTransaction()
                        })
                        return request
                    },
                    getAll: () => {
                        pendingReads += 1
                        const request = {}
                        setImmediate(() => {
                            request.result = [...records.values()].map((value) => ({ ...value }))
                            request.onsuccess?.()
                            pendingReads -= 1
                            finishReadOnlyTransaction()
                        })
                        return request
                    },
                    put: (value) => {
                        hasWrite = true
                        records.set(value.id, { ...value })
                        setImmediate(() => transaction.oncomplete?.())
                    },
                }
            }
            return transaction
        },
    }
    const fixedNow = Date.UTC(2026, 10, 29, 12, 0, 0)
    const FixedDate = class extends Date {
        constructor(...args) {
            super(...(args.length ? args : [fixedNow]))
        }

        static now() {
            return fixedNow
        }
    }
    const context = {
        indexedDB: {
            open: () => {
                const request = {}
                setImmediate(() => {
                    request.result = database
                    request.onupgradeneeded?.()
                    request.onsuccess?.()
                })
                return request
            },
        },
        self: {
            registration: {
                showNotification: async (...args) => notifications.push(args),
                periodicSync: {
                    register: async (tag, options) => syncEvents.push(['register', tag, options]),
                    unregister: async (tag) => syncEvents.push(['unregister', tag]),
                },
                sync: {
                    register: async (tag) => syncEvents.push(['register-background', tag]),
                    unregister: async (tag) => syncEvents.push(['unregister-background', tag]),
                },
            },
        },
        Notification: { permission: 'granted' },
        Date: FixedDate,
        Promise,
        console: { debug: () => undefined },
    }
    const executable = `
        const REMINDER_DB_NAME = 'CannaGuideReminderDB'
        const REMINDER_DB_VERSION = 2
        const REMINDER_STORE = 'grow_reminders'
        const REMINDER_CONSENT_STORE = 'notification_consent'
        const REMINDER_CONSENT_ID = 'grow-reminders'
        const REMINDER_COOLDOWN_MS = 14400000
        ${reminderHelpersSource}
        globalThis.replaceReminders = replaceReminders
        globalThis.setStoredReminderConsent = setStoredReminderConsent
        globalThis.syncReminderDataAndBackgroundSync = syncReminderDataAndBackgroundSync
        globalThis.setReminderConsentAndBackgroundSync = setReminderConsentAndBackgroundSync
        globalThis.notifyDueReminders = notifyDueReminders
    `
    runInNewContext(executable, context)
    return { consent, context, notifications, reminders, syncEvents }
}

const dueReminder = {
    id: 'plant-1-watering',
    plantId: 'plant-1',
    title: 'Watering reminder',
    body: 'Moisture is low.',
    dueAt: 0,
    lastNotifiedAt: 0,
}

const grantReminderConsent = async (harness, decisionId) => {
    await harness.context.setStoredReminderConsent(false, decisionId)
    return harness.context.setStoredReminderConsent(true, decisionId)
}

test('service worker does not show legacy reminders before app consent is recorded', async () => {
    const harness = createReminderHarness([dueReminder])

    await harness.context.notifyDueReminders()

    assert.equal(harness.notifications.length, 0)
})

test('service worker clears reminders and suppresses triggers after opt-out', async () => {
    const harness = createReminderHarness([dueReminder])
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder])
    await harness.context.setStoredReminderConsent(false, 'disable-2')
    await harness.context.replaceReminders([])

    await harness.context.notifyDueReminders()

    assert.equal(harness.reminders.size, 0)
    assert.equal(harness.consent.get('grow-reminders')?.userOptedIn, false)
    assert.equal(harness.notifications.length, 0)
})

test('stale reminder data cannot restore worker consent after an opt-out', async () => {
    const harness = createReminderHarness()
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder])
    await harness.context.setStoredReminderConsent(false, 'disable-2')

    // A stale open tab can still send its old reminder snapshot after opt-out.
    await harness.context.replaceReminders([dueReminder])

    assert.equal(harness.consent.get('grow-reminders')?.userOptedIn, false)
    assert.equal(harness.reminders.size, 0)
})

test('a stale or unversioned tab cannot re-enable worker consent', async () => {
    const harness = createReminderHarness([dueReminder])
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.setReminderConsentAndBackgroundSync(false, 'disable-2')

    const applied = await harness.context.setReminderConsentAndBackgroundSync(true, 'enable-1')

    assert.equal(applied, false)
    assert.equal(harness.consent.get('grow-reminders')?.userOptedIn, false)
    assert.equal(harness.consent.get('grow-reminders')?.decisionId, 'disable-2')
    assert.equal(await harness.context.setReminderConsentAndBackgroundSync(true, null), false)
})

test('accepts the first versioned opt-in when the worker has no stored consent decision', async () => {
    const harness = createReminderHarness()

    assert.equal(await harness.context.setReminderConsentAndBackgroundSync(true, null), false)
    assert.equal(
        await harness.context.setReminderConsentAndBackgroundSync(true, 'first-opt-in'),
        true,
    )
    assert.equal(harness.consent.get('grow-reminders')?.userOptedIn, true)
    assert.equal(harness.consent.get('grow-reminders')?.decisionId, 'first-opt-in')
})

test('stale reminder refresh cannot re-arm background sync after consent withdrawal', async () => {
    const harness = createReminderHarness()
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.syncReminderDataAndBackgroundSync([dueReminder])
    await harness.context.setReminderConsentAndBackgroundSync(false)
    await harness.context.syncReminderDataAndBackgroundSync([dueReminder])

    assert.equal(harness.consent.get('grow-reminders')?.userOptedIn, false)
    assert.equal(harness.reminders.size, 0)
    assert.deepEqual(
        harness.syncEvents.map(([action, tag]) => [action, tag]),
        [
            ['register', 'grow-reminders'],
            ['unregister', 'grow-reminders'],
            ['unregister-background', 'grow-reminders-sync'],
        ],
    )
})

test('uses background sync when periodic sync is unavailable', async () => {
    const harness = createReminderHarness([dueReminder])
    harness.context.self.registration.periodicSync = undefined
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder])

    await harness.context.setReminderConsentAndBackgroundSync(true, 'enable-1')

    assert.deepEqual(harness.syncEvents, [['register-background', 'grow-reminders-sync']])
})

test('replacing reminder data preserves its worker-side cooldown', async () => {
    const harness = createReminderHarness()
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder])
    await harness.context.notifyDueReminders()
    await harness.context.replaceReminders([{ ...dueReminder, lastNotifiedAt: 0 }])
    await harness.context.notifyDueReminders()

    assert.equal(harness.notifications.length, 1)
})

test('service worker enforces quiet hours on every background delivery', async () => {
    const harness = createReminderHarness()
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder], {
        enabled: true,
        start: '00:00',
        end: '23:59',
    })

    await harness.context.notifyDueReminders()
    assert.equal(harness.notifications.length, 0)

    await harness.context.replaceReminders([dueReminder], {
        enabled: false,
        start: '00:00',
        end: '23:59',
    })
    await harness.context.notifyDueReminders()
    assert.equal(harness.notifications.length, 1)
})

test('service worker only shows due reminders with explicit consent and browser permission', async () => {
    const harness = createReminderHarness()
    await grantReminderConsent(harness, 'enable-1')
    await harness.context.replaceReminders([dueReminder])
    await harness.context.notifyDueReminders()
    assert.equal(harness.notifications.length, 1)

    harness.context.Notification.permission = 'denied'
    harness.reminders.set(dueReminder.id, {
        ...dueReminder,
        lastNotifiedAt: harness.context.Date.now() - 4 * 60 * 60 * 1000 - 1,
    })
    await harness.context.notifyDueReminders()
    assert.equal(harness.notifications.length, 1)

    harness.context.Notification.permission = 'granted'
    await harness.context.notifyDueReminders()
    assert.equal(harness.notifications.length, 2)
})

const queuedAction = {
    key: 27,
    value: {
        type: 'simulation/addJournalEntry',
        plantId: 'plant-1',
        entry: { id: 'journal-1', createdAt: 1_700_000_000_000 },
        idempotencyKey: 'journal-entry-plant-1-journal-1',
    },
}

test('service worker retains queued actions when there is no window client', async () => {
    const harness = createSyncHarness({ records: [queuedAction], clients: [] })

    await assert.rejects(harness.syncData(), /No application window is available/u)
    assert.deepEqual(harness.deleted, [])
    assert.equal(harness.remaining.length, 1)
})

test('service worker retains queued actions when no application client acknowledges readiness', async () => {
    const client = { postMessage: () => undefined }
    const harness = createSyncHarness({ records: [queuedAction], clients: [client] })

    await assert.rejects(harness.syncData(), /No application window acknowledged readiness/u)
    assert.deepEqual(harness.deleted, [])
    assert.equal(harness.remaining.length, 1)
})

test('service worker defers replay while multiple app windows could hold stale snapshots', async () => {
    const messages = []
    const firstClient = {
        postMessage: (message) => messages.push(`first:${message.type}:${message.queueId}`),
    }
    const readyClient = {
        postMessage: (message, ports) => {
            messages.push(`ready:${message.type}:${message.queueId}`)
            setTimeout(() => {
                ports[0].postMessage({
                    type:
                        message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                            ? 'REPLAY_OFFLINE_ACTION_READY_ACK'
                            : 'REPLAY_OFFLINE_ACTION_ACK',
                    queueId: message.queueId,
                    ...(message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                        ? { ready: true }
                        : { persisted: true }),
                })
            }, 1)
        },
    }
    const harness = createSyncHarness({
        records: [queuedAction],
        clients: [firstClient, readyClient],
    })

    await assert.rejects(harness.syncData(), /Multiple application windows are open/u)

    assert.deepEqual(messages, [])
    assert.deepEqual(harness.deleted, [])
    assert.equal(harness.remaining.length, 1)
})

test('service worker asks one ready app client to persist a replay', async () => {
    const messages = []
    const makeClient = (name) => ({
        focused: name === 'focused',
        postMessage: (message, ports) => {
            messages.push(`${name}:${message.type}`)
            setTimeout(() => {
                ports[0].postMessage(
                    message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                        ? {
                              type: 'REPLAY_OFFLINE_ACTION_READY_ACK',
                              queueId: message.queueId,
                              ready: true,
                          }
                        : {
                              type: 'REPLAY_OFFLINE_ACTION_ACK',
                              queueId: message.queueId,
                              persisted: true,
                          },
                )
            }, 1)
        },
    })
    const harness = createSyncHarness({
        records: [queuedAction],
        clients: [makeClient('focused')],
    })

    await harness.syncData()

    assert.deepEqual(harness.deleted, [27])
    assert.deepEqual(messages, [
        'focused:REPLAY_OFFLINE_ACTION_PROBE',
        'focused:REPLAY_OFFLINE_ACTION',
    ])
    assert.deepEqual(harness.eventOrder, ['delete:27'])
})

test('service worker ignores same-origin windows outside the application scope', async () => {
    const messages = []
    const makeReadyClient = (name, url) => ({
        url,
        postMessage: (message, ports) => {
            messages.push(`${name}:${message.type}`)
            setTimeout(() => {
                ports[0].postMessage(
                    message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                        ? {
                              type: 'REPLAY_OFFLINE_ACTION_READY_ACK',
                              queueId: message.queueId,
                              ready: true,
                          }
                        : {
                              type: 'REPLAY_OFFLINE_ACTION_ACK',
                              queueId: message.queueId,
                              persisted: true,
                          },
                )
            }, 1)
        },
    })
    const harness = createSyncHarness({
        records: [queuedAction],
        clients: [
            makeReadyClient('unrelated', 'https://example.test/other-app/'),
            makeReadyClient('prefix-lookalike', 'https://example.test/CannaGuide-2025-other/'),
            makeReadyClient('app', 'https://example.test/CannaGuide-2025/journal'),
        ],
    })

    await harness.syncData()

    assert.deepEqual(messages, ['app:REPLAY_OFFLINE_ACTION_PROBE', 'app:REPLAY_OFFLINE_ACTION'])
    assert.deepEqual(harness.deleted, [27])
})

test('service worker deletes an action only after a matching persisted-state acknowledgement', async () => {
    const client = {
        postMessage: (message, ports) => {
            const replyPort = ports[0]
            setTimeout(() => {
                replyPort.postMessage({
                    type:
                        message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                            ? 'REPLAY_OFFLINE_ACTION_READY_ACK'
                            : 'REPLAY_OFFLINE_ACTION_ACK',
                    queueId: message.queueId,
                    ...(message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                        ? { ready: true }
                        : { persisted: true }),
                })
            }, 1)
        },
    }
    const harness = createSyncHarness({ records: [queuedAction], clients: [client] })

    await harness.syncData()

    assert.deepEqual(harness.deleted, [27])
    assert.equal(harness.remaining.length, 0)
    assert.deepEqual(harness.eventOrder, ['delete:27'])
})

test('service worker quarantines permanently rejected actions and continues replay', async () => {
    const invalidAction = {
        key: 27,
        value: { type: 'unsupported/action', idempotencyKey: 'unsupported-27' },
    }
    const messages = []
    const client = {
        postMessage: (message, ports) => {
            messages.push(`client:${message.type}:${message.queueId}`)
            const replyPort = ports[0]
            setTimeout(() => {
                replyPort.postMessage(
                    message.type === 'REPLAY_OFFLINE_ACTION_PROBE'
                        ? {
                              type: 'REPLAY_OFFLINE_ACTION_READY_ACK',
                              queueId: message.queueId,
                              ready: true,
                          }
                        : message.queueId === 27
                          ? {
                                type: 'REPLAY_OFFLINE_ACTION_ACK',
                                queueId: message.queueId,
                                persisted: false,
                                rejected: true,
                            }
                          : {
                                type: 'REPLAY_OFFLINE_ACTION_ACK',
                                queueId: message.queueId,
                                persisted: true,
                            },
                )
            }, 1)
        },
    }
    const validAction = { key: 28, value: queuedAction.value }
    const harness = createSyncHarness({
        records: [invalidAction, validAction],
        clients: [client],
    })

    await harness.syncData()

    assert.deepEqual(harness.deleted, [28])
    assert.equal(harness.remaining.length, 1)
    assert.equal(harness.remaining[0].key, 27)
    assert.equal(harness.remaining[0].value.replayBlocked, true)
    assert.deepEqual(harness.eventOrder, ['put:27', 'delete:28'])
    assert.deepEqual(messages, [
        'client:REPLAY_OFFLINE_ACTION_PROBE:27',
        'client:REPLAY_OFFLINE_ACTION:27',
        'client:REPLAY_OFFLINE_ACTION:28',
    ])

    const messagesBeforeRetry = messages.length
    await harness.syncData()
    assert.equal(messages.length, messagesBeforeRetry)
})
