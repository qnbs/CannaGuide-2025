import React from 'react'
import leaf from './brandLeaf.json'

/**
 * The CannaGuide mark: a folded leaf in two flat greens.
 * brandLeaf.json is the one source of the drawing; scripts/generate-brand-icons.mjs makes
 * the app icons, the splash screen and the offline page from it.
 */
export const CannabisLeafIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 100 100"
        className={className}
        aria-hidden="true"
    >
        {leaf.full.map(({ fill, d }) => (
            <path key={d} fill={fill === 'light' ? leaf.light : leaf.dark} d={d} />
        ))}
    </svg>
)
