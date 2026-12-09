import type { Table } from '@tanstack/react-table'
import type { StyledTableRowProps } from '../types'
import { TableRow } from './TableRow'
import type { ColumnWindow } from 'src/table/hooks/useColumnVirtualizer'

export function TableRows<
    TData extends {
        id: string | number
    },
    TCustomData = Record<string, unknown>,
>({
    styledTableProps,
    registerRowRef,
    table,
    columnWindow,
}: {
    styledTableProps: StyledTableRowProps<TData, TCustomData>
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
