import type { Row, RowData } from '@tanstack/react-table'
import type { ReactNode } from 'react'

export interface RowSelectionTooltipOptions<TData extends RowData> {
    getRowSelectionTooltip?: (row: Row<TData>) => ReactNode
    /**
     * What a row is called in its checkbox's name, "Select <label>" (WCAG 2.4.6, 4.1.2). Without it, the
     * text of the first data column with a header is used, and the row number when there is none.
     */
    getRowSelectionLabel?: (row: Row<TData>) => string | undefined
}

export interface RowSelectionTooltipRow<TData extends RowData> {
    getRowSelectionTooltip: () => ReturnType<NonNullable<RowSelectionTooltipOptions<TData>['getRowSelectionTooltip']>>
    getRowSelectionLabel: () => string | undefined
}
