import React, { useRef, useState, useLayoutEffect } from 'react'
import { View } from '@/types'
import { PhosphorIcons } from '@/components/icons/PhosphorIcons'
import { useTranslation } from 'react-i18next'
import { useUIStore } from '@/stores/useUIStore'
import { GrowSwitcher } from '@/components/common/GrowSwitcher'

const navIcons: Record<string, React.ReactNode> = {
    [View.Strains]: <PhosphorIcons.Leafy />,
    [View.Plants]: <PhosphorIcons.Plant />,
    [View.Equipment]: <PhosphorIcons.Wrench />,
    [View.Knowledge]: <PhosphorIcons.Brain />,
}

const mainNavViews: View[] = [View.Plants, View.Strains, View.Equipment, View.Knowledge]

const triggerHaptics = (): void => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate?.(10)
    }
}

export const BottomNav: React.FC = () => {
    const { t } = useTranslation()
    const activeView = useUIStore((s) => s.activeView)
    const setActiveView = useUIStore((s) => s.setActiveView)
    const navRef = useRef<HTMLDivElement>(null)
    const [indicatorStyle, setIndicatorStyle] = useState<React.CSSProperties | null>(null)

    const navLabels: Record<View, string> = {
        [View.Strains]: t('nav.strains'),
        [View.Plants]: t('nav.plants'),
        [View.Equipment]: t('nav.equipment'),
        [View.Knowledge]: t('nav.knowledge'),
        [View.Settings]: t('nav.settings'),
        [View.Help]: t('nav.help'),
    }

    useLayoutEffect(() => {
        const calculateStyle = () => {
            if (!navRef.current) return
            const activeButton = navRef.current.querySelector<HTMLElement>(
                `[data-view-id="${activeView}"]`,
            )
            if (activeButton) {
                setIndicatorStyle({
                    transform: `translateX(${activeButton.offsetLeft}px)`,
                    width: `${activeButton.offsetWidth}px`,
                })
            } else {
                setIndicatorStyle(null)
            }
        }

        calculateStyle()

        const navElement = navRef.current
        if (!navElement) return

        const resizeObserver = new ResizeObserver(calculateStyle)
        resizeObserver.observe(navElement)

        return () => resizeObserver.disconnect()
    }, [activeView])

    return (
        <nav
            aria-label={t('common.accessibility.mainNavigation')}
            className="fixed inset-x-0 bottom-0 z-[90] mt-auto px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 sm:hidden"
        >
            <div className="mx-auto mb-2 flex max-w-md justify-center">
                <GrowSwitcher compact />
            </div>
            <div
                ref={navRef}
                className="bottom-nav-surface relative mx-auto flex max-w-md justify-around rounded-[1.75rem] px-2 py-2"
            >
                {indicatorStyle && (
                    <div
                        data-testid="bottom-nav-indicator"
                        className="absolute inset-y-2 left-0 h-auto rounded-2xl border border-white/10 bg-white/8 transition-transform duration-300 ease-out"
                        style={indicatorStyle}
                    >
                        <div className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-primary-300/70 to-transparent"></div>
                    </div>
                )}
                {mainNavViews.map((view) => (
                    <button
                        type="button"
                        key={view}
                        data-view-id={view}
                        onClick={() => {
                            triggerHaptics()
                            setActiveView(view)
                        }}
                        className={`touch-manipulation relative z-10 flex min-h-12 flex-1 flex-col items-center justify-center rounded-2xl px-1 py-2 text-center transition-all duration-200 active:scale-[0.98] ${
                            activeView === view
                                ? 'text-primary-200'
                                : 'text-slate-400 hover:text-slate-100'
                        }`}
                        aria-label={navLabels[view]}
                        aria-current={activeView === view ? 'page' : undefined}
                    >
                        <div className="mb-0.5 h-6 w-6">{navIcons[view]}</div>
                        <span className="text-2xs font-semibold tracking-tight leading-tight">
                            {navLabels[view]}
                        </span>
                    </button>
                ))}
            </div>
        </nav>
    )
}
