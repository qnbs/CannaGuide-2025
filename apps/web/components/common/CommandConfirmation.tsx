import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useUIStore } from '@/stores/useUIStore'

const canTakeFocus = (element: Element | null): element is HTMLElement =>
    element instanceof HTMLElement && element !== document.body && element.isConnected

/** The one dialog a global command has to pass before it writes. */
export const CommandConfirmation: React.FC = () => {
    const { t } = useTranslation()
    const pending = useUIStore((s) => s.commandConfirmation)
    const opener = useRef<Element | null>(null)
    // Read at the moment of asking: once the dialog renders, the focus is already inside it.
    useEffect(
        () =>
            useUIStore.subscribe((state, previous) => {
                if (state.commandConfirmation && !previous.commandConfirmation) {
                    opener.current = document.activeElement
                }
            }),
        [],
    )
    if (!pending) return null

    return (
        <ConfirmDialog
            open
            title={pending.title}
            description={pending.message}
            confirmLabel={pending.confirmLabel}
            cancelLabel={t('common.cancel')}
            onConfirm={() => useUIStore.getState().confirmCommand()}
            onCloseAutoFocus={(event) => {
                // Back to the button that asked; the palette is gone by now, so then the page.
                event.preventDefault()
                const asked = opener.current
                const target = canTakeFocus(asked) ? asked : document.getElementById('main-content')
                target?.focus()
            }}
            onOpenChange={(open) => {
                if (!open) useUIStore.getState().cancelCommand()
            }}
        />
    )
}
