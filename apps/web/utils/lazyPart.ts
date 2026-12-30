import { createElement, lazy, type ComponentType, type FC } from 'react'

/** Waiting times before the second and the third attempt. */
const RETRY_DELAYS_MS = [500, 2000]

type LoadPart<P> = () => Promise<{ default: ComponentType<P> }>

/** A part of the app could not be loaded, for example because the connection was lost. */
export class PartLoadError extends Error {
    constructor(cause: unknown) {
        super('A part of the app could not be loaded', { cause })
        this.name = 'PartLoadError'
    }
}

const failedParts = new Set<() => void>()

/**
 * Lets every part that could not be loaded start a new import when it is shown again. Only
 * `ErrorBoundary` calls this: a part that did it by itself would load in an endless loop.
 */
export const renewFailedParts = (): void => {
    for (const renew of failedParts) renew()
    failedParts.clear()
}

const loadWithRetries = async <P>(load: LoadPart<P>): ReturnType<LoadPart<P>> => {
    for (const delay of RETRY_DELAYS_MS) {
        try {
            return await load()
        } catch (error) {
            console.debug('[lazyPart] Import failed, trying again.', error)
            await new Promise((resolve) => setTimeout(resolve, delay))
        }
    }
    return load()
}

/**
 * `React.lazy` for the parts of the app. React keeps a rejected import for good, so one lost
 * request would break the part until the app is reloaded (GH #1104).
 */
export const lazyPart = <P extends object>(load: LoadPart<P>): FC<P> => {
    const create = () =>
        lazy(async () => {
            try {
                return await loadWithRetries(load)
            } catch (error) {
                failedParts.add(renew)
                throw new PartLoadError(error)
            }
        })
    let current = create()
    const renew = () => {
        current = create()
    }
    return function LazyPart(props) {
        return createElement<P>(current, props)
    }
}
