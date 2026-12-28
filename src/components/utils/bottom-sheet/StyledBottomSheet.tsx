import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
    type RefObject,
    type SyntheticEvent,
} from 'react'

import { useMergeRefs } from '@floating-ui/react'
import { StyledBadge } from 'src/components/data-display/badge/StyledBadge'
import { CloseIcon } from 'src/components/icons/close-icon/CloseIcon'
import { BackIcon } from 'src/components/icons/back-icon/BackIcon'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { isKeyboardModality, trackInputModality } from 'src/components/inputs/full-screen-picker/inputModality'
import { cn } from 'src/helpers/cn'
import {
    isOverlayBackEnabled,
    OverlayBackOwnerContext,
    requestCloseTopOverlayBack,
    useBackCloses,
} from 'src/hooks/useBackCloses.hook'
import { useBodyScrollLock } from 'src/hooks/useBodyScrollLock.hook'
import { useDebouncedValue } from 'src/hooks/useDebouncedValue.hook'
import { useFocusTrap } from 'src/hooks/useFocusTrap.hook'
import { useShortViewportMediaQuery } from 'src/hooks/useMediaQuery.hook'
import { registerOpenModalDialog } from 'src/hooks/useTopLayer.hook'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import type { PopoverContentApi, PopoverSlot } from '../popover/PopoverSheet'
import { formatResultsLabel } from './formatResultsLabel'
import { SHEET_HEADER_TEXT, SHEET_TEXT } from './sheetCopy'
import style from './StyledBottomSheet.module.scss'
import { useDragToDismiss } from './useDragToDismiss.hook'

/** Spec: the label and its announcement settle ~500ms after the count stops changing. */
const RESULT_COUNT_DEBOUNCE_MS = 500
/** Material 3 motion: in on emphasized-decelerate, out on emphasized-accelerate. Kept to the spec's 250ms. */
const ENTER_MOTION = 'ui:duration-[250ms] ui:ease-[cubic-bezier(0.05,0.7,0.1,1)]'
const EXIT_MOTION = 'ui:duration-[200ms] ui:ease-[cubic-bezier(0.3,0,0.8,0.15)]'
const EXIT_MS = 200
/** Grace over the 250ms `max-height` transition, if a collapse sends no `transitionend` (reduced motion). */
const COLLAPSE_SETTLE_FALLBACK_MS = 300

export type BottomSheetCloseReason = 'closeButton' | 'scrim' | 'escape' | 'drag' | 'viewResults' | 'action'

