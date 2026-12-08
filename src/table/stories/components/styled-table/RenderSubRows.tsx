import { useState } from 'react'
import type { Participant } from '../../helpers/makeData'
import { useTableSubRowsColumns } from './useTableSubRowsColumns'
import { StyledTable } from '../../../components/StyledTableIndex'

export const RenderSubRows: React.FC<{ subRows: Participant[]; rowHeight: number }> = ({ subRows, rowHeight }) => {
    const { columns } = useTableSubRowsColumns()
    const [rowSelection, setRowSelection] = useState({})

    if (!subRows) return null

    return (
        <tr
            className='ui:relative ui:top-0'
            style={{
                height: `${subRows.length * (rowHeight + 0.8)}px`,
            }}
        >
            <td className='ui:border-b-delta-300 ui:absolute ui:inset-x-0 ui:top-0 ui:flex ui:h-full ui:overflow-hidden ui:border-b ui:border-solid ui:p-0'>
                <div className='ui:m-0 ui:w-full ui:p-0'>
                    <StyledTable<Participant>
                        data={subRows}
                        columns={columns}
                        rowHeight={rowHeight}
                        initialState={{
                            columnVisibility: {
                                select: true,
                                fullName: true,
                            },
                        }}
                        className='ui:w-fit'
                        // enableResizing
                        state={{
                            rowSelection,
                        }}
                        onRowSelectionChange={(e) => {
                            setRowSelection(e)
                        }}
                        actions={(subRow) => [
                            {
                                label: 'Original',
                                onClick: () => console.info('original:', structuredClone(subRow.original)),
                            },
                        ]}
                        hideFooter
                        hideHeader
                    />
                </div>
            </td>
        </tr>
    )
}
