import type { ColumnDef } from '@tanstack/react-table'
import { StyledTable } from 'src/table/components/StyledTableIndex'
import type { TableScrollRestoration } from 'src/table/types'

const data = Array.from({ length: 40 }, (_, index) => ({ id: `row-${index}`, name: `Participant ${index + 1}` }))
const columns: ColumnDef<(typeof data)[number]>[] = [{ accessorKey: 'name', header: 'Participant', size: 400 }]

export const RestorationTable = ({
    restoration, openedRowId, stickyFooter = true, loading, missing, search = '',
}: {
    restoration?: TableScrollRestoration
    openedRowId?: string | null
    stickyFooter?: boolean
    loading?: boolean
    missing?: (id: string) => void
    /** Keeps only the rows whose name contains this text, as a page filter would. */
    search?: string
}): JSX.Element => (
    <div style={{ height: 340, display: 'flex', width: '100%', maxWidth: 640 }}>
        <StyledTable
            columns={columns}
            data={loading ? [] : data.filter((row) => row.name.includes(search))}
            loading={loading}
            height='100%'
            tableClassName='ui:flex-1 ui:overflow-auto'
            stickyHeader
            stickyFooter={stickyFooter}
            pageSize={40}
            headerPin={false}
            scrollRestoration={restoration}
            openedRowId={openedRowId}
            onOpenedRowMissing={missing}
            footer={() => <span>40 participants</span>}
        />
    </div>
)

export const restoredRow = (root: ParentNode, id: string): HTMLTableRowElement => {
    const row = [...root.querySelectorAll<HTMLTableRowElement>('tr[data-table-row]')].find((element) => element.id === id)
    if (!row) throw new Error(`Missing rendered row ${id}`)
    return row
}

export const rowClearsStickyBars = (row: HTMLTableRowElement): boolean => {
    let scroller = row.parentElement
    while (scroller && !['auto', 'scroll'].includes(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
    if (!scroller) throw new Error('Missing scroll owner')
    const box = scroller.getBoundingClientRect()
    const rowBox = row.getBoundingClientRect()
    const headBox = row.closest('table')!.tHead!.getBoundingClientRect()
    const bars = [...scroller.querySelectorAll<HTMLElement>('*')].filter(
        (element) => !element.closest('table') && getComputedStyle(element).position === 'sticky',
    )
    const bottom = Math.min(box.top + scroller.clientHeight, ...bars.map((bar) => bar.getBoundingClientRect().top))
    return rowBox.top >= Math.max(box.top, headBox.bottom) && rowBox.bottom <= bottom
}
