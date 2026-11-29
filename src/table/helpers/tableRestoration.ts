import type { TableScrollPosition } from '../types'

/** Coordinates belong to both a logical area and its layout's scroll owner. */
export const matchesScrollOwner = (
    position: TableScrollPosition,
    areaId: string,
    owner: TableScrollPosition['owner'],
): boolean => position.areaId === areaId && position.owner === owner
    && Number.isFinite(position.top) && Number.isFinite(position.left)

export const restoreRowFocus = (row: HTMLTableRowElement, scroller: HTMLElement): void => {
    row.focus({ preventScroll: true })
    const bounds = scroller.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    const padding = getComputedStyle(scroller)
    const margin = getComputedStyle(row)
    const top = bounds.top + scroller.clientTop + (parseFloat(padding.scrollPaddingTop) || 0)
    const bottom = bounds.top + scroller.clientTop + scroller.clientHeight - (parseFloat(padding.scrollPaddingBottom) || 0)

    if (box.top - (parseFloat(margin.scrollMarginTop) || 0) < top
        || box.bottom + (parseFloat(margin.scrollMarginBottom) || 0) > bottom) {
        row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    }
}
