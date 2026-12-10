import { flexRender, type Header } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import clsx from 'clsx'
import style from '../StyledTable.module.scss'
import { SortIndicator } from './SortIndicator'
import { ACTIONS_COLUMN_ID, INTERNAL_COLUMN_IDS, SELECT_COLUMN_ID, type StyledTableProps } from 'src/table/types'
import { getTableHeaderStyle } from 'src/table/helpers/getTableHeaderStyle'
import { useRootContext } from 'src/table/context/RootContext'
import { COMPACT_COLUMN_MAX_WIDTH } from 'src/table/helpers/columnSpacing'
import { hasFixedWidth } from 'src/table/helpers/columnSizingDefaults'
import { getSortPreview } from 'src/table/helpers/sortPreview'
import { headerLabelText } from 'src/table/helpers/headerLabel'
import { StyledTooltip } from 'src/table/shared-components/tooltip'
import { useHeaderTruncation } from './useHeaderTruncation'

export function TableHeaderCell<
    TData extends {
        id: string | number
    },
    TCustomData = Record<string, unknown>,
>({
    styledTableProps,
    header,
    tableCanResize = false,
    left,
    right,
    tableWidth,
    columnIndex,
}: {
    styledTableProps: StyledTableProps<TData, TCustomData>
    header: Header<TData, unknown>
    tableCanResize: boolean
    left: number
    right?: number
    tableWidth: number | null
    /** A centre header's index among the centre columns (ASMA-8875: the keys reveal the ones not rendered). */
    columnIndex?: number
}): JSX.Element {
    const { hideHeader = false, enableResizing = false, actions, customActionsNode } = styledTableProps
    const { isResizing, enableResizingFlag, disableResizingFlag } = useRootContext()

    const isFixed = header.column.columnDef.fixedLeft
    const isFixedRight = Boolean(header.column.columnDef.fixedRight)
    const isActionsColumn = header.column.id === ACTIONS_COLUMN_ID

    const hasActionsContent = Boolean(actions) || Boolean(customActionsNode)

    const hasActionsColumn = useMemo(
        () => header.headerGroup.headers.some((hdr) => hdr.id === ACTIONS_COLUMN_ID),
        [header.headerGroup.headers],
    )
    const hasFixedRightColumns = useMemo(
        () => header.headerGroup.headers.some((hdr) => Boolean(hdr.column.columnDef.fixedRight)),
        [header.headerGroup.headers],
    )
    const lastColumn = useMemo(
        () => header.headerGroup.headers[header.headerGroup.headers.length - (hasActionsColumn ? 2 : 1)],
        [header.headerGroup.headers, hasActionsColumn],
    )

    const canSort = header.column.getCanSort()
    const sortedDirection = header.column.getIsSorted()
    const sorting = header.getContext().table.getState().sorting
    const sortPreview = getSortPreview({
        sorted: sortedDirection,
        firstDirection: header.column.getFirstSortDir(),
        nextOrder: header.column.getNextSortingOrder(),
        isLastSortEntry: sorting[sorting.length - 1]?.id === header.column.id,
    })
    const ariaSort = canSort
        ? sortedDirection === 'asc'
            ? 'ascending'
            : sortedDirection === 'desc'
              ? 'descending'
              : 'none'
        : undefined

    const showResizeHandle =
        tableCanResize &&
        (!enableResizing ? header.id !== lastColumn?.id : true) &&
        header.column.getCanResize() &&
        !hasFixedWidth(header.column.columnDef) &&
        !INTERNAL_COLUMN_IDS.includes(header.column.id)

    // A label cut short by its column is shown in full in a tooltip (ASMA-8597, UX: Ana Rozimova). The text is the one the
    // column settings list the column by; with none known (a function header with no `pinnedHeaderText`) there is no tooltip.
    // It is visual only: the header's accessible name already holds the full text, so the tooltip does not describe the
    // sort button. It stays out of the way of a resize (the zone and the drag), and a hidden header has nothing to show.
    const labelText = headerLabelText(header.column.columnDef)
    const { rowRef, labelRef, truncated } = useHeaderTruncation(!hideHeader && Boolean(labelText?.trim()))
    // A pointer on the resize zone is about to resize, not read the label, so the tooltip leaves it be.
    const [overResizeZone, setOverResizeZone] = useState(false)
    const tooltipTitle = truncated && !header.column.getIsResizing() && !overResizeZone ? labelText : ''

    const content = (
        <div
            ref={rowRef}
            className={clsx(
                'ui:flex ui:items-center ui:justify-start',
                hideHeader ? style['hide-table-header'] : style['show-table-header'],
                canSort && style['sortable-column'],
                // The handle's 24px zone is reserved on the right, so nothing sits under it.
                showResizeHandle && style['has-resize-zone'],
                header.column.columnDef.className,
            )}
            role={canSort ? 'button' : undefined}
            // A header control (ASMA-8875): never a tab stop; the header row is (`useTableTabStops`), and the arrow keys
            // reach it. A hidden header has no stop at all, yet keeps its names and `aria-sort` in the accessibility tree
            // (ASMA-8702).
            tabIndex={canSort ? -1 : undefined}
            data-table-control={canSort ? '' : undefined}
            onClick={(e) => {
                const sortingHandler = header.column.getToggleSortingHandler()
                if (!isResizing && sortingHandler) {
                    sortingHandler(e)
                }
                disableResizingFlag()
            }}
            onKeyDown={
                canSort
                    ? (e) => {
                          if (e.key !== 'Enter' && e.key !== ' ') return
                          e.preventDefault()
                          const sortingHandler = header.column.getToggleSortingHandler()
                          if (!isResizing && sortingHandler) sortingHandler(e)
                          disableResizingFlag()
                      }
                    : undefined
            }
        >
            <div ref={labelRef} className={style['header-content']}>
                {flexRender(header.column.columnDef.header, header.getContext())}
            </div>
            {canSort && (
                <SortIndicator
                    sorted={sortedDirection}
                    firstDirection={header.column.getFirstSortDir()}
                    preview={sortPreview}
                />
            )}
            {showResizeHandle && (
                <div
                    {...{
                        onMouseEnter: () => setOverResizeZone(true),
                        onMouseLeave: () => setOverResizeZone(false),
                        onDoubleClick: () => header.column.resetSize(),
                        onMouseDown: (e) => {
                            e.stopPropagation()
                            enableResizingFlag()
                            header.getResizeHandler()(e)
                        },
                        onTouchStart: (e) => {
                            e.stopPropagation()
                            enableResizingFlag()
                            header.getResizeHandler()(e)
                        },
                        className: `${style['resizer']} ${header.column.getIsResizing() ? style['isResizing'] : ''}`,
                    }}
                />
            )}
        </div>
    )

    return (
        <th
            key={header.id}
            colSpan={header.colSpan}
            aria-sort={ariaSort}
            data-column-index={columnIndex}
            data-column-side={isFixedRight || isActionsColumn ? 'right' : undefined}
            className={clsx(
                style['t-cell'],
                !INTERNAL_COLUMN_IDS.includes(header.column.id) && header.column.getSize() > COMPACT_COLUMN_MAX_WIDTH && style['data-cell'],
                header.column.id === SELECT_COLUMN_ID && style['select-cell'],
                hideHeader && style['hide-header'],
                isActionsColumn && style['t-cell__actions'],
                isActionsColumn && (!hasActionsContent || hasFixedRightColumns) && style['t-cell__actions--no-shadow'],
                isFixed && style['t-cell__fixed'],
                isFixedRight && style['t-cell__fixed-right'],
            )}
            style={{
                ...getTableHeaderStyle({ enableResizing, header, tableWidth }),
                ...(isFixed && { left }),
                ...(isFixedRight && { right }),
            }}
        >
            <StyledTooltip title={tooltipTitle} describesTrigger={false}>
                {content}
            </StyledTooltip>
        </th>
    )
}
