import { useSyncExternalStore } from 'react'
import { useAppSelector } from '@/stores/store'
import { selectSettings } from '@/stores/selectors'

const query = (): MediaQueryList | undefined =>
    globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

const subscribe = (onChange: () => void): (() => void) => {
    const media = query()
    media?.addEventListener('change', onChange)
    return () => media?.removeEventListener('change', onChange)
}

/** True when the app or the system of the device asks for less motion, like in styles.css. */
export const usePrefersReducedMotion = (): boolean => {
    const system = useSyncExternalStore(subscribe, () => query()?.matches ?? false)
    const { reducedMotion } = useAppSelector(selectSettings).general
    return reducedMotion || system
}
