import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import {
    autoUpdate,
    flip,
    FloatingPortal,
    offset,
    shift,
    size,
    useDismiss,
    useFloating,
    useInteractions,
    useMergeRefs,
    type Placement,
} from '@floating-ui/react'
import { cn } from 'src/helpers/cn'
import { tabbableWithin } from 'src/helpers/focusable'
import { resolveSx } from 'src/helpers/sx'
import { OverlayBackOwnerContext, useBackCloses } from 'src/hooks/useBackCloses.hook'
import {
    getOpenModalDialogAncestor,
    shouldUsePopoverTopLayer,
    TOP_LAYER_PROPS,
    TOP_LAYER_RESET_STYLE,
    useTopLayerRef,
} from 'src/hooks/useTopLayer.hook'

export interface PopoverOrigin {
    vertical: 'top' | 'center' | 'bottom' | number
    horizontal: 'left' | 'center' | 'right' | number
}

export type PopoverCloseReason = 'backdropClick' | 'escapeKeyDown' | 'tabKeyDown'

export interface StyledPopoverProps {
    open: boolean
    /**
     * Splice the panel into the tab sequence right after the anchor: Tab on the anchor steps into the
     * panel's first control, and Shift+Tab out of that control retraces to the anchor. On by
     * default because a popover's controls must be reachable by keyboard. Opt out only when its
     * trigger owns keyboard navigation (select, country picker, date/time picker).
     */
    tabIntoContent?: boolean
    anchorEl?: Element | null
    onClose?: (event: object, reason?: PopoverCloseReason) => void
    anchorOrigin?: PopoverOrigin
    transformOrigin?: PopoverOrigin
    id?: string
    className?: string
    sx?: unknown
    slotProps?: { paper?: { className?: string; sx?: unknown; style?: React.CSSProperties } }
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void
    children?: ReactNode
    /**
     * MUI `keepMounted` parity: after the first open, keep children in the React tree while closed
     * (hidden). Needed when a menu item owns a dialog — without this, closing the menu unmounts the
     * dialog in the same tick it opens.
     */
    keepMounted?: boolean
    /** Set `false` when a wrapper already owns the Back-close registration. */
    registerBackClose?: boolean
    /**
     * MUI `disableEscapeKeyDown` parity: Escape neither closes the popover nor is stopped by it, so a widget inside that
     * owns Escape for the moment hears it. The column settings menu sets it while a column is lifted, when Escape
     * cancels the move (ASMA-8875).
     */
    disableEscapeKeyDown?: boolean
}

const DEFAULT_ANCHOR: PopoverOrigin = { vertical: 'bottom', horizontal: 'left' }
const DEFAULT_TRANSFORM: PopoverOrigin = { vertical: 'top', horizontal: 'left' }

/**
 * The gap between the anchor and the paper, on whichever side the paper lands (Figma: 8px).
 *
 * All of it is the Floating UI offset. It used to be `offset(4)` plus a `my-1` margin on the paper, which adds up
 * to 8px below the anchor but cancels out above it — the top margin pushes an upward paper back down onto its
 * anchor, so every popover opened above its trigger sat flush on it (ASMA-9687). A caller's `className` also
 * replaced that margin, leaving its popover 4px off instead of 8.
 */
const POPOVER_ANCHOR_GAP = 8

const warnedAnchors = new WeakSet<Element>()

const warnMissingAnchorOpenState = (anchorEl: Element | null): void => {
    if (!import.meta.env.DEV || !anchorEl) return
    if (!anchorEl.matches('button, [role="button"]')) return
    const role = anchorEl.getAttribute('role')
    const popup = anchorEl.getAttribute('aria-haspopup')
    if (role?.toLowerCase() === 'combobox' || popup?.toLowerCase() === 'listbox') return
    const hasExpanded = anchorEl.hasAttribute('aria-expanded')
    const hasPopup = popup !== null && popup.toLowerCase() !== 'false'
    const hasPopoverTrigger = anchorEl.hasAttribute('data-popover-trigger')
    if (hasExpanded && (hasPopup || hasPopoverTrigger)) return
    if (warnedAnchors.has(anchorEl)) return
    warnedAnchors.add(anchorEl)
    if (!hasExpanded) {
        console.warn(
            '[asma-ui-core/StyledPopover] The trigger of an open menu or popover is missing aria-expanded. ' +
                'Set aria-haspopup and aria-expanded={open} on the trigger button so it shows the open state ' +
                'and screen readers announce it (pattern-open-state.md).',
        )
        return
    }
    console.warn(
        '[asma-ui-core/StyledPopover] The trigger of an open menu or popover has aria-expanded but no ' +
            'non-false aria-haspopup or data-popover-trigger, so the open look will not show. ' +
            'Add aria-haspopup on the trigger button (pattern-open-state.md).',
    )
}

