import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Table } from '@tanstack/react-table'
import { focusPageHeading } from 'src/hooks/focusPageHeading'
import type { TableScrollPosition, TableScrollRestoration } from '../types'
import { matchesScrollOwner, restoreRowFocus } from '../helpers/tableRestoration'

const REFETCH_FOCUS_WINDOW_MS = 5000

export const useTableRestoration = <TData,>({
    table, scrollRef, owner, restoration, openedRowId, onOpenedRowMissing, loading, rowRefs,
}: {
    table: Table<TData>
    scrollRef: RefObject<HTMLDivElement>
    owner: TableScrollPosition['owner']
    restoration?: TableScrollRestoration
    openedRowId?: string | null
    onOpenedRowMissing?: (id: string) => void
    loading?: boolean
    rowRefs: RefObject<Map<string, HTMLTableRowElement>>
}): void => {
    const { areaId, position, onPositionChange, scrollRef: notifyScrollRef } = restoration ?? {}
    const appliedPosition = useRef<TableScrollPosition>()
    const handledOpenedRowId = useRef<string | null>(null)
    const wasOpenedRowShown = useRef(false)
    const wasLoading = useRef(false)
    const lostFocusWhileLoading = useRef(false)
    const headingHoldingRowFocus = useRef<{ element: HTMLElement; since: number } | null>(null)
    const userInteracted = useRef(false)
    const previousOwner = useRef(owner)

    useLayoutEffect(() => {
        // React may reuse the former wrapper DOM node as the inner scroller. Its old coordinates
        // are no more valid than a saved snapshot from the other layout.
        if (previousOwner.current !== owner && areaId?.trim()) {
            scrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
        previousOwner.current = owner
    }, [areaId, owner, scrollRef])

    // Own effect: an inline `onPositionChange` must not detach and re-attach the consumer's scroller ref every render.
    useLayoutEffect(() => {
        const element = scrollRef.current
        if (!element || !areaId?.trim()) return
        notifyScrollRef?.(element, owner)
        return () => notifyScrollRef?.(null, owner)
    }, [areaId, notifyScrollRef, owner, scrollRef])

    useLayoutEffect(() => {
        const element = scrollRef.current
        if (!element || !areaId?.trim()) return
        const save = (): void => onPositionChange?.({ areaId, owner, top: element.scrollTop, left: element.scrollLeft })
        element.addEventListener('scroll', save)
        return () => element.removeEventListener('scroll', save)
    }, [areaId, onPositionChange, owner, scrollRef])

    // Declared before the apply effect: coming back to an earlier area must apply its position again.
    useLayoutEffect(() => {
        appliedPosition.current = undefined
    }, [areaId])

    useLayoutEffect(() => {
        const element = scrollRef.current
        if (!position) appliedPosition.current = undefined
        if (!element || loading || !areaId?.trim() || !position) return
        const applied = appliedPosition.current
        // Compare by value: callers may pass a fresh object on every render.
        if (applied?.areaId === position.areaId && applied.owner === position.owner
            && applied.top === position.top && applied.left === position.left) return
        // Consume even a mismatched snapshot: resizing back must not replay the old owner's position.
        appliedPosition.current = { areaId: position.areaId, owner: position.owner, top: position.top, left: position.left }
        if (!matchesScrollOwner(position, areaId, owner)) return
        element.scrollTo({ top: position.top, left: position.left, behavior: 'instant' })
    }, [areaId, loading, owner, position, scrollRef])

    // A new table area or opened row starts fresh: never inherit handled/refetch state from an earlier request.
    useLayoutEffect(() => {
        handledOpenedRowId.current = null
        wasOpenedRowShown.current = false
        wasLoading.current = false
        lostFocusWhileLoading.current = false
        headingHoldingRowFocus.current = null
        userInteracted.current = false
    }, [areaId, openedRowId])

    // Focus restoration must never take focus the user already moved: key, pointer, wheel or touch ends recovery.
    useLayoutEffect(() => {
        if (!openedRowId) return
        const interaction = new AbortController()
        const markHandled = (): void => {
            userInteracted.current = true
            handledOpenedRowId.current = openedRowId
            headingHoldingRowFocus.current = null
            lostFocusWhileLoading.current = false
            interaction.abort()
        }
        const events = ['keydown', 'pointerdown', 'wheel', 'touchstart'] as const
        events.forEach((type) =>
            window.addEventListener(type, markHandled, { capture: true, passive: true, signal: interaction.signal }),
        )
        return () => interaction.abort()
    }, [areaId, openedRowId])

    // Run after every commit so rows arriving after a loading state (or disappearing/reappearing on refetch) are handled.
    useLayoutEffect(() => {
        if (!openedRowId) {
            handledOpenedRowId.current = null
            wasOpenedRowShown.current = false
            wasLoading.current = false
            lostFocusWhileLoading.current = false
            headingHoldingRowFocus.current = null
            return
        }
        const scroller = scrollRef.current
        const isLostToBody = !document.activeElement || document.activeElement === document.body
        if (loading || !scroller) {
            if (loading && handledOpenedRowId.current === openedRowId && wasOpenedRowShown.current) {
                lostFocusWhileLoading.current = true
            }
            wasLoading.current = Boolean(loading)
            return
        }

        const finishedLoading = wasLoading.current
        wasLoading.current = false
        const element = rowRefs.current?.get(openedRowId)

        // Refetch brought back a missing previously-shown row while the heading still held temporary focus within window.
        const hold = headingHoldingRowFocus.current
        if (hold && element) {
            const withinWindow = Date.now() - hold.since <= REFETCH_FOCUS_WINDOW_MS
            if (!withinWindow || userInteracted.current || document.activeElement !== hold.element) {
                headingHoldingRowFocus.current = null
                wasOpenedRowShown.current = true
                return
            }
            if (table.getState().focusedRow !== openedRowId) {
                table.setFocusedRow(openedRowId)
                return
            }
            headingHoldingRowFocus.current = null
            wasOpenedRowShown.current = true
            restoreRowFocus(element, scroller)
            return
        }

        if (handledOpenedRowId.current === openedRowId) {
            // Skeleton refetch temporarily unmounted a previously focused row, dropping focus to body, then brought it back.
            if (element && (finishedLoading || lostFocusWhileLoading.current) && !userInteracted.current
                && table.getState().focusedRow === openedRowId && isLostToBody) {
                lostFocusWhileLoading.current = false
                wasOpenedRowShown.current = true
                restoreRowFocus(element, scroller)
                return
            }
            lostFocusWhileLoading.current = false
            const isShown = Boolean(element)
            const hasLeft = wasOpenedRowShown.current && !isShown
            wasOpenedRowShown.current = isShown
            if (hasLeft && !userInteracted.current && table.getState().focusedRow === openedRowId && isLostToBody) {
                table.setFocusedRow(null)
                const heading = focusPageHeading()
                if (heading) headingHoldingRowFocus.current = { element: heading, since: Date.now() }
            }
            return
        }

        if (!element) {
            handledOpenedRowId.current = openedRowId
            wasOpenedRowShown.current = false
            onOpenedRowMissing?.(openedRowId)
            return
        }

        // Commit the roving tab stop before focusing, so the row's onFocus does not invoke keyboard scrolling.
        if (table.getState().focusedRow !== openedRowId) {
            table.setFocusedRow(openedRowId)
            return
        }
        handledOpenedRowId.current = openedRowId
        wasOpenedRowShown.current = true
        restoreRowFocus(element, scroller)
    })
}
