import React, { memo, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatBytes } from './formatBytes'

/** A technical token, like an error code: it is not translated. */
/**
 * `kind/phase`, then the failure's own error class, then (apart, as "seen") an IndexedDB
 * error that surfaced during the wait without being tied to this store.
 */
const reasonToken = (
    diagnostic: {
        kind: string
        phase: string
        errorName: string | null
        observedName: string | null
    } | null,
): string | null =>
    diagnostic
        ? `${diagnostic.kind}/${diagnostic.phase}` +
          `${diagnostic.errorName ? `/${diagnostic.errorName}` : ''}` +
          `${diagnostic.observedName ? ` seen:${diagnostic.observedName}` : ''}`
        : null

export const CrdtStorageInfo: React.FC = memo(() => {
    const { t } = useTranslation()
    const [crdtSize, setCrdtSize] = useState<number | null>(null)
    const [reason, setReason] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        import('@/services/crdtService')
            .then(({ crdtService }) => {
                if (cancelled) return
                if (crdtService.isInitialized()) {
                    setCrdtSize(crdtService.getDocSizeBytes())
                } else if (crdtService.isFallbackMode()) {
                    setCrdtSize(-1) // sentinel for fallback
                    setReason(reasonToken(crdtService.getInitDiagnostic()))
                }
            })
            .catch(() => {
                // CRDT not available
            })
        return () => {
            cancelled = true
        }
    }, [])

    if (crdtSize === null) return null

    if (crdtSize === -1) {
        return (
            <div className="mt-3 p-2 bg-amber-500/10 border border-amber-500/30 rounded-md">
                <p className="text-xs text-amber-300">
                    {t(
                        'settingsView.data.crdtFallback',
                        'CRDT sync in fallback mode (LWW). Offline merge disabled.',
                    )}
                </p>
                {reason && <p className="mt-1 font-mono text-xs text-amber-200/80">{reason}</p>}
            </div>
        )
    }

    return (
        <div className="mt-3 p-2 bg-slate-800/50 rounded-md">
            <div className="flex justify-between text-xs">
                <span className="text-slate-400">
                    {t('settingsView.data.crdtDocSize', 'CRDT Document')}
                </span>
                <span className="text-slate-200 font-mono">{formatBytes(crdtSize)}</span>
            </div>
            {crdtSize > 1_048_576 && (
                <p className="text-xs text-amber-300 mt-1">
                    {t(
                        'settingsView.data.crdtSizeWarning',
                        'CRDT document exceeds 1 MB. Consider running storage cleanup.',
                    )}
                </p>
            )}
        </div>
    )
})
CrdtStorageInfo.displayName = 'CrdtStorageInfo'