// The viewport cap is a `max-height`, so it bounds the paper's border box only when the paper is
// border-box. Preflight is off, so the default paper is content-box: its own vertical padding and
// borders still add to the rendered height and must come out of the available space.
const verticalBoxExtras = (element: HTMLElement): number => {
    const style = getComputedStyle(element)
    if (style.boxSizing === 'border-box') return 0
    return (
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        parseFloat(style.borderTopWidth) +
        parseFloat(style.borderBottomWidth)
    )
}

// Map MUI's anchor/transform origins to a Floating UI placement. The transform origin (the
// popover's own edge placed at the anchor point) determines the side — inverted, since a popover
// whose *bottom* meets the anchor sits *above* it — and the anchor's horizontal gives alignment.
// ponytail: covers the paired-origin conventions in use (below/above + start/center/end); numeric
// pixel origins fall back to the anchor's vertical. Full pixel-offset parity is the upgrade path.
const toPlacement = (anchor: PopoverOrigin, transform: PopoverOrigin): Placement => {
    const side =
        transform.vertical === 'bottom'
            ? 'top'
            : transform.vertical === 'top'
              ? 'bottom'
              : anchor.vertical === 'top'
                ? 'top'
                : 'bottom'
    const align = anchor.horizontal === 'left' ? '-start' : anchor.horizontal === 'right' ? '-end' : ''
    return `${side}${align}`
}

/**
 * @figmaNode none — no standalone Figma component
 * Anchored-overlay **primitive** (replaces MUI `Popover`); the Figma DS has no "Popover" component,
 * so the base paper uses the DS floating-surface defaults: white, radius **4** (Figma `menus`/
 * `text-field` radius token), and the **Float** elevation (drop-shadow `0 1 12 rgba(0,0,0,.15)`).
 * Styled consumers override the paper — `StyledMenu` adds the delta-300 border + Menus shadow
 * (`0 2 4 rgba(34,33,51,.15)`), the date-picker calendar keeps this base. Body-portalled instances
 * join the browser **top layer** (see `useTopLayerRef`); when the anchor is inside a modal
 * `<dialog>`, we portal into that dialog and skip the Popover API (mobile Safari nested top-layer
 * bug — see `shouldUsePopoverTopLayer`).
 *
 * Positions against `anchorEl`, flips/shifts on collision, portalled, closes on outside-press/escape
 * mapping to MUI's `onClose(event, reason)`. `anchorOrigin`/`transformOrigin`/`slotProps.paper`
 * preserved (DEC-003). TASK-302.
 */
