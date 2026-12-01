import type { TableScrollPosition } from '../types'
import { stickyBottomHeight } from './scrollFocusIntoView'

/** Coordinates belong to both a logical area and its layout's scroll owner. */
export const matchesScrollOwner = (
    position: TableScrollPosition,
    areaId: string,
    owner: TableScrollPosition['owner'],
): boolean => position.areaId === areaId && position.owner === owner
    && Number.isFinite(position.top) && Number.isFinite(position.left)

/**
 * Focus the row without the browser's scroll, then scroll it clear of the sticky header and bar below it (WCAG 2.4.11).
 * The clearance is measured here and applied as a temporary `scroll-margin` instead of a `scroll-padding` on the
 * scroller, which would also move the table when the user clicks or tabs into the header or footer.
 */
export const restoreRowFocus = (row: HTMLTableRowElement, scroller: HTMLElement): void => {
    // `focusVisible`: after a mouse click Chrome treats programmatic focus as pointer focus and would draw no ring (WCAG 2.4.7).
    row.focus({ preventScroll: true, focusVisible: true })
    const table = row.closest('table')
    const head = table?.tHead
    const headHeight = head && getComputedStyle(head).position === 'sticky' ? head.getBoundingClientRect().height : 0
    const bottomHeight = table ? stickyBottomHeight(table) : 0
    const { scrollMarginTop: prevTop, scrollMarginBottom: prevBottom } = row.style
    // Read the stylesheet's margin, not one a keyboard move left inline.
    row.style.scrollMarginTop = ''
    row.style.scrollMarginBottom = ''
    const margin = getComputedStyle(row)
    const marginTop = parseFloat(margin.scrollMarginTop) || 0
    const marginBottom = parseFloat(margin.scrollMarginBottom) || 0
    const bounds = scroller.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    const visibleTop = bounds.top + scroller.clientTop + headHeight
    const visibleBottom = bounds.top + scroller.clientTop + scroller.clientHeight - bottomHeight

    if (box.top - marginTop < visibleTop || box.bottom + marginBottom > visibleBottom) {
        row.style.scrollMarginTop = `${headHeight + marginTop}px`
        row.style.scrollMarginBottom = `${bottomHeight + marginBottom}px`
        row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    }
    row.style.scrollMarginTop = prevTop
    row.style.scrollMarginBottom = prevBottom
}
