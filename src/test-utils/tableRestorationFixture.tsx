import type { ColumnDef } from '@tanstack/react-table'
import { StyledTable } from 'src/table/components/StyledTableIndex'
import type { TableScrollRestoration } from 'src/table/types'

const data = Array.from({ length: 40 }, (_, index) => ({ id: `row-${index}`, name: `Participant ${index + 1}` }))
const columns: ColumnDef<(typeof data)[number]>[] = [{ accessorKey: 'name', header: 'Participant', size: 400 }]

export const RestorationTable = ({
    restoration, openedRowId, stickyFooter = true, loading, missing,
}: {
    restoration?: TableScrollRestoration
    openedRowId?: string | null
    stickyFooter?: boolean
    loading?: boolean
    missing?: (id: string) => void
}): JSX.Element => (
    <div style={{ height: 340, display: 'flex', width: '100%', maxWidth: 640 }}>
        <StyledTable
            columns={columns}
            data={loading ? [] : data}
            loading={loading}
            height='100%'
            tableClassName='flex-1 overflow-auto'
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
    const footer = scroller.querySelector<HTMLElement>('[data-table-scroll-obstruction]:last-child')
    const bottom = Math.min(box.top + scroller.clientHeight, footer?.getBoundingClientRect().top ?? Infinity)
    return rowBox.top >= Math.max(box.top, headBox.bottom) && rowBox.bottom <= bottom
}