/** @figmaNode rIndtQfMCi8wQ46CQ2oqsb#7-10991 (DS_draft · "_bottom sheet", approved) */
export interface StyledBottomSheetProps {
    /** @figmaProp none — test hook */
    dataTest: string
    /** @figmaProp none — a11y: lets a trigger point `aria-controls` at the sheet */
    id?: string
    /** @figmaProp none — behavioral: controlled */
    open: boolean
    /** @figmaProp none — behavioral: every dismiss route lands here; none of them commits anything */
    onClose: (reason: BottomSheetCloseReason) => void
    /**
     * Name the object, not just the action — "Handlinger — søknad 4417". A sheet detaches from its
     * trigger, so the header is what tells the user which row they opened.
     * @figmaProp Title = ReactNode→true | undefined→false
     */
    title?: ReactNode
    /**
     * A Filter sheet covers its Filter button, so the title repeats the button's number badge (ASMA-9698):
     * the same count, none at 0, `99+` above 99. Hidden from assistive technology; the name stays the title.
     * While it is set, even to 0, a long title wraps instead of being cut, and the badge follows its last word.
     * `PopoverSheet` fills it from its `StyledFilterButton` trigger.
     * @figmaProp none — the filter count badge after the title
     */
    titleCount?: number
    /** @figmaProp none — a11y: the dialog's name when there is no `title` */
    ariaLabel?: string
    /** @figmaProp Icon = ReactNode→true | undefined→false — the 20px icon before the title */
    titleIcon?: ReactNode
    /**
     * Shows the header's back control, e.g. to return from a sub-step to the previous sheet content.
     * @figmaProp Back = function→true | undefined→false
     */
    onBack?: () => void
    /** @figmaProp none — a11y: accessible name of the back control; defaults to "Back" in `locale` */
    backLabel?: string
    /** @figmaProp Slot — the scrollable body */
    children: PopoverSlot
    /**
     * Left of the footer. Omit it and pass `resultCount` to get the standard "Vis resultater (N)".
     * @figmaProp Footer = ReactNode→true | undefined→false — left slot ("View results (3)")
     */
    viewResultsAction?: PopoverSlot
    /** @figmaProp Footer = ReactNode→true | undefined→false — right slot ("Reset filter") */
    resetAction?: PopoverSlot
    /** @figmaProp none — the popover's Actions row, kept so nothing is lost when it becomes a sheet */
    footerActions?: PopoverSlot
    /**
     * Result total for the built-in "Vis resultater (N)" control and its in-sheet live region. `null`
     * means the total is unavailable. Keep passing the last count while a request is in flight — the
     * label never blanks, never disables and never shows a spinner.
     * @figmaProp none — behavioral
     */
    resultCount?: number | null
    /** @figmaProp none — a11y: accessible name of the close control; defaults to "Close" in `locale` */
    closeLabel?: string
    /** Language of the default result and close labels; defaults to English. */
    locale?: UiCoreLocale
    /** @figmaProp none — style escape hatch, applied to the sheet container */
    className?: string
    /** Set `false` when a wrapper already owns the Back-close registration. */
    registerBackClose?: boolean
    /** Logical owner supplied by a wrapper that must keep one identity across responsive variants. */
    ownerRef?: RefObject<Element | null>
    /**
     * The control that opened the sheet; focus returns to it on close. Without it the sheet returns
     * focus to whatever was focused on open — in Safari a tap never focuses a button, so that is the
     * nearest focusable ancestor (a dialog's scrollable content), which then shows a focus ring.
     */
    triggerRef?: RefObject<HTMLElement | null>
}

/**
 * ASMA Design System **Bottom Sheet** (ASMA-8184) — the mobile (0–743px) form of the Action popover:
 * a modal sheet with a dimmed scrim, top-rounded container, drag handle, header (optional back,
 * close, optional icon + title), a body that scrolls internally and an optional sticky footer.
 *
 * Height fits the content, with no minimum, up to half the screen. A sheet whose content needs more
 * can be expanded to 90vh — by dragging the handle up, or by activating it (Tab lands on it, Space /
 * Enter toggle between the two heights) — and scrolls internally from there. Below 480px of viewport
 * height (a phone in landscape) it becomes a full-screen dialog instead. Five equivalent dismiss
 * routes — close button, "Vis resultater", scrim, Escape, dragging down past 30% or flinging down — and
 * none of them commits or discards anything: filters apply as the user goes and actions commit on
 * activation.
 *
 * Motion follows Material 3: the sheet tracks the finger (on the handle, or on the body while it is
 * scrolled to the top or can still expand), the scrim fades with a downward drag, a release settles on
 * emphasized-decelerate, and closing slides the sheet out on emphasized-accelerate before the dialog
 * closes. `prefers-reduced-motion` keeps all of it instant.
 *
 * Interaction model is the popover's: `role="dialog"`, `Tab` only, no `role="menu"`, no arrow keys.
 * Focus moves to the sheet on open (so the title is announced first) and back to the trigger on
 * close. `PopoverSheet` with `variant='action'` renders this automatically below 744px.
 */
