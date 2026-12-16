import { type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react'
import clsx from 'clsx'
import { resolveSx } from 'src/helpers/sx'

type StyledBadgeSize = 'medium' | 'small'

/** Figma's `Parent` axis. It sets the dot's size and fill together, which is why it is not a colour. */
type StyledBadgePurpose = 'notification' | 'unread' | 'filter'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#15181-43817
 * Figma "Badge". Notification count = 20px lime pill with a 1px ring and Helper-Semibold 14/20;
 * `dot` = 12px lime circle with a stronger 2px ring. Both rings are stroked on the inside, as
 * Figma draws them, so they cost no layout space: a count is its label plus 6px either side and
 * nothing more. Other colors and `small` are legacy app extensions with no matching Figma
 * notification variant.
 *
 * Pass children to decorate them — the badge anchors to their corner. Pass none and the badge,
 * count or dot, becomes a flow element (for the dot, Figma `Size=Dot`, node 44267-214524), for a
 * table cell or a marker in a row, and `className` then applies to the badge's own root so the
 * caller can place it.
 *
 * `purpose` selects Figma's `Parent`: the default notification dot, the 8px solid primary dot
 * that marks something unread, or the filter count pill (gama-500 fill, white 14/20 semibold
 * number, no ring).
 */
interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
    /** @figmaProp Badge content (the number/label) */
    badgeContent?: ReactNode
    /** @figmaProp Type/colour = primary→notification badge | others = legacy app extensions */
    color?: string
    /** @deprecated Notification badges always cap at 99. */
    max?: number
    /** @deprecated A zero notification count is always omitted. */
    showZero?: boolean
    /**
     * @figmaProp Size = dot→"Dot" (12px) | standard→"Default" count badge
     * With no children the badge renders in normal flow rather than anchored to a corner.
     */
    variant?: 'standard' | 'dot'
    /**
     * @figmaProp Parent = notification→the lime ringed dot | unread→8px solid primary dot | filter→
     * the gama-500 count pill (or 8px dot when `variant='dot'`). `unread` and `filter` dots are the
     * same mark in Figma and differ only in meaning.
     */
    purpose?: StyledBadgePurpose
    /** Polite live-update text. Keep this contextual and include the real, uncapped count. */
    statusMessage?: string
    invisible?: boolean
    anchorOrigin?: { vertical: 'top' | 'bottom'; horizontal: 'left' | 'right' }
    overlap?: 'rectangular' | 'circular'
    component?: ElementType
    classes?: Record<string, string>
    slots?: Record<string, unknown>
    slotProps?: { badge?: { className?: string; style?: CSSProperties } }
    sx?: unknown
}

type StyledBadgeProps = BadgeProps & {
    dataTest: string
    size?: StyledBadgeSize
}

// Figma notification styling is the primary default. Other palettes are legacy app extensions.
const COLOR_STYLE: Record<string, CSSProperties> = {
    primary: {
        backgroundColor: 'var(--colors-badge-background)',
        color: 'var(--colors-badge-label)',
    },
    default: { backgroundColor: 'var(--colors-delta-200)', color: 'var(--colors-delta-800)' },
    secondary: { backgroundColor: 'var(--colors-delta-600)', color: '#fff' },
    error: { backgroundColor: 'var(--colors-error-100)', color: 'var(--colors-error-600)' },
    info: { backgroundColor: 'var(--colors-info-500)', color: '#fff' },
    success: { backgroundColor: 'var(--colors-success-700)', color: '#fff' },
    warning: { backgroundColor: 'var(--colors-warning-700)', color: '#fff' },
}

// Rectangular anchor placement (MUI default). vertical-horizontal → position + translate + origin.
// Nested rather than `${vertical}-${horizontal}`: the eslint rule
// `better-tailwindcss/no-concatenated-classes` rejects dynamic class construction, and v4's
// scanner can only see literal class names.
const ANCHOR_CLASS = {
    top: {
        right: 'ui:top-0 ui:right-0 ui:translate-x-1/2 ui:-translate-y-1/2 ui:origin-[100%_0%]',
        left: 'ui:top-0 ui:left-0 ui:-translate-x-1/2 ui:-translate-y-1/2 ui:origin-[0%_0%]',
    },
    bottom: {
        right: 'ui:bottom-0 ui:right-0 ui:translate-x-1/2 ui:translate-y-1/2 ui:origin-[100%_100%]',
        left: 'ui:bottom-0 ui:left-0 ui:-translate-x-1/2 ui:translate-y-1/2 ui:origin-[0%_100%]',
    },
} as const

