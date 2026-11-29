import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Table } from '@tanstack/react-table'
import type { TableScrollPosition, TableScrollRestoration } from '../types'
import { matchesScrollOwner, restoreRowFocus } from '../helpers/tableRestoration'
import { stickyBottomHeight } from '../helpers/scrollFocusIntoView'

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
    const focusedRequest = useRef<{ id: string; element: HTMLTableRowElement | undefined }>()
    const previousOwner = useRef(owner)

    useLayoutEffect(() => {
        // React may reuse the former wrapper DOM node as the inner scroller. Its old coordinates
        // are no more valid than a saved snapshot from the other layout.
        if (previousOwner.current !== owner && areaId?.trim()) {
            scrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
        previousOwner.current = owner
    }, [areaId, owner, scrollRef])

    useLayoutEffect(() => {
        const element = scrollRef.current
        const markup = element?.querySelector('table')
        if (!element || !markup) return
        const measure = (): void => {
            const head = markup.tHead
            const stickyHead = head && getComputedStyle(head).position === 'sticky'
            element.style.setProperty('--table-scroll-top', `${stickyHead ? head.getBoundingClientRect().height : 0}px`)
            element.style.setProperty('--table-scroll-bottom', `${stickyBottomHeight(markup)}px`)
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        if (markup.tHead) observer.observe(markup.tHead)
        element.querySelectorAll('[data-table-scroll-obstruction]').forEach((node) => observer.observe(node))
        return () => observer.disconnect()
    })

    useLayoutEffect(() => {
        const element = scrollRef.current
        if (!element || !areaId?.trim()) return
        notifyScrollRef?.(element, owner)
        const save = (): void => onPositionChange?.({ areaId, owner, top: element.scrollTop, left: element.scrollLeft })
        element.addEventListener('scroll', save)
        return () => {
            element.removeEventListener('scroll', save)
            notifyScrollRef?.(null, owner)
        }
    }, [areaId, notifyScrollRef, onPositionChange, owner, scrollRef])

    useLayoutEffect(() => {
        const element = scrollRef.current
        if (!element || loading || !areaId?.trim() || !position || appliedPosition.current === position) return
        // Consume even a mismatched snapshot: resizing back must not replay the old owner's position.
        appliedPosition.current = position
        if (!matchesScrollOwner(position, areaId, owner)) return
        element.scrollTo({ top: position.top, left: position.left, behavior: 'instant' })
    }, [areaId, loading, owner, position, scrollRef])

    // Run after every commit so rows arriving after a loading state are registered before focus is restored.
    useLayoutEffect(() => {
        if (!openedRowId) {
            focusedRequest.current = undefined
            return
        }
        const scroller = scrollRef.current
        if (loading || !scroller) return
        const element = rowRefs.current?.get(openedRowId)
        const previous = focusedRequest.current
        if (previous?.id === openedRowId && previous.element === element) return
        if (!element) {
            focusedRequest.current = { id: openedRowId, element }
            onOpenedRowMissing?.(openedRowId)
            return
        }
        // Commit the roving tab stop before focusing, so the row's onFocus does not invoke keyboard scrolling.
        if (table.getState().focusedRow !== openedRowId) {
            table.setFocusedRow(openedRowId)
            return
        }
        focusedRequest.current = { id: openedRowId, element }
        restoreRowFocus(element, scroller)
    })
}