export const StyledBottomSheet = ({
    dataTest,
    id,
    open,
    onClose,
    title,
    titleCount,
    ariaLabel,
    titleIcon,
    onBack,
    backLabel,
    children,
    viewResultsAction,
    resetAction,
    footerActions,
    resultCount,
    locale = 'en',
    closeLabel = SHEET_TEXT[locale].close,
    className,
    registerBackClose = true,
    ownerRef,
    triggerRef,
}: StyledBottomSheetProps): JSX.Element | null => {
    const titleId = useId()
    const dialogRef = useRef<HTMLDialogElement | null>(null)
    const sheetRef = useRef<HTMLDivElement | null>(null)
    const returnFocusRef = useRef<HTMLElement | null>(null)
    const overlayOwnerRef = ownerRef ?? dialogRef
    // A wrapper's `ownerRef` has no element of its own in sheet mode, so the sheet's root fills it.
    const setDialogRef = useMergeRefs<Element>([dialogRef, ownerRef])
    const recentEscapeKeydownRef = useRef(false)
    const [isShown, setIsShown] = useState(false)
    // Stays true after `open` turns false, until the sheet has slid out.
    const [isMounted, setIsMounted] = useState(open)
    if (open && !isMounted) setIsMounted(true)
    const exitTimerRef = useRef<number | undefined>(undefined)
    const isShortViewport = useShortViewportMediaQuery()
    const bodyRef = useRef<HTMLDivElement | null>(null)
    const [bodyElement, setBodyElement] = useState<HTMLDivElement | null>(null)
    const setBodyRef = useCallback((node: HTMLDivElement | null) => {
        bodyRef.current = node
        setBodyElement(node)
    }, [])
    // Half the screen to start with; the drag handle switches to 90vh when the content needs more.
    const [expanded, setExpanded] = useState(false)
    const [overflowsHalf, setOverflowsHalf] = useState(false)
    // While the sheet animates back from 90vh its body is still tall enough for the content, so a measure
    // then would call it "fitting" and unmount the focused handle. Expandability holds until it settles.
    const [isCollapsing, setIsCollapsing] = useState(false)
    const canExpand = !isShortViewport && (expanded || overflowsHalf || isCollapsing)
    const collapse = useCallback(() => {
        setIsCollapsing(true)
        setExpanded(false)
    }, [])
    const headerText = SHEET_HEADER_TEXT[locale]

    const onCloseRef = useRef(onClose)
    const openRef = useRef(open)
    useEffect(() => {
        onCloseRef.current = onClose
        openRef.current = open
    }, [onClose, open])

    const { dragHandleProps, dragOffset, dragRatio, liftedHeight } = useDragToDismiss(
        sheetRef,
        () => {
            onCloseRef.current('drag')
        },
        canExpand && !expanded ? () => setExpanded(true) : undefined,
        expanded && !isShortViewport ? collapse : undefined,
        bodyElement,
    )

    // At half height the body scrolls once the content needs more room; that is when it can expand.
    useEffect(() => {
        const body = bodyRef.current
        if (!open || expanded || isCollapsing || !body) return undefined
        let contentHeight = body.scrollHeight
        const measure = (): void => {
            const overflows = body.scrollHeight > body.clientHeight + 1
            const grew = body.scrollHeight > contentHeight + 1
            contentHeight = body.scrollHeight
            // Figma caps only the opening height. Content the user grows from inside the sheet (a field
            // filling with chips) grows the sheet with it instead of starting to scroll. Only growth
            // counts: not the opening, and not a collapse the user just asked for.
            if (overflows && grew && body.contains(document.activeElement)) setExpanded(true)
            else setOverflowsHalf(overflows)
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(body)
        for (const child of Array.from(body.children)) observer.observe(child)
        return () => observer.disconnect()
    }, [open, expanded, isCollapsing])

    // Re-measure only once the collapse has reached half height: the height the user sees.
    useEffect(() => {
        const sheet = sheetRef.current
        if (!isCollapsing || !sheet) return undefined
        const settle = (): void => {
            setIsCollapsing(false)
        }
        const onTransitionEnd = (event: TransitionEvent): void => {
            if (event.target === sheet && event.propertyName === 'max-height') settle()
        }
        const fallback = window.setTimeout(settle, COLLAPSE_SETTLE_FALLBACK_MS)
        sheet.addEventListener('transitionend', onTransitionEnd)
        return () => {
            window.clearTimeout(fallback)
            sheet.removeEventListener('transitionend', onTransitionEnd)
        }
    }, [isCollapsing])

    useBodyScrollLock(open)
    // Wraps Tab inside the sheet — a native modal <dialog> alone lets Tab escape to the browser UI.
    useFocusTrap(open, dialogRef)

    useEffect(() => {
        if (!open) return undefined
        const markEscapeKeydown = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape') return
            recentEscapeKeydownRef.current = true
            window.setTimeout(() => {
                recentEscapeKeydownRef.current = false
            }, 0)
        }
        const closeOnEscape = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape' || event.defaultPrevented) return
            const focused = document.activeElement
            if (focused instanceof Element && focused.closest('dialog[open]') !== dialogRef.current) return
            event.preventDefault()
            event.stopImmediatePropagation()
            void requestCloseTopOverlayBack(event)
        }
        window.addEventListener('keydown', markEscapeKeydown, true)
        window.addEventListener('keydown', closeOnEscape)
        return () => {
            window.removeEventListener('keydown', markEscapeKeydown, true)
            window.removeEventListener('keydown', closeOnEscape)
        }
    }, [open])

    // Same close path as Escape — never selects/commits anything (see component docblock).
    useBackCloses({
        active: open && registerBackClose,
        requestClose: () => onCloseRef.current('escape'),
        ownerRef: overlayOwnerRef,
    })

    useLayoutEffect(() => {
        const node = dialogRef.current
        if (!open || !node) return
        trackInputModality()

        // Remembered before showModal() moves focus, so it can go back to the trigger on close.
        const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null
        window.clearTimeout(exitTimerRef.current)
        returnFocusRef.current = triggerRef?.current ?? focused
        // An exit started `show()` (non-modal); a reopen inside it needs the modal back.
        if (!node.matches(':modal')) {
            if (node.open) node.close()
            node.showModal()
        }
        node.focus({ preventScroll: true })
        const frame = requestAnimationFrame(() => {
            setIsShown(true)
        })
        const unregister = registerOpenModalDialog(node)

        return () => {
            cancelAnimationFrame(frame)
            unregister()
            setIsShown(false)
            const finish = (): void => {
                setIsMounted(false)
                setExpanded(false)
                setIsCollapsing(false)
                // Close first: while the dialog is modal everything outside it is inert, and focus cannot
                // land on the trigger.
                if (node.open) node.close()
                const target = returnFocusRef.current
                // After a tap or click the trigger takes focus without a ring: Safari would otherwise paint
                // one, because a scripted focus inherits the focus-visible state of the sheet it leaves.
                if (target?.isConnected) target.focus({ preventScroll: true, focusVisible: isKeyboardModality() })
            }
            // Slide out before the dialog closes, as it slid in.
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                finish()
                return
            }
            // The slide-out leaves the dialog in the top layer, which makes the page inert and swallows
            // taps for EXIT_MS. Drop the modality now (`pointer-events-none` on the dialog covers the rest).
            if (node.open) {
                node.close()
                node.show()
            }
            exitTimerRef.current = window.setTimeout(finish, EXIT_MS)
        }
    }, [open, triggerRef])

    // A second Android Back force-closes the native dialog while React still wants it open.
    // Ask the registry top to close, then put the dialog back only if this sheet is still open.
    useEffect(() => {
        const node = dialogRef.current
        if (!node || !open) return undefined
        let attemptPending = false
        const scheduleReshow = (): void => {
            requestAnimationFrame(() => {
                attemptPending = false
                if (openRef.current && node.isConnected && !node.open) {
                    node.showModal()
                    node.focus({ preventScroll: true })
                }
            })
        }
        const handleNativeClose = (): void => {
            // Open again: the exit/reopen modality swap closed it on purpose.
            if (attemptPending || node.open) return
            attemptPending = true
            if (isOverlayBackEnabled()) void requestCloseTopOverlayBack()
            scheduleReshow()
        }
        node.addEventListener('close', handleNativeClose)
        return () => node.removeEventListener('close', handleNativeClose)
    }, [open])

    const displayedCount = useDebouncedValue(resultCount, RESULT_COUNT_DEBOUNCE_MS)
    const resultsLabel = formatResultsLabel(displayedCount, locale)

    if (!isMounted) return null

    const api: PopoverContentApi = {
        close: () => {
            onClose('action')
        },
    }
    const resolve = (slot: PopoverSlot | undefined): ReactNode => (typeof slot === 'function' ? slot(api) : slot)

    const hasResultCount = resultCount !== undefined
    const viewResults =
        viewResultsAction !== undefined ? (
            resolve(viewResultsAction)
        ) : hasResultCount ? (
            <StyledButton
                dataTest={`${dataTest}-view-results`}
                type='button'
                variant='text'
                onClick={() => {
                    onClose('viewResults')
                }}
            >
                {resultsLabel}
            </StyledButton>
        ) : undefined
    const reset = resolve(resetAction)
    const extraActions = resolve(footerActions)
    const hasFooter = Boolean(viewResults ?? reset)
    const isLifting = liftedHeight !== null
    const isDragging = dragOffset > 0 || isLifting

    const handleCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
        if (event.cancelable) event.preventDefault()
        if (recentEscapeKeydownRef.current) return
        if (!isOverlayBackEnabled()) {
            onCloseRef.current('escape')
            return
        }
        // Route through the registry's topmost entry rather than this sheet's own `onClose`: a
        // native `cancel` always fires on the top-layer modal, which isn't necessarily the logical
        // top overlay (e.g. a popover stacked above it without its own native dialog).
        void requestCloseTopOverlayBack()
    }

    return (
        <dialog
            ref={setDialogRef}
            id={id}
            tabIndex={-1}
            aria-modal='true'
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : ariaLabel}
            data-test={dataTest}
            data-testid={dataTest}
            onCancel={handleCancel}
            className={cn(
                style['StyledBottomSheet'],
                'ui:fixed ui:inset-0 ui:m-0 ui:size-full ui:max-h-none ui:max-w-none ui:flex-col ui:items-center ui:justify-end ui:overflow-visible ui:border-0 ui:bg-transparent ui:p-0 ui:outline-none ui:open:flex',
                // Sliding out: taps reach the page underneath. Out of the top layer it needs a z-index to stay on top.
                !open && 'ui:pointer-events-none ui:z-9999',
            )}
        >
            <OverlayBackOwnerContext.Provider value={overlayOwnerRef}>
                {/* Scrim: a convenience duplicate of the close button, not a control — hidden from AT. */}
                <div
                aria-hidden='true'
                data-testid={`${dataTest}-scrim`}
                onClick={() => {
                    onClose('scrim')
                }}
                style={dragRatio > 0 ? { opacity: 1 - dragRatio } : undefined}
                className={cn(
                    'ui:absolute ui:inset-0 ui:bg-[#626e7eb2]',
                    // While dragged down it fades with the sheet (inline opacity), with no transition to lag.
                    dragRatio === 0 && [
                        'ui:transition-opacity ui:motion-reduce:duration-150',
                        isShown ? ['ui:opacity-100', ENTER_MOTION] : ['ui:opacity-0', EXIT_MOTION],
                    ],
                )}
            />
            <div
                ref={sheetRef}
                data-state={isShown ? 'open' : 'closed'}
                style={
                    isLifting
                        ? { maxHeight: `min(${liftedHeight}px, 90dvh)` }
                        : isDragging
                          ? { transform: `translateY(${dragOffset}px)` }
                          : undefined
                }
                className={cn(
                    // `box-border` is load-bearing: Tailwind runs with preflight off, so widths would fall
                    // back to content-box. The 1px edge is the last child, so it takes no width (Figma).
                    'ui:text-delta-700 ui:relative ui:box-border ui:flex ui:w-full ui:max-w-[640px] ui:flex-col ui:bg-white ui:outline-none',
                    isShortViewport
                        ? 'ui:h-full ui:max-h-none ui:rounded-none'
                        : cn('ui:rounded-t-[28px]', !isLifting && (expanded ? 'ui:max-h-[90dvh]' : 'ui:max-h-[50dvh]')),
                    // Utilities ship `!important`, so while dragging the transform, height and transition
                    // classes are dropped rather than out-ranked by the inline offset or height.
                    !isDragging && [
                        'ui:motion-safe:transition-[transform,max-height] ui:motion-reduce:transition-opacity ui:motion-reduce:duration-150',
                        isShown ? ENTER_MOTION : EXIT_MOTION,
                        isShown ? 'ui:translate-y-0 ui:opacity-100' : 'ui:motion-safe:translate-y-full ui:motion-reduce:opacity-0',
                    ],
                    className,
                )}
            >
                {/* `border-b-solid`, not `border-solid`: with preflight off the other three sides would default
                    to a 3px `medium` width and paint a solid border — a visible line under the corners. */}
                <div className='ui:border-b-solid ui:border-delta-200 ui:shrink-0 ui:border-b ui:pb-2'>
                    {/* The top 48px is the drag zone (Figma "touch target area"). The drag handle comes before
                        the close control in the DOM, so Tab lands on it first (Figma keyboard notes). */}
                    <div {...dragHandleProps} className='ui:relative ui:flex ui:h-12 ui:touch-none ui:items-center ui:gap-2 ui:px-2'>
                        <div className='ui:flex ui:min-w-0 ui:flex-1 ui:items-center'>
                            {onBack && (
                                <StyledButton
                                    dataTest={`${dataTest}-back`}
                                    variant='textGray'
                                    type='button'
                                    aria-label={backLabel ?? headerText.back}
                                    onClick={onBack}
                                    startIcon={<BackIcon width={24} height={24} />}
                                />
                            )}
                        </div>
                        {canExpand ? (
                            <button
                                type='button'
                                data-drag-handle
                                data-testid={`${dataTest}-drag-handle`}
                                aria-label={expanded ? headerText.collapse : headerText.expand}
                                aria-expanded={expanded}
                                onClick={() => {
                                    if (expanded) collapse()
                                    else setExpanded(true)
                                }}
                                className='ui:absolute ui:top-1/2 ui:left-1/2 ui:flex ui:h-6 ui:w-12 ui:-translate-x-1/2 ui:-translate-y-1/2 ui:cursor-grab ui:items-center ui:justify-center ui:rounded-[4px] ui:border-0 ui:bg-transparent ui:p-0 ui:outline-none ui:focus-visible:[box-shadow:inset_0_0_0_2px_var(--colors-focus-ring)]'
                            >
                                <span aria-hidden='true' className='ui:bg-delta-700 ui:h-1 ui:w-8 ui:rounded-full' />
                            </button>
                        ) : (
                            <span
                                aria-hidden='true'
                                data-testid={`${dataTest}-drag-handle`}
                                className='ui:bg-delta-700 ui:pointer-events-none ui:absolute ui:top-1/2 ui:left-1/2 ui:h-1 ui:w-8 ui:-translate-x-1/2 ui:-translate-y-1/2 ui:rounded-full'
                            />
                        )}
                        <StyledButton
                            dataTest={`${dataTest}-close`}
                            variant='textGray'
                            type='button'
                            aria-label={closeLabel}
                            onClick={() => {
                                onClose('closeButton')
                            }}
                            startIcon={<CloseIcon width={24} height={24} />}
                        />
                    </div>
                    {title && (
                        <div className='ui:flex ui:items-center ui:gap-1 ui:px-4'>
                            {titleIcon && (
                                <span aria-hidden='true' className='ui:text-delta-700 ui:flex ui:size-5 ui:shrink-0 ui:items-center ui:justify-center'>
                                    {titleIcon}
                                </span>
                            )}
                            {titleCount === undefined ? (
                                <div id={titleId} className='ui:text-delta-800 ui:min-w-0 ui:truncate ui:text-lg ui:leading-7 ui:font-semibold'>
                                    {title}
                                </div>
                            ) : (
                                <div className='ui:text-delta-800 ui:wrap-break-word ui:min-w-0 ui:text-lg ui:leading-7 ui:font-semibold'>
                                    <span id={titleId}>{title}</span>
                                    {titleCount > 0 && (
                                        <span className='ui:ml-1 ui:inline-flex ui:h-7 ui:items-center ui:align-top'>
                                            <StyledBadge
                                                dataTest={`${dataTest}-title-count`}
                                                purpose='filter'
                                                badgeContent={titleCount}
                                                aria-hidden='true'
                                            />
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div
                    ref={setBodyRef}
                    className={cn(
                        'ui:flex ui:min-h-0 ui:flex-1 ui:flex-col ui:gap-4 ui:overflow-y-auto ui:overscroll-contain ui:pt-2 ui:pr-2 ui:pl-4',
                        hasFooter || extraActions ? 'ui:pb-2' : 'ui:pb-[max(0.5rem,env(safe-area-inset-bottom))]',
                    )}
                >
                    {resolve(children)}
                </div>
                {hasFooter && (
                    <div
                        className={cn(
                            'ui:border-t-solid ui:border-delta-200 ui:flex ui:shrink-0 ui:items-start ui:border-t ui:bg-white ui:p-1',
                            viewResults ? 'ui:justify-between' : 'ui:justify-end',
                            // Narrower than a phone: the reset button (second, after view results) wraps
                            // onto its own line, still on the right, instead of being pushed off screen.
                            'ui:max-xs:flex-wrap ui:max-xs:gap-y-2 ui:max-xs:[&>:nth-child(2)]:ml-auto',
                            !extraActions && 'ui:pb-[max(0.25rem,env(safe-area-inset-bottom))]',
                        )}
                    >
                        {viewResults}
                        {reset}
                        {/* The list behind is inert, so the count has to be announced from here. */}
                        {hasResultCount && (
                            <span className='ui:sr-only' role='status' aria-live='polite' aria-atomic='true'>
                                {resultsLabel}
                            </span>
                        )}
                    </div>
                )}
                {extraActions && (
                    <div
                        className={cn(
                            'ui:flex ui:shrink-0 ui:flex-col ui:items-end ui:bg-white ui:p-3 ui:pb-[max(0.75rem,env(safe-area-inset-bottom))]',
                            hasFooter && 'ui:max-xs:pt-1',
                        )}
                    >
                        {extraActions}
                    </div>
                )}
                {/* White to the bottom of the screen, under iOS Safari's floating toolbar. The dialog does not
                    clip it, so it shows wherever the sheet ends above the screen's edge. */}
                {!isShortViewport && (
                    <span
                        aria-hidden='true'
                        data-testid={`${dataTest}-skirt`}
                        className='ui:pointer-events-none ui:absolute ui:inset-x-0 ui:top-full ui:h-lvh ui:bg-white'
                    />
                )}
                <span
                    aria-hidden='true'
                    data-testid={`${dataTest}-edge`}
                    className='ui:pointer-events-none ui:absolute ui:inset-0 ui:rounded-[inherit] ui:[box-shadow:inset_0_0_0_1px_var(--colors-delta-300)]'
                />
                </div>
            </OverlayBackOwnerContext.Provider>
        </dialog>
    )
}
