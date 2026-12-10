// What is on screen when the desktop start ends, read from the page's own DOM. It lives in
// its own module so a test can render the real notices and ask the same question the
// startup report asks, without loading the store.

/**
 * `app`: the main view; `dialog`: a modal such as onboarding on a first start; `notice`: a
 * notice that replaces the app (another tab owns the data, the store is unreadable).
 */
export type DesktopStartupView = 'app' | 'dialog' | 'notice' | 'none'

/**
 * A notice from `renderTabNotice` is on screen: a `main[role="alert"]` with a heading and a
 * button. It is read from the page's own DOM once the render has committed, so a notice
 * that was never rendered cannot be reported.
 */
const hasRenderedNotice = (doc: Document): boolean => {
    const notice = doc.querySelector('main[role="alert"]')
    return (
        notice !== null &&
        (notice.querySelector('h1')?.textContent ?? '').trim() !== '' &&
        notice.querySelector('button') !== null
    )
}

export const currentStartupView = (doc: Document): DesktopStartupView => {
    if (doc.getElementById('main-content')) return 'app'
    if (doc.querySelector('[role="dialog"]')) return 'dialog'
    return hasRenderedNotice(doc) ? 'notice' : 'none'
}
