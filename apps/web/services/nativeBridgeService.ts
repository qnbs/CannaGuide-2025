// ---------------------------------------------------------------------------
// Native Bridge Service -- Notification + Microphone permission API
//
// Provides a unified notification + microphone permission API.
// Tauri Desktop: delegates to @tauri-apps/plugin-notification.
// Web/PWA: uses the browser Notification API and getUserMedia.
// ---------------------------------------------------------------------------

import { platform } from '@/services/platformService'
import { isNotificationConsentAllowed } from '@/services/notificationConsentFence'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type NativePlatform = 'tauri' | 'pwa' | 'web'
export type NotificationPermissionState = NotificationPermission | 'unknown' | 'unsupported'

let lastTauriPermissionDecision: NotificationPermissionState = 'unknown'
const PRESERVED_TAURI_PERMISSION_DECISIONS = new Set<NotificationPermissionState>([
    'denied',
    'default',
])

export interface NativeNotificationOptions {
    title: string
    body: string
    /** Optional grouping tag to coalesce similar notifications. */
    tag?: string | undefined
}

// ---------------------------------------------------------------------------
// Platform detection
// ---------------------------------------------------------------------------

export function detectPlatform(): NativePlatform {
    if (platform.isTauri) return 'tauri'
    if (platform.isPwa) return 'pwa'
    return 'web'
}

// ---------------------------------------------------------------------------
// Tauri lazy imports (tree-shaken on web builds)
// ---------------------------------------------------------------------------

async function tauriNotify(
    options: NativeNotificationOptions,
    mayNotify: () => boolean,
): Promise<void> {
    try {
        const mod = await import('@tauri-apps/plugin-notification')
        if (!mayNotify()) return
        if (!(await mod.isPermissionGranted())) {
            lastTauriPermissionDecision = 'unknown'
            return
        }
        lastTauriPermissionDecision = 'granted'
        if (!mayNotify()) return
        await mod.sendNotification({ title: options.title, body: options.body })
    } catch {
        console.debug('[NativeBridge] Tauri notification dispatch failed')
    }
}

async function tauriRequestNotificationPermission(): Promise<boolean> {
    try {
        const mod = await import('@tauri-apps/plugin-notification')
        let perm = await mod.isPermissionGranted()
        if (!perm) {
            const result = await mod.requestPermission()
            lastTauriPermissionDecision = result
            perm = result === 'granted'
        } else {
            lastTauriPermissionDecision = 'granted'
        }
        return perm
    } catch {
        console.debug('[NativeBridge] Tauri notification permission failed')
        lastTauriPermissionDecision = 'unknown'
        return false
    }
}

// ---------------------------------------------------------------------------
// Permission handling
// ---------------------------------------------------------------------------

/**
 * Request notification permissions via the Web Notification API or Tauri plugin.
 * Call only from an explicit user action. Permission is read again each time so
 * revoking it in browser settings cannot leave a stale in-memory grant.
 */
export async function requestNotificationPermission(): Promise<boolean> {
    // Tauri Desktop path
    if (platform.isTauri) {
        return tauriRequestNotificationPermission()
    }

    // Web / PWA path
    try {
        if (typeof Notification !== 'undefined') {
            if (Notification.permission === 'granted') {
                return true
            }
            if (Notification.permission !== 'denied') {
                const result = await Notification.requestPermission()
                return result === 'granted'
            }
        }
    } catch {
        console.debug('[NativeBridge] Permission request failed -- falling back to silent')
    }

    return false
}

/** Read permission state without prompting, for reconciling the saved setting. */
async function getTauriNotificationPermissionState(): Promise<NotificationPermissionState> {
    let mod: typeof import('@tauri-apps/plugin-notification')
    try {
        mod = await import('@tauri-apps/plugin-notification')
    } catch {
        lastTauriPermissionDecision = 'unsupported'
        return 'unsupported'
    }

    try {
        if (await mod.isPermissionGranted()) {
            lastTauriPermissionDecision = 'granted'
            return 'granted'
        }
        if (PRESERVED_TAURI_PERMISSION_DECISIONS.has(lastTauriPermissionDecision)) {
            return lastTauriPermissionDecision
        }
        return 'unknown'
    } catch {
        lastTauriPermissionDecision = 'unknown'
        return 'unknown'
    }
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
    if (platform.isTauri) return getTauriNotificationPermissionState()

    try {
        return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
    } catch {
        return 'unsupported'
    }
}

// ---------------------------------------------------------------------------
// Notification dispatch
// ---------------------------------------------------------------------------

/**
 * Send a notification.  Delegates to Tauri plugin-notification on desktop,
 * browser Notification API on web/PWA.  Gracefully degrades to a no-op
 * when permissions are denied or the platform does not support notifications.
 */
export async function sendNotification(
    options: NativeNotificationOptions,
    mayNotify: () => boolean,
): Promise<void> {
    // Consent is checked both before the async permission read and immediately
    // before dispatch so a newer Settings decision wins over stale work.
    try {
        const consentAllowsNotification = () =>
            mayNotify() && isNotificationConsentAllowed(mayNotify())
        if (!consentAllowsNotification()) return
        if (
            (await getNotificationPermissionState()) !== 'granted' ||
            !consentAllowsNotification()
        ) {
            return
        }

        if (platform.isTauri) {
            await tauriNotify(options, consentAllowsNotification)
            return
        }

        // A timer, worker, or service event must never open a permission prompt.
        if (
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted' &&
            consentAllowsNotification()
        ) {
            const notificationOptions: NotificationOptions = { body: options.body }
            if (options.tag !== undefined) {
                notificationOptions.tag = options.tag
            }
            new Notification(options.title, notificationOptions)
        }
    } catch {
        console.debug('[NativeBridge] Notification dispatch failed')
    }
}

// ---------------------------------------------------------------------------
// Microphone permission
// ---------------------------------------------------------------------------

/**
 * Request microphone access via the getUserMedia API.
 * Returns true if microphone access is granted.
 */
export async function requestMicrophonePermission(): Promise<boolean> {
    try {
        if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            stream.getTracks().forEach((t) => t.stop())
            return true
        }
    } catch {
        console.debug('[NativeBridge] Microphone permission request failed')
    }

    return false
}

// ---------------------------------------------------------------------------
// Public facade
// ---------------------------------------------------------------------------

export const nativeBridgeService = {
    detectPlatform,
    getNotificationPermissionState,
    requestNotificationPermission,
    requestMicrophonePermission,
    sendNotification,
}
