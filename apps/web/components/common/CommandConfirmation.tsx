import React from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useUIStore } from '@/stores/useUIStore'

/** The one dialog a global command has to pass before it writes. */
export const CommandConfirmation: React.FC = () => {
    const { t } = useTranslation()
    const pending = useUIStore((s) => s.commandConfirmation)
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
                // The palette that asked is already gone, so go back to the page.
                event.preventDefault()
                document.getElementById('main-content')?.focus()
            }}
            onOpenChange={(open) => {
                if (!open) useUIStore.getState().cancelCommand()
            }}
        />
    )
}