const SX_BADGE_SLOT = '& .MuiBadge-badge'

/**
 * Native, MUI-free reimplementation of the previous `Badge` passthrough. Reproduces MUI v9 badge
 * metrics/positioning via Tailwind, this library's custom `primary` green, and the `small` size.
 * The established styling API `sx={{ '& .MuiBadge-badge': {...} }}` is preserved by extracting that
 * slot and applying `resolveSx` to the badge span (DEC-007 slot-sx). Signature unchanged (DEC-003).
 */
export const StyledBadge = ({
    color = 'primary',
    dataTest,
    size = 'medium',
    badgeContent,
    max: _max,
    showZero: _showZero,
    variant = 'standard',
    purpose = 'notification',
    statusMessage,
    invisible,
    anchorOrigin,
    children,
    className,
    sx,
    // MUI-only props dropped so they never reach the DOM span (kept in the type for signature parity).
    overlap: _overlap,
    classes: _classes,
    slots: _slots,
    slotProps,
    component: _component,
    tabIndex: _tabIndex,
    'aria-label': ariaLabel,
    ...props
}: StyledBadgeProps): JSX.Element => {
    const count = typeof badgeContent === 'number' ? badgeContent : undefined

    const sxObject = (sx && typeof sx === 'object' && !Array.isArray(sx) ? sx : {}) as Record<string, unknown>
    const badgeSlotStyle: CSSProperties = resolveSx(sxObject[SX_BADGE_SLOT])
    const rootStyle: CSSProperties = resolveSx(
        Object.fromEntries(Object.entries(sxObject).filter(([key]) => key !== SX_BADGE_SLOT)),
    )

    const isDot = variant === 'dot'
    /**
     * Figma `Parent=Unread` and `Parent=Filter` are one mark drawn two ways in meaning only: an 8px
     * solid `gama/500-primary` circle, with no ring. The ring belongs to `Parent=Notification`,
     * where the lime fill needs the contrast to survive sitting over a busy icon.
     */
    const isAccentDot = isDot && purpose !== 'notification'
    const isFilterCount = !isDot && purpose === 'filter'
    /**
     * A badge with no host to decorate is a legitimate use, not a mistake: Figma's "Size=Dot" is a
     * 12px circle in its own right, and a count pill is just as often anchored to a container the
     * caller positions itself. Anchoring either one anyway would collapse the root to 0x0 and let
     * the badge paint over whatever sits beside it, so the hostless form stays in normal flow.
     */
    const isStandalone = children === undefined
    const isZeroHidden =
        !isDot && (badgeContent === 0 || badgeContent === undefined || badgeContent === null)
    const hidden = !!invisible || isZeroHidden

    const displayContent: ReactNode = isDot
        ? null
        : typeof badgeContent === 'number' && badgeContent > 99
          ? '99+'
          : badgeContent
    const isSingleDigitCount = typeof badgeContent === 'number' && badgeContent > 0 && badgeContent < 10
    const isFilterTwoDigitCount =
        isFilterCount && typeof badgeContent === 'number' && badgeContent >= 10 && badgeContent <= 99
    const isFilterCappedCount = isFilterCount && typeof badgeContent === 'number' && badgeContent > 99

    const vertical = anchorOrigin?.vertical ?? 'top'
    const horizontal = anchorOrigin?.horizontal ?? 'right'
    /**
     * Figma strokes the ring on the inside, so it costs no layout space. A CSS border does, and
     * that 2px widened a two-digit count to 30px against Figma's 28px and left a one-digit count
     * 6px of content box for an 8px digit. An inset shadow paints the same ring for free.
     */
    const primaryRingStyle: CSSProperties =
        color === 'primary' && !isAccentDot && !isFilterCount
            ? {
                  boxShadow: isDot
                      ? 'inset 0 0 0 var(--border-badge-dot) var(--colors-badge-border-dot)'
                      : 'inset 0 0 0 var(--border-badge-count) var(--colors-badge-border-count)',
              }
            : {}
    const badgeColorStyle: CSSProperties = isFilterCount
        ? { backgroundColor: 'var(--colors-gama-500)', color: '#ffffff' }
        : (COLOR_STYLE[color] ?? COLOR_STYLE['default'] ?? {})

    /**
     * An anchored badge is decoration: the host it wraps already announces the state. A hostless
     * badge has no such host, so when the caller names it we expose that name instead of leaving the
     * state carried by colour alone (WCAG 2.2 AA 1.4.1). A bare `aria-label` on a span is not
     * reliably surfaced, so it needs a role to land on. A hidden badge renders no shape at all, so
     * it keeps neither role nor name — a named image that cannot be seen misleads.
     */
    const standaloneRole = isStandalone && !hidden && ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : {}
    const anchoredLabel = !isStandalone && ariaLabel ? { 'aria-label': ariaLabel } : {}

    /**
     * `className` styles the badge itself, which for an anchored badge is the inner span. A hostless
     * badge has no host, so there the badge *is* the outer element and the class belongs on the root
     * — otherwise positioning it would place it inside its own box. `relative` goes with it, since it
     * exists only to anchor an absolutely positioned badge and would fight a caller's `absolute` for
     * an unpredictable win on stylesheet order.
     */
    const rootClassName = isStandalone
        ? clsx('ui:inline-flex ui:shrink-0 ui:align-middle', isFilterCount && 'ui:pointer-events-none', className)
        : clsx('ui:relative ui:inline-flex ui:shrink-0 ui:align-middle', isFilterCount && 'ui:pointer-events-none')

    return (
        <span
            className={rootClassName}
            data-testid={dataTest}
            style={rootStyle}
            {...anchoredLabel}
            {...standaloneRole}
            {...props}
        >
            {children}
            {!hidden && (
                <span
                    aria-hidden='true'
                    className={clsx(
                        'ui:font-roboto ui:box-border ui:flex ui:items-center ui:justify-center ui:font-semibold ui:whitespace-nowrap',
                        !isStandalone && 'ui:absolute ui:z-1',
                        !isStandalone && ANCHOR_CLASS[vertical][horizontal],
                        isAccentDot
                            ? 'ui:size-[8px] ui:min-w-[8px] ui:rounded-full ui:p-0'
                            : isDot
                              ? 'ui:size-[12px] ui:min-w-[12px] ui:rounded-full ui:p-0'
                              : size === 'small' && !isFilterCount
                                ? 'ui:h-[16px] ui:w-max ui:min-w-[16px] ui:rounded-[20px] ui:px-[4px] ui:text-[0.75rem]'
                                : 'ui:h-[20px] ui:min-w-[20px] ui:rounded-[20px] ui:px-[6px] ui:text-sm ui:leading-5',
                        // One digit measures 8.05px, so padding alone leaves the pill 20.05px wide.
                        // Pinning it keeps Figma's exact 20px circle rather than a hair of an oval.
                        !isDot && (size === 'medium' || isFilterCount) && isSingleDigitCount && 'ui:w-[20px]',
                        isFilterTwoDigitCount && 'ui:w-[28px]',
                        isFilterCappedCount && 'ui:w-[36px]',
                        !isStandalone && className,
                        slotProps?.badge?.className,
                    )}
                    style={{
                        ...badgeColorStyle,
                        ...(isAccentDot ? { backgroundColor: 'var(--colors-gama-500)' } : {}),
                        ...primaryRingStyle,
                        ...badgeSlotStyle,
                        ...slotProps?.badge?.style,
                    }}
                >
                    {displayContent}
                </span>
            )}
            {/* Keep contextual status text in the accessibility tree from first render; subsequent
                changes are announced politely. A hidden badge must not contribute stale status.
                Filter counts are decorative — the trigger owns the count in its accessible name. */}
            {!isFilterCount && (
                <span aria-atomic='true' aria-live='polite' className='ui:sr-only' role='status'>
                    {hidden || count === undefined ? '' : (statusMessage ?? '')}
                </span>
            )}
        </span>
    )
}
