import type { MouseEvent, ReactNode } from 'react'
import { cn } from 'src/helpers/cn'
import { ChevronRightIcon } from 'src/components/icons/chevron-right-icon/ChevronRightIcon'

/** @figmaNode wXrXt5uKNNzV2DnQCgyYZH#32070-223003 (Design-System · "Title+chevron") */
export interface StyledTitleChevronProps {
    /** @figmaProp none — test hook */
    dataTest: string
    /** @figmaProp none — the title label slot. Plain text truncates to one line. */
    children: ReactNode
    /** @figmaProp none — behavioral: navigate to the target page / dialog / section. */
    onClick: (event: MouseEvent<HTMLButtonElement>) => void
    /** @figmaProp Size = base→"Base" (Helper SemiBold 14/20, chevron 20) | medium→"Medium" (Body Base SemiBold 16/24, chevron 24) | subtitle→"Subtitle" (Subtitle 20/28, chevron 28) */
    size?: 'base' | 'medium' | 'subtitle'
    /** @figmaProp none — style escape hatch */
    className?: string
}

const SIZE_TEXT: Record<NonNullable<StyledTitleChevronProps['size']>, string> = {
    base: 'ui:text-sm',
    medium: 'ui:text-base',
    subtitle: 'ui:text-xl',
}

const SIZE_ICON: Record<NonNullable<StyledTitleChevronProps['size']>, number> = {
    base: 20,
    medium: 24,
    subtitle: 28,
}

/**
 * Clickable title row signalling that a card / list-item header navigates somewhere (calendars,
 * network cards, pathfinder lists). Per the Figma pattern notes: the chevron is **always visible**
 * (never revealed on hover), sits flush against the text at rest, and on hover nudges
 * **+4px right** via transform only — no layout shift. Text `title-label` (delta-800 #363e4a) →
 * `primary` (gama-500) on hover. The whole row is one native `<button>` (Enter/Space for free) with a
 * ≥44px tap target. Focused (ASMA-9128, Figma "Title+chevron" 13283:240448): a 3px focus-ring border,
 * radius 4, padding 2px 4px hugging title + chevron, text and chevron at rest. State (Default/Hovered) derives
 * from `:hover`/`:focus-visible`/`:active` at runtime, not a prop. The Figma `chevron` boolean is
 * deliberately not exposed — a chevron-less title is a read-only heading, not this component.
 */
export const StyledTitleChevron: React.FC<StyledTitleChevronProps> = ({
    dataTest,
    children,
    onClick,
    size = 'base',
    className,
}) => (
    <button
        type='button'
        data-test={dataTest}
        data-testid={dataTest}
        onClick={onClick}
        className={cn(
            'ui:group ui:flex ui:min-h-11 ui:w-full ui:cursor-pointer ui:items-center ui:rounded-[4px] ui:border-0 ui:bg-transparent ui:p-0 ui:text-left',
            'ui:text-delta-800 ui:font-semibold ui:transition-colors ui:duration-300',
            SIZE_TEXT[size],
            'ui:hover:text-gama-500 ui:active:text-gama-600 ui:outline-none',
            // ASMA-8220 (TB-14): designed `active:` colour above → touch-ready. Already `min-h-11`
            // (44px), so no `asma-touch-target` — that rule is an override, not a floor.
            'asma-touch-ready',
            className,
        )}
    >
        {/* ASMA-9128: the focus ring lives on this inner frame so it hugs title + chevron (the button keeps
            its full-width ≥44px tap target). The transparent rest border and padding are cancelled by the
            negative margin, so the rest geometry is unchanged. */}
        <span
            className={cn(
                'ui:flex ui:max-w-[calc(100%+14px)] ui:min-w-0 ui:items-center ui:rounded-[4px] ui:border-[3px] ui:border-solid ui:border-transparent',
                'ui:mx-[-7px] ui:my-[-5px] ui:px-1 ui:py-0.5',
                'ui:group-focus-visible:border-focus-ring',
            )}
        >
            <span
                className={cn(
                    'ui:min-w-0 ui:truncate',
                    'ui:max-xs:hyphens-auto ui:max-xs:whitespace-normal ui:max-xs:[overflow-wrap:anywhere]!',
                )}
            >
                {children}
            </span>
            <ChevronRightIcon
                width={SIZE_ICON[size]}
                height={SIZE_ICON[size]}
                aria-hidden
                className='ui:shrink-0 ui:transition-transform ui:duration-300 ui:group-hover:translate-x-1'
            />
        </span>
    </button>
)
