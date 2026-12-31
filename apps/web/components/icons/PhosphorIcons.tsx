/**
 * The icons of the app, from Phosphor (https://phosphoricons.com, MIT).
 *
 * The drawings are in phosphorPaths.json and come from the original package through
 * scripts/generate-phosphor-icons.mjs. Never write or change a path by hand: for a long time most
 * of them were made up, and the app showed shapes nobody could read.
 *
 * Icons take the color and size of the text around them. `weight="fill"` draws the filled form.
 */
import React, { memo } from 'react'
import leaf from './brandLeaf.json'
import phosphor from './phosphorPaths.json'

// --- Base Component & Type Definitions ---

/**
 * Base props for all icon components.
 */
interface IconProps {
    className?: string
    weight?: 'fill' | 'regular'
    style?: React.CSSProperties
}

/**
 * A base component for all icons to reduce boilerplate and ensure consistency.
 * It handles standard SVG properties and accessibility.
 */
const IconBase: React.FC<{
    children: React.ReactNode
    className?: string | undefined
    style?: React.CSSProperties | undefined
}> = ({ children, className = '', style }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1em"
        height="1em"
        fill="currentColor"
        viewBox="0 0 256 256"
        className={className}
        aria-hidden="true"
        style={style}
    >
        <rect width="256" height="256" fill="none"></rect>
        {children}
    </svg>
)

// --- Icons ---

type IconName = keyof typeof phosphor.icons

const icon = (name: IconName) => {
    const { regular, fill }: { regular: string; fill?: string } = phosphor.icons[name]
    const Icon: React.FC<IconProps> = memo(({ className, style, weight = 'regular' }) => (
        <IconBase className={className} style={style}>
            <path d={weight === 'fill' ? (fill ?? regular) : regular} />
        </IconBase>
    ))
    Icon.displayName = name
    return Icon
}

/** Phosphor has no cannabis leaf, so this is the leaf of our logo in the color of the text. */
const Cannabis: React.FC<IconProps> = memo(({ className, style }) => (
    <IconBase className={className} style={style}>
        <g transform="scale(2.56)">
            {leaf.full.map(({ d }) => (
                <path key={d} d={d} />
            ))}
        </g>
    </IconBase>
))
Cannabis.displayName = 'Cannabis'

export const PhosphorIcons = {
    Archive: icon('Archive'),
    ArchiveBox: icon('ArchiveBox'),
    ArrowClockwise: icon('ArrowClockwise'),
    ArrowDown: icon('ArrowDown'),
    ArrowLeft: icon('ArrowLeft'),
    ArrowRight: icon('ArrowRight'),
    ArrowSquareOut: icon('ArrowSquareOut'),
    ArrowUp: icon('ArrowUp'),
    Bell: icon('Bell'),
    BellSimple: icon('BellSimple'),
    Bluetooth: icon('Bluetooth'),
    Book: icon('Book'),
    BookBookmark: icon('BookBookmark'),
    BookOpenText: icon('BookOpenText'),
    BracketsCurly: icon('BracketsCurly'),
    Brain: icon('Brain'),
    Broom: icon('Broom'),
    Calculator: icon('Calculator'),
    CalendarBlank: icon('CalendarBlank'),
    Camera: icon('Camera'),
    Cannabis,
    ChartLineUp: icon('ChartLineUp'),
    ChartPieSlice: icon('ChartPieSlice'),
    CheckCircle: icon('CheckCircle'),
    Checks: icon('Checks'),
    ChevronDown: icon('ChevronDown'),
    Clock: icon('Clock'),
    CloudArrowDown: icon('CloudArrowDown'),
    CloudArrowUp: icon('CloudArrowUp'),
    Columns: icon('Columns'),
    CommandLine: icon('CommandLine'),
    Cube: icon('Cube'),
    Database: icon('Database'),
    DotOutline: icon('DotOutline'),
    DotsThreeVertical: icon('DotsThreeVertical'),
    DownloadSimple: icon('DownloadSimple'),
    Drop: icon('Drop'),
    Fan: icon('Fan'),
    FileCsv: icon('FileCsv'),
    FilePdf: icon('FilePdf'),
    FileText: icon('FileText'),
    FirstAidKit: icon('FirstAidKit'),
    Flask: icon('Flask'),
    FunnelSimple: icon('FunnelSimple'),
    GameController: icon('GameController'),
    Gear: icon('Gear'),
    GearSix: icon('GearSix'),
    Globe: icon('Globe'),
    GraduationCap: icon('GraduationCap'),
    GridFour: icon('GridFour'),
    Heart: icon('Heart'),
    Info: icon('Info'),
    Key: icon('Key'),
    Leafy: icon('Leafy'),
    LightbulbFilament: icon('LightbulbFilament'),
    Lightning: icon('Lightning'),
    ListBullets: icon('ListBullets'),
    ListChecks: icon('ListChecks'),
    Lock: icon('Lock'),
    MagicWand: icon('MagicWand'),
    MagnifyingGlass: icon('MagnifyingGlass'),
    Microphone: icon('Microphone'),
    Minus: icon('Minus'),
    PaperPlaneTilt: icon('PaperPlaneTilt'),
    Pause: icon('Pause'),
    PencilSimple: icon('PencilSimple'),
    Person: icon('Person'),
    Plant: icon('Plant'),
    Play: icon('Play'),
    Plus: icon('Plus'),
    PlusCircle: icon('PlusCircle'),
    QrCode: icon('QrCode'),
    Question: icon('Question'),
    Ruler: icon('Ruler'),
    Scissors: icon('Scissors'),
    ShareNetwork: icon('ShareNetwork'),
    ShieldCheck: icon('ShieldCheck'),
    SkipForward: icon('SkipForward'),
    Sparkle: icon('Sparkle'),
    SpeakerHigh: icon('SpeakerHigh'),
    Star: icon('Star'),
    Stop: icon('Stop'),
    Storefront: icon('Storefront'),
    Sun: icon('Sun'),
    Tag: icon('Tag'),
    TestTube: icon('TestTube'),
    TextBolder: icon('TextBolder'),
    TextItalic: icon('TextItalic'),
    Thermometer: icon('Thermometer'),
    ThumbsDown: icon('ThumbsDown'),
    ThumbsUp: icon('ThumbsUp'),
    TrashSimple: icon('TrashSimple'),
    TreeStructure: icon('TreeStructure'),
    UploadSimple: icon('UploadSimple'),
    Warning: icon('Warning'),
    WarningCircle: icon('WarningCircle'),
    WifiHigh: icon('WifiHigh'),
    Wrench: icon('Wrench'),
    X: icon('X'),
    XCircle: icon('XCircle'),
}
