import type { Table } from '@tanstack/react-table'
import type { StyledTableProps } from '../types'
import { TableSkeleton } from './TableSkeleton'
import { TableRows } from './TableRows'
import style from './StyledTable.module.scss'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { ColumnWindow } from 'src/table/hooks/useColumnVirtualizer'

export function TableBody<
    TData extends {
        id: string | number
    },
    TCustomData = Record<string, unknown>,
>({
    table,
    styledTableProps,
    registerRowRef,
    columnWindow,
}: {
    table: Table<TData>
    styledTableProps: StyledTableProps<TData, TCustomData>
    registerRowRef?: (id: string, element: HTMLTableRowElement | null) => void
    columnWindow: ColumnWindow
}): JSX.Element | null {
    const { columns, data, loading, enableDnd, rowHeight } = styledTableProps
    // Rows never read `data`, and a row that is not re-rendered keeps its props alive: handing them the list made
    // every such row hold an earlier render's whole `data` array (ASMA-9309). The sub-rows of every row likewise: each
    // row gets only its own, from `TableRows`. See `StyledTableRowProps`.
    const { data: _data, customSubRowData, ...rowTableProps } = styledTableProps
    const colSpan = table.getAllLeafColumns().length || columns.length || 1

    if (loading && data.length === 0) {
        return (
            <tbody className={style['tbody']}>
                <TableSkeleton colSpan={colSpan} rowHeight={rowHeight} />
            </tbody>
        )
    }

    if (data.length === 0) {
        return null
    }

    return (
        <tbody className={style['tbody']}>
            {enableDnd ? (
                <SortableContext items={data} strategy={verticalListSortingStrategy}>
                    <TableRows registerRowRef={registerRowRef} table={table} styledTableProps={rowTableProps} customSubRowData={customSubRowData} columnWindow={columnWindow} />
                </SortableContext>
            ) : (
                <TableRows registerRowRef={registerRowRef} table={table} styledTableProps={rowTableProps} customSubRowData={customSubRowData} columnWindow={columnWindow} />
            )}
        </tbody>
    )
}
