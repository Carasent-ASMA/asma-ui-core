import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Table } from '@tanstack/react-table'
import type { TableScrollPosition, TableScrollRestoration } from '../types'
import { matchesScrollOwner, restoreRowFocus } from '../helpers/tableRestoration'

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

    // A new table area is a new request: it must not inherit the previous area's handled row.
    useLayoutEffect(() => {
        handledOpenedRowId.current = null
    }, [areaId])

    // Focus restoration must never take focus the user already moved: input while the request is pending cancels it.
    useLayoutEffect(() => {
        if (!openedRowId) return
        const interaction = new AbortController()
        const markHandled = (): void => {
            handledOpenedRowId.current = openedRowId
            interaction.abort()
        }
        window.addEventListener('keydown', markHandled, { capture: true, signal: interaction.signal })
        window.addEventListener('pointerdown', markHandled, { capture: true, signal: interaction.signal })
        return () => interaction.abort()
    }, [areaId, openedRowId])

    // Run after every commit so rows arriving after a loading state are registered before focus is restored.
    // Each requested row is handled once: filtering it away and back, or reloading, must not steal focus again.
    useLayoutEffect(() => {
        if (!openedRowId) {
            handledOpenedRowId.current = null
            return
        }
        const scroller = scrollRef.current
        if (loading || !scroller || handledOpenedRowId.current === openedRowId) return
        const element = rowRefs.current?.get(openedRowId)
        if (!element) {
            handledOpenedRowId.current = openedRowId
            onOpenedRowMissing?.(openedRowId)
            return
        }
        // Commit the roving tab stop before focusing, so the row's onFocus does not invoke keyboard scrolling.
        if (table.getState().focusedRow !== openedRowId) {
            table.setFocusedRow(openedRowId)
            return
        }
        handledOpenedRowId.current = openedRowId
        restoreRowFocus(element, scroller)
    })
}