export const StyledPopover = ({
    open,
    anchorEl,
    onClose,
    anchorOrigin = DEFAULT_ANCHOR,
    transformOrigin = DEFAULT_TRANSFORM,
    id,
    className,
    sx,
    slotProps,
    onClick,
    children,
    keepMounted = false,
    tabIntoContent = true,
    registerBackClose = true,
    disableEscapeKeyDown = false,
}: StyledPopoverProps): JSX.Element | null => {
    const placement = useMemo(
        () => toPlacement(anchorOrigin, transformOrigin),
        [anchorOrigin, transformOrigin],
    )

    const [hasOpened, setHasOpened] = useState(open)
    const tabbingRef = useRef(false)
    const [maxHeightPx, setMaxHeightPx] = useState<number>()
    if (open && !hasOpened) setHasOpened(true)
    const shouldMount = open || (keepMounted && hasOpened)
    const anchoredPortalRoot = getOpenModalDialogAncestor(anchorEl)
    const [portalRoot, setPortalRoot] = useState(anchoredPortalRoot)
    // Retain the last root while a keepMounted popover closes. Its anchor is cleared in the same
    // click that can open a child dialog; changing FloatingPortal's root would unmount that dialog.
    if (anchorEl && portalRoot !== anchoredPortalRoot) setPortalRoot(anchoredPortalRoot)

    const { refs, floatingStyles, context } = useFloating({
        open,
        placement,
        strategy: 'fixed',
        whileElementsMounted: autoUpdate,
        elements: { reference: anchorEl ?? undefined },
        middleware: [
            offset(POPOVER_ANCHOR_GAP),
            flip({ padding: 8 }),
            shift({ padding: 8 }),
            // MUI Popover parity: the paper never outgrows the viewport, it scrolls instead. The
            // cap is a content-box height, so leave out the paper's own vertical padding/borders.
            size({
                padding: 8,
                apply: ({ availableHeight, elements }) =>
                    setMaxHeightPx(Math.max(0, availableHeight - verticalBoxExtras(elements.floating))),
            }),
        ],
        onOpenChange: (next, event, reason) => {
            if (!next) onClose?.(event ?? {}, reason === 'escape-key' ? 'escapeKeyDown' : 'backdropClick')
        },
    })

    // Ignore presses on the anchor — external triggers (bindTrigger / ClickAway) open on the same
    // tap that useDismiss would otherwise treat as outside-press, which races closed on touch devices.
    const dismiss = useDismiss(context, {
        outsidePress: (event) => {
            const target = event.target
            if (anchorEl instanceof Element && target instanceof Node && anchorEl.contains(target)) return false
            return true
        },
        // Floating UI stops an Escape it handles from propagating, so a disabled Escape is not handled at all.
        escapeKey: !disableEscapeKeyDown,
    })
    const { getFloatingProps } = useInteractions([dismiss])

    useEffect(() => {
        if (open) warnMissingAnchorOpenState(anchorEl ?? null)
    }, [open, anchorEl])

    // Back is Escape (BACK-3): while Escape is disabled, Back refuses too, instead of closing.
    useBackCloses({
        active: open && registerBackClose,
        requestClose: (event) =>
            onClose && !disableEscapeKeyDown ? onClose(event ?? new Event('overlayBack'), 'escapeKeyDown') : false,
        ownerRef: refs.floating,
    })

    // Body portal → Popover API top layer. Inside a modal dialog → portal in + z-index only.
    const usePopoverLayer = shouldUsePopoverTopLayer(portalRoot)
    const floatingRef = useMergeRefs([useTopLayerRef(refs.setFloating, usePopoverLayer)])

    useEffect(() => {
        if (!open) return
        const opener = anchorEl instanceof HTMLElement ? anchorEl : null
        // Read the panel lazily: FloatingPortal mounts its children a render later, so the ref is
        // still empty on this effect's first pass.
        const panelHasFocus = (): boolean => refs.floating.current?.contains(document.activeElement) ?? false
        let focusWasInside = panelHasFocus()
        const trackFocus = (): void => {
            focusWasInside = panelHasFocus()
        }
        document.addEventListener('focusin', trackFocus)

        return () => {
            document.removeEventListener('focusin', trackFocus)
            const activeElement = document.activeElement
            const focusIsLoose = !activeElement || activeElement === document.body || panelHasFocus()
            if (focusWasInside && focusIsLoose && opener?.isConnected) opener.focus({ preventScroll: true })
        }
    }, [open, anchorEl, refs.floating])

    useEffect(() => {
        if (!open) return

        const handleKeyDown = (event: KeyboardEvent): void => {
            tabbingRef.current = event.key === 'Tab'
            if (!tabIntoContent || !tabbingRef.current || event.shiftKey || event.defaultPrevented) return
            // Tab on the anchor steps INTO the panel. It is portalled to <body>, so document order
            // skips it and its controls are unreachable by keyboard without this (2.1.1).
            const panel = refs.floating.current
            if (!panel || !(anchorEl instanceof Element) || !anchorEl.contains(document.activeElement)) return
            const [first] = tabbableWithin(panel)
            // Nothing to land on — an empty or still-loading panel. Swallowing Tab there would trap
            // the keyboard (2.1.2); the focus branch below closes on the way past instead.
            if (!first) return
            event.preventDefault()
            first.focus({ preventScroll: true })
            tabbingRef.current = false
        }
        const handleFocusIn = (event: FocusEvent): void => {
            const target = event.target
            const stayedInside =
                target instanceof Node &&
                ((refs.floating.current?.contains(target) ?? false) ||
                    (anchorEl instanceof Element && anchorEl.contains(target)))
            if (tabbingRef.current && !stayedInside) onClose?.(event, 'tabKeyDown')
            tabbingRef.current = false
        }

        document.addEventListener('keydown', handleKeyDown, true)
        document.addEventListener('focusin', handleFocusIn)
        return () => {
            document.removeEventListener('keydown', handleKeyDown, true)
            document.removeEventListener('focusin', handleFocusIn)
        }
    }, [open, anchorEl, onClose, refs.floating, tabIntoContent])

    // Tab at either end of the panel leaves it, and where it lands has to be worked out here: the
    // panel joins the browser top layer, where sequential navigation is scoped to the popover, so
    // letting the keystroke run wraps to the start of the document instead of carrying on past the
    // anchor. It is blocked, and the destination read off the anchor's own place in the document —
    // the panel excluded, being the thing left behind.
    const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
        if (event.key !== 'Tab' || event.defaultPrevented || !(anchorEl instanceof HTMLElement)) return
        const panel = event.currentTarget
        const focusable = tabbableWithin(panel)
        const index = focusable.indexOf(document.activeElement as HTMLElement)
        // Only the two ends leave; in between, Tab is ordinary movement between the panel's controls.
        if (index === -1 || (event.shiftKey ? index !== 0 : index !== focusable.length - 1)) return
        event.preventDefault()
        const outside = tabbableWithin(document).filter((element) => !panel.contains(element))
        const neighbour = outside[outside.indexOf(anchorEl) + (event.shiftKey ? -1 : 1)]
        // Backwards out of a panel the user tabbed *into*, the anchor is itself the destination —
        // that is the step being retraced. It is also the fallback when the anchor has no neighbour
        // on that side at all, so leaving the panel never strands focus on <body> (2.4.3).
        const destination = (tabIntoContent && event.shiftKey ? undefined : neighbour) ?? anchorEl
        // Move first, close second: closing hands focus back to the anchor when the panel that is
        // going away still owned it, which would undo this.
        // The explicit handoff below also emits focusin. It is already closing through this path,
        // so keep the document-level watcher from reporting the same Tab a second time.
        tabbingRef.current = false
        destination.focus({ preventScroll: true })
        onClose?.(event, 'tabKeyDown')
    }

    // Floating UI only merges this callback into its returned event prop; it does not invoke it while rendering.
    // eslint-disable-next-line react-hooks/refs
    const floatingProps = open ? getFloatingProps({ onClick, onKeyDown: handlePanelKeyDown }) : {}

    // keepMounted leaves the node in the DOM across open/close — re-assert popover show/hide each flip
    // (useTopLayerRef only runs on attach, which doesn't re-fire when we stay mounted).
    useEffect(() => {
        if (!shouldMount || !usePopoverLayer) return
        const node = refs.floating.current
        if (!node || typeof node.showPopover !== 'function') return
        try {
            if (open && !node.matches(':popover-open')) node.showPopover()
            if (!open && node.matches(':popover-open')) node.hidePopover()
        } catch {
            // Popover API unavailable / element not eligible.
        }
    }, [open, shouldMount, usePopoverLayer, refs.floating])

    if (!shouldMount) return null

    return (
        <FloatingPortal root={portalRoot}>
            <div
                ref={floatingRef}
                id={id}
                {...(usePopoverLayer ? TOP_LAYER_PROPS : {})}
                style={{
                    ...(usePopoverLayer ? TOP_LAYER_RESET_STYLE : {}),
                    ...(open ? { ...floatingStyles, maxHeight: maxHeightPx } : {}),
                    ...resolveSx(sx),
                    ...resolveSx(slotProps?.paper?.sx),
                    ...slotProps?.paper?.style,
                    ...(!open ? { display: 'none' } : null),
                }}
                {...floatingProps}
                className={cn(
                    // Figma DS floating surface: radius 4 (`menus` token) + Float shadow (0 1 12 rgba(0,0,0,.15)).
                    'ui:z-1300 ui:overflow-auto ui:rounded-[4px] ui:bg-white ui:shadow-[0px_1px_12px_0px_rgba(0,0,0,0.15)]',
                    className,
                    slotProps?.paper?.className,
                )}
            >
                <OverlayBackOwnerContext.Provider value={refs.floating}>{children}</OverlayBackOwnerContext.Provider>
            </div>
        </FloatingPortal>
    )
}
