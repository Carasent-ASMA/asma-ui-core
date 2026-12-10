import type { Table } from '@tanstack/react-table'
import type { StyledTableRowProps } from '../types'
import { TableRow } from './TableRow'
import type { ColumnWindow } from 'src/table/hooks/useColumnVirtualizer'

const NO_SUB_ROWS: never[] = []

export function TableRows<
    TData extends {
        id: string | number
    },
    TCustomData = Record<string, unknown>,
>({
    styledTableProps,
    customSubRowData,
    registerRowRef,
    table,
    columnWindow,
}: {
    styledTableProps: StyledTableRowProps<TData, TCustomData>
    /** Every row's sub-rows. Read here, and each row is handed only its own (ASMA-9309). */
    customSubRowData?: Map<string, TCustomData[]>
    registerRowRef?: (id: string, element: HTMLTableRowElement | null) => void
    table: Table<TData>
    columnWindow: ColumnWindow
}): JSX.Element {
    const rows = styledTableProps.hideFooter ? table.getExpandedRowModel().rows : table.getRowModel().rows
    const hasFocusedRow = rows.some((row) => row.isFocused())

    return (
        <>
            {rows.map((row, index) => {
                return (
                    <TableRow
                        key={row.id}
                        registerRowRef={registerRowRef}
                        styledTableProps={styledTableProps}
                        subRows={customSubRowData ? (customSubRowData.get(row.original.id.toString()) ?? NO_SUB_ROWS) : undefined}
                        row={row}
                        index={index}
                        hasFocusedRow={hasFocusedRow}
                        columnWindow={columnWindow}
                    />
                )
            })}
        </>
    )
}
