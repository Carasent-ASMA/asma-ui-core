import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react'
import { firstTabbable } from 'src/helpers/focusable'
import { getOverlayBackStackSize, requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { getTopmostOpenModalDialog } from 'src/hooks/useTopLayer.hook'

/**
 * ASMA-9446 — Escape closes every overlay that has ✕.
 *
 * A page-covering `MinimizableDialog` behaves like `StyledDialog`: one `window` keydown listener
 * closes the top Back entry (its own, or an inner layer above it). A docked or minimized one is a
 * non-modal part of the page, so Escape on the page closes one docked dialog per press (open before
 * minimized, newest first, busy skipped) and Escape inside a docked panel closes only that panel.
 *
 * The docked registry is window-scoped for the same reason as the Back and top-layer registries:
 * each micro-frontend bundle carries its own copy of this module, but they share one page.
 */
const DOCKED_ESCAPE_REGISTRY_VERSION = 1

interface DockedEscapeEntry {
    seq: number
    contains(node: Node): boolean
    isMinimized(): boolean
    isBusy(): boolean
    requestClose(): false | void
    markClosedFromPage(): void
    focusFirstTabbable(): boolean
}

interface DockedEscapeRegistry {
    version: number
    seq: number
    entries: DockedEscapeEntry[]
}

declare global {
    interface Window {
        __asmaDockedEscapeRegistry__?: DockedEscapeRegistry
    }
}

function getSharedWindow(): Window | undefined {
    if (typeof window === 'undefined') return undefined
    return window.rawWindow ?? document.defaultView ?? window
}

let nodeFallbackRegistry: DockedEscapeRegistry | undefined

function getDockedEscapeRegistry(): DockedEscapeRegistry {
    const sharedWindow = getSharedWindow()
    if (!sharedWindow) {
        return (nodeFallbackRegistry ??= {
            version: DOCKED_ESCAPE_REGISTRY_VERSION,
            seq: 0,
            entries: [],
        })
    }
    return (sharedWindow.__asmaDockedEscapeRegistry__ ??= {
        version: DOCKED_ESCAPE_REGISTRY_VERSION,
        seq: 0,
        entries: [],
    })
}

function handleDockedEscape(event: KeyboardEvent): void {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
    // An overlay above the page (popover, menu, StyledDialog, drawer, sheet, picker, full-screen
    // minimizable dialog or modal <dialog>) owns this press through its own listener.
    if (getOverlayBackStackSize() > 0 || getTopmostOpenModalDialog()) return

    const entries = getDockedEscapeRegistry().entries
    const target = event.target instanceof Node ? event.target : null
    const owner = target ? entries.find((entry) => entry.contains(target)) : undefined

    if (owner) {
        event.preventDefault()
        event.stopImmediatePropagation()
        if (!owner.isBusy()) owner.requestClose()
        return
    }

    const next = entries
        .filter((entry) => !entry.isBusy())
        .sort((a, b) => Number(a.isMinimized()) - Number(b.isMinimized()) || b.seq - a.seq)[0]
    if (!next) return

    event.preventDefault()
    event.stopImmediatePropagation()
    next.markClosedFromPage()
    next.requestClose()
}

export interface UseMinimizableDialogEscapeOptions {
    open: boolean
    /** Exactly the value the dialog passes to `useBackCloses` as `active` (minus `open`). */
    coversPage: boolean
    minimized: boolean
    busy: boolean
    /** The same close path ✕ calls. */
    requestClose: () => false | void
    panelRef: RefObject<HTMLElement | null>
    barRef: RefObject<HTMLElement | null>
}

export function useMinimizableDialogEscape({
    open,
    coversPage,
    minimized,
    busy,
    requestClose,
    panelRef,
    barRef,
}: UseMinimizableDialogEscapeOptions): MutableRefObject<boolean> {
    const minimizedRef = useRef(minimized)
    const busyRef = useRef(busy)
    const requestCloseRef = useRef(requestClose)
    const closedFromPageRef = useRef(false)
    const seqRef = useRef<number | null>(null)

    useEffect(() => {
        minimizedRef.current = minimized
        busyRef.current = busy
        requestCloseRef.current = requestClose
    }, [minimized, busy, requestClose])

    // The seq follows the dialog's open lifetime, not its fullscreen state: leaving fullscreen
    // re-registers the docked entry without moving it to the front of the line.
    useEffect(() => {
        if (!open) {
            seqRef.current = null
            return
        }
        seqRef.current ??= getDockedEscapeRegistry().seq++
    }, [open])

    // Focus landing inside the panel or bar means the user is working in the dialog again: a later
    // close should return focus to its opener as usual.
    useEffect(() => {
        if (!open) return undefined
        const onFocusIn = (event: FocusEvent): void => {
            const target = event.target instanceof Node ? event.target : null
            if (!target) return
            if (panelRef.current?.contains(target)) closedFromPageRef.current = false
            else if (barRef.current?.contains(target)) closedFromPageRef.current = false
        }
        document.addEventListener('focusin', onFocusIn)
        return () => document.removeEventListener('focusin', onFocusIn)
    }, [open, panelRef, barRef])

    useEffect(() => {
        if (!open || !coversPage) return undefined

        const closeOnEscape = (event: KeyboardEvent): void => {
            if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
            event.preventDefault()
            event.stopImmediatePropagation()
            void requestCloseTopOverlayBack(event)
        }

        window.addEventListener('keydown', closeOnEscape)
        return () => window.removeEventListener('keydown', closeOnEscape)
    }, [open, coversPage])

    useEffect(() => {
        if (!open || coversPage) return undefined

        const registry = getDockedEscapeRegistry()
        const seq = seqRef.current ?? registry.seq++
        seqRef.current = seq
        const entry: DockedEscapeEntry = {
            seq,
            contains(node) {
                if (panelRef.current?.contains(node)) return true
                return barRef.current?.contains(node) ?? false
            },
            isMinimized: () => minimizedRef.current,
            isBusy: () => busyRef.current,
            requestClose: () => requestCloseRef.current(),
            markClosedFromPage: () => {
                closedFromPageRef.current = true
            },
            focusFirstTabbable() {
                const root = minimizedRef.current ? barRef.current : panelRef.current
                if (!root?.isConnected) return false
                const target = firstTabbable(root)
                if (!target) return false
                target.focus({ preventScroll: true })
                return true
            },
        }
        registry.entries.push(entry)
        // A distinct listener per registered dialog: addEventListener deduplicates the same function
        // reference, so removing one dialog's listener would silence the others.
        const onKeyDown = (event: KeyboardEvent): void => handleDockedEscape(event)
        window.addEventListener('keydown', onKeyDown)

        return () => {
            window.removeEventListener('keydown', onKeyDown)
            const index = registry.entries.indexOf(entry)
            if (index !== -1) registry.entries.splice(index, 1)
        }
    }, [open, coversPage, panelRef, barRef])

    return closedFromPageRef
}

/**
 * Focus the first tabbable control of the most recently opened docked dialog in the registry.
 * Used when the dialog that had focus closes and its opener is gone.
 */
export function focusMostRecentDockedDialog(): boolean {
    const entries = [...getDockedEscapeRegistry().entries].sort((a, b) => b.seq - a.seq)
    for (const entry of entries) {
        if (entry.focusFirstTabbable()) return true
    }
    return false
}
