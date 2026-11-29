// ---------------------------------------------------------------------------
// Native Bridge Service -- Notification + Microphone permission API
//
// Provides a unified notification + microphone permission API.
// Tauri Desktop: delegates to @tauri-apps/plugin-notification.
// Web/PWA: uses the browser Notification API and getUserMedia.
// ---------------------------------------------------------------------------

import { platform } from '@/services/platformService'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type NativePlatform = 'tauri' | 'pwa' | 'web'
export type NotificationPermissionState = NotificationPermission | 'unsupported'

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

async function tauriNotify(options: NativeNotificationOptions): Promise<void> {
    try {
        const mod = await import('@tauri-apps/plugin-notification')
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
            perm = result === 'granted'
        }
        return perm
    } catch {
        console.debug('[NativeBridge] Tauri notification permission failed')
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
export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
    if (platform.isTauri) {
        try {
            const mod = await import('@tauri-apps/plugin-notification')
            return (await mod.isPermissionGranted()) ? 'granted' : 'default'
        } catch {
            return 'unsupported'
        }
    }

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
export async function sendNotification(options: NativeNotificationOptions): Promise<void> {
    // Tauri Desktop path
    if (platform.isTauri) {
        await tauriNotify(options)
        return
    }

    // Dispatch only with an already-granted permission. A timer, worker, or
    // service event is not a user gesture and must never open a permission prompt.
    try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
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
