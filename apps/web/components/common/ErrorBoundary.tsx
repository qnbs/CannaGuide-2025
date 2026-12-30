import React, { ReactNode, ErrorInfo } from 'react'
import { useTranslation } from 'react-i18next'
import { PhosphorIcons } from '@/components/icons/PhosphorIcons'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { PartLoadError, renewFailedParts } from '@/utils/lazyPart'
import { Button } from './Button'

interface ErrorBoundaryProps {
    children: ReactNode
}

interface ErrorBoundaryState {
    error: unknown
    hasError: boolean
}

const ErrorPage: React.FC<{
    title: string
    description: string
    onRetry: () => void
    children?: ReactNode
}> = ({ title, description, onRetry, children }) => {
    const { t } = useTranslation()
    return (
        <div
            role="alert"
            className="flex flex-col h-full bg-slate-900 text-slate-300 font-sans items-center justify-center p-4 text-center"
        >
            <PhosphorIcons.WarningCircle weight="fill" className="w-24 h-24 text-red-400 mb-4" />
            <h1 className="text-2xl font-bold font-display text-red-400 mb-2">{title}</h1>
            <p className="text-slate-400 mb-6 max-w-sm">{description}</p>
            <Button variant="primary" onClick={onRetry}>
                {t('common.errorBoundary.retry')}
            </Button>
            <Button variant="danger" onClick={() => globalThis.location.reload()} className="mt-2">
                {t('common.errorBoundary.reload')}
            </Button>
            {children}
        </div>
    )
}

/** A missing file says nothing about the user's data, so no backup is offered here. */
const PartLoadFallback: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
    const { t } = useTranslation()
    const isOffline = useOnlineStatus()
    return (
        <ErrorPage
            title={t('common.errorBoundary.partTitle')}
            description={
                isOffline
                    ? t('common.errorBoundary.partOffline')
                    : t('common.errorBoundary.partDescription')
            }
            onRetry={onRetry}
        />
    )
}

const ErrorFallback: React.FC<{ onRetry: () => void; onSafeRecovery: () => void }> = ({
    onRetry,
    onSafeRecovery,
}) => {
    const { t } = useTranslation()
    return (
        <ErrorPage
            title={t('common.errorBoundary.title')}
            description={t('common.errorBoundary.description')}
            onRetry={onRetry}
        >
            <Button variant="secondary" onClick={onSafeRecovery} className="mt-2">
                {t('common.errorBoundary.safeRecovery')}
            </Button>
        </ErrorPage>
    )
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    // FIX: Replaced state property initializer with a constructor to resolve a typing issue where `this.props` was not recognized.
    constructor(props: ErrorBoundaryProps) {
        super(props)
        this.state = { hasError: false, error: null }
    }

    // This lifecycle method is called to update the state when an error is thrown.
    static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
        return { hasError: true, error }
    }

    // This lifecycle method is used for logging error information.
    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo)
    }

    // Coming back to a view that could not be loaded is a new attempt, too.
    componentWillUnmount() {
        if (this.state.hasError) renewFailedParts()
    }

    private readonly requestSafeRecovery = () => {
        try {
            globalThis.dispatchEvent(new Event('cannaguide-safe-recovery-request'))
        } catch {
            // no-op in non-browser contexts
        }
    }

    private readonly resetErrorState = () => {
        renewFailedParts()
        this.setState({ hasError: false, error: null })
    }

    render(): React.ReactNode {
        if (this.state.error instanceof PartLoadError) {
            return <PartLoadFallback onRetry={this.resetErrorState} />
        }
        if (this.state.hasError) {
            return (
                <ErrorFallback
                    onRetry={this.resetErrorState}
                    onSafeRecovery={this.requestSafeRecovery}
                />
            )
        }

        return this.props.children
    }
}
