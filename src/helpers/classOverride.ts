/**
 * Reliable consumer overrides for hardcoded layout defaults, WITHOUT tailwind-merge.
 *
 * `cn` is plain clsx (tailwind-merge was deliberately dropped in Phase 0), so it only concatenates —
 * it does not dedupe conflicting utilities. When a component hardcodes a default like `px-4` and a
 * consumer passes `className='px-0'`, BOTH land in the class list and Tailwind emits them in its own
 * fixed order (not DOM order), so the consumer's class does not reliably win. The curated-library fix
 * is per-component: DROP the hardcoded default for an axis when the consumer already sets that axis.
 *
 * Usage — gate each hardcoded default by the axis it occupies:
 *   cn('base', !consumerOverrides(className, 'padding-x') && 'px-4', className)
 *
 * The same goes for an inline-style default, which beats a non-important consumer class outright:
 *   style={{ ...(consumerOverrides(className, 'height') ? {} : { height: 40 }) }}
 *
 * See the `ui-core-mui-free-migration` skill ("consumer className can't override a component default").
 */

/** The layout axes a component default can occupy and a consumer can legitimately override. */
export type ClassAxis =
    | 'padding'
    | 'padding-x'
    | 'padding-y'
    | 'padding-top'
    | 'padding-bottom'
    | 'padding-left'
    | 'padding-right'
    | 'margin'
    | 'width'
    | 'max-width'
    | 'height'
    | 'display'
    | 'position'
    | 'gap'
    | 'overflow'
    | 'z-index'
    | 'text-color'
    | 'background'
    | 'hover-background'

// `text-*` and `bg-*` are overloaded; whatever is not listed here is a colour.
const TEXT_NOT_COLOUR = [
    // font size, also with a line height (`text-sm/6`); alignment; text overflow; wrapping; shadow
    /^text-(?:(?:xs|sm|base|lg|[2-9]?xl)(?:\/.+)?|left|center|right|justify|start|end)$/,
    /^text-(?:ellipsis|clip|wrap|nowrap|balance|pretty|shadow(?:-.+)?)$/,
    // an arbitrary length is a size (`text-[14px]`, `text-[length:…]`, `text-[calc(…)]`); `text-[var(--x)]`
    // stays a colour, as Tailwind reads it
    /^text-(?:\[(?:length:|\.?\d|calc\(|clamp\(|min\(|max\()|\(length:)/,
]
const BG_NOT_COLOUR = [
    // size, position, repeat, attachment, `bg-none`
    /^bg-(?:cover|contain|auto|center|top|bottom|left|right|(?:left|right)-(?:top|bottom)|(?:top|bottom)-(?:left|right))$/,
    /^bg-(?:no-repeat|repeat(?:-.+)?|fixed|local|scroll|none)$/,
    // gradients (v3 `bg-gradient-to-*`, v4 `bg-linear-*` / `bg-radial` / `bg-conic`), clip, origin, blend, v3 opacity
    /^bg-(?:gradient|linear|radial|conic|clip|origin|blend|opacity|size|position)(?:-|$)/,
    // an arbitrary image, length, size or position
    /^bg-(?:\[(?:url\(|image:|length:|size:|position:|(?:repeating-)?(?:linear|radial|conic)-gradient\()|\((?:image|length|size|position):)/,
]

const isTextColour = (utility: string): boolean =>
    utility.startsWith('text-') && !TEXT_NOT_COLOUR.some((pattern) => pattern.test(utility))
const isBackgroundColour = (utility: string): boolean =>
    utility.startsWith('bg-') && !BG_NOT_COLOUR.some((pattern) => pattern.test(utility))

// Each matcher reads one utility with its `ui:` prefix and `!` marker removed (see `utilityOf`). The
// patterns are anchored, so a variant (`hover:`, `md:`, `aria-disabled:`, `[&>svg]:`) never matches a
// base axis: a base default is gated only by a base consumer class, a `hover:` default only by a
// `hover:` one. `padding-x` also matches the `p-` shorthand (it sets horizontal padding too); likewise
// `padding-y` and the per-side axes. `size-*` sets both width and height.
const AXIS_MATCHER: Record<ClassAxis, (utility: string) => boolean> = {
    padding: (u) => /^p[xytrblse]?-/.test(u), // any padding utility (p / px / py / pt / pr / pb / pl / ps / pe)
    'padding-x': (u) => /^p[xlrse]?-/.test(u), // horizontal-affecting only (p / px / pl / pr / ps / pe)
    'padding-y': (u) => /^p[ytb]?-/.test(u), // vertical-affecting only (p / py / pt / pb)
    'padding-top': (u) => /^p[yt]?-/.test(u),
    'padding-bottom': (u) => /^p[yb]?-/.test(u),
    'padding-left': (u) => /^p[xls]?-/.test(u), // `ps` is the left side in a left-to-right page
    'padding-right': (u) => /^p[xre]?-/.test(u),
    margin: (u) => /^-?m[xytrblse]?-/.test(u), // any margin utility (allows the negative `-m…` prefix)
    width: (u) => /^(?:w|size)-/.test(u),
    'max-width': (u) => u.startsWith('max-w-'),
    height: (u) => /^(?:h|size)-/.test(u),
    display: (u) =>
        /^(?:block|inline-block|inline-flex|inline-grid|inline|flex|grid|flow-root|contents|hidden|table)$/.test(u),
    position: (u) => /^(?:static|fixed|absolute|relative|sticky)$/.test(u),
    gap: (u) => u.startsWith('gap-'), // incl. gap-x- / gap-y-
    overflow: (u) => u.startsWith('overflow-') && u !== 'overflow-ellipsis', // v3 `overflow-ellipsis` is text-overflow
    'z-index': (u) => /^-?z-/.test(u),
    'text-color': isTextColour,
    background: isBackgroundColour,
    'hover-background': (u) => u.startsWith('hover:') && isBackgroundColour(u.slice('hover:'.length).replace(/^!/, '')),
}

// The optional `ui:` (ASMA-9277) covers ui-core components that pass their own classes to another
// ui-core component; an app's classes are unprefixed. `!` is the important marker, leading (v3) or
// trailing (v4).
const utilityOf = (token: string): string => token.replace(/^(?:ui:)?!?/, '').replace(/!$/, '')

/**
 * True when `className` already sets a utility on `axis` — so the component should omit its own
 * hardcoded default for that axis and let the consumer's class take effect.
 */
export const consumerOverrides = (className: string | undefined, axis: ClassAxis): boolean =>
    !!className && className.split(/\s+/).some((token) => AXIS_MATCHER[axis](utilityOf(token)))
