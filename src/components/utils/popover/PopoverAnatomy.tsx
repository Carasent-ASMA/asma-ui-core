import type { ReactNode } from 'react'

import { CloseIcon } from 'src/components/icons/close-icon/CloseIcon'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { cn } from 'src/helpers/cn'

/**
 * The Figma "_Popover" surface chrome (node `44531:233781`): white, 1px `border/outline` (delta-300),
 * radius 8 (`dialog` token) and the Dialogue-popup elevation — the same surface `StyledDialog` paints.
 *
 * The 1px edge is an **inset box-shadow ring**, the package's own idiom for non-layout lines
 * (`StyledTab`/`StyledMenuItem` draw their DS focus rings the same way): a border consumes layout
 * width, and at the 448px max-width a date-picker pair (200 + 16 + 200 = 416px, with 16px body
 * padding on each side) needs the full 448px of the frame — with a border only 446px remain and the
 * pair wraps. Figma's stroke takes no width from autolayout, and the inset shadow matches that.
 *
 * The ring is not on this surface itself: an element's own inset shadow paints beneath its
 * children, so a child's fill along the edge would cover it. `PopoverAnatomy`
 * draws it as its last, absolutely positioned layer (`SURFACE_EDGE_CLASSNAME`), above the content.
 * The surface carries no `position` class: utilities here ship `!important`, so `relative` beat
 * Floating UI's inline `position: fixed`. Inside a modal `<dialog>` (no top layer to rescue it) the
 * sheet then rendered off-screen and focusing it scrolled the dialog sideways. The caller's
 * position (the sheet's inline `fixed`, the Gallery's `relative`) is that layer's containing block.
 *
 * `box-border` is load-bearing, not noise: this package builds Tailwind with `preflight: false`, so
 * without it `box-sizing` falls back to `content-box` and a 448px max-width renders 450.
 *
 * Positioning (`z-index`, the floating transform, the top-layer props) deliberately stays with the
 * caller, so the Gallery story can render the same surface statically in a grid.
 */
export const POPOVER_SURFACE_CLASSNAME =
    'ui:box-border ui:flex ui:flex-col ui:overflow-hidden ui:rounded-lg ui:bg-white ui:text-delta-700 ui:outline-none ui:shadow-[0px_4px_40px_0px_#22213366]'

const SURFACE_EDGE_CLASSNAME =
    'ui:pointer-events-none ui:absolute ui:inset-0 ui:rounded-[inherit] ui:shadow-[inset_0_0_0_1px_var(--colors-delta-300)]'

export interface PopoverAnatomyProps {
    dataTest: string
    title?: ReactNode
    titleId?: string
    children: ReactNode
    /** Left slot of the Figma "Reset filter" row — the "View results (3)" affordance. */
    viewResultsAction?: ReactNode
    /** Right slot of the Figma "Reset filter" row. */
    resetAction?: ReactNode
    /** The Figma "Actions" row — a single right-aligned outlined button. */
    footerActions?: ReactNode
    closeLabel: string
    onClose: () => void
}

/**
 * Everything inside the popover surface: the content row (title + body + close column) and the two
 * optional footer rows. Split out of `PopoverSheet` so the Gallery story can render every
 * Title × Reset filter × Actions combination side by side — a real popover is portalled, anchored
 * and mutually exclusive, so the variants can never be seen together through the live component.
 *
 * Not exported from the package barrel: this is an implementation detail, not public API.
 */
export const PopoverAnatomy = ({
    dataTest,
    title,
    titleId,
    children,
    viewResultsAction,
    resetAction,
    footerActions,
    closeLabel,
    onClose,
}: PopoverAnatomyProps): JSX.Element => {
    return (
        <>
            {/* Figma (node 44495:205923): the title row holds the Close at its right end, 4px from the
            top and right edges like the footer buttons; without a title the Close takes a 48px column
            beside the body. The body keeps 16px on both sides, so at the 448px max-width a From / To
            date-picker pair (200 + 16 + 200) fits. The scrollbar sits at the body's right edge, below
            the title and left of an untitled Close, never under it.

            The Close is drawn over the space the title row and the body row leave for it, but stays
            LAST in the DOM — after the footer rows too — so `action` still opens on the first body
            control, and Tab walks body, footer, then Close. `min-h-0` lets the body shrink and scroll. */}
            <div className='ui:flex ui:min-h-0 ui:flex-1 ui:flex-col'>
                {title && (
                    <div
                        id={titleId}
                        className='ui:text-delta-800 ui:shrink-0 ui:truncate ui:py-1 ui:pr-[52px] ui:pl-4 ui:text-lg ui:leading-10 ui:font-semibold'
                    >
                        {title}
                    </div>
                )}
                <div className='ui:flex ui:min-h-0 ui:flex-1'>
                    <div className='ui:flex ui:min-h-0 ui:min-w-0 ui:flex-1 ui:flex-col ui:gap-4 ui:overflow-y-auto ui:px-4 ui:py-2'>
                        {children}
                    </div>
                    {!title && <div aria-hidden className='ui:w-12 ui:shrink-0' />}
                </div>
            </div>
            {(viewResultsAction ?? resetAction) && (
                // Figma draws this row as `justify-between` with "View results (3)" left and the reset
                // button right. With only the reset button the row has to fall back to right-alignment,
                // which `justify-between` alone would not do.
                <div
                    className={cn(
                        'ui:flex ui:shrink-0 ui:items-start ui:p-1',
                        viewResultsAction ? 'ui:justify-between' : 'ui:justify-end',
                        // Narrower than a phone: the reset button wraps onto its own line, still on the
                        // right, instead of being pushed off screen.
                        'ui:max-xs:flex-wrap ui:max-xs:gap-y-2 ui:max-xs:[&>:last-child]:ml-auto',
                    )}
                >
                    {viewResultsAction}
                    {resetAction}
                </div>
            )}
            {footerActions && (
                <div
                    className={cn(
                        'ui:flex ui:shrink-0 ui:flex-col ui:items-end ui:p-3',
                        (viewResultsAction ?? resetAction) && 'ui:max-xs:pt-1',
                    )}
                >
                    {footerActions}
                </div>
            )}
            {/* After the footer rows, so Tab reaches it last: body, footer, then Close. Positioned on the
                surface (its caller's position). */}
            <div className='ui:absolute ui:top-1 ui:right-1'>
                <StyledButton
                    dataTest={`${dataTest}-close`}
                    variant='textGray'
                    type='button'
                    aria-label={closeLabel}
                    onClick={onClose}
                    startIcon={<CloseIcon width={24} height={24} />}
                />
            </div>
            <span aria-hidden data-test={`${dataTest}-edge`} className={SURFACE_EDGE_CLASSNAME} />
        </>
    )
}
