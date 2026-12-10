import type { Meta } from '@storybook/react-vite'
import { type Table as TanstackTable } from '@tanstack/react-table'
import { useEffect, useRef, useState } from 'react'
import { StyledTypography } from 'src/components/data-display/typography'
import { SnackbarProvider } from 'src/components/feedback/snack-bar'
import { cn } from 'src/helpers'
import { StyledTable } from 'src/table/components/StyledTableIndex'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { getRowActions } from './components/styled-table/getRowActions'
import { RenderSubRows } from './components/styled-table/RenderSubRows'
import { useStyledTableColumns } from './components/styled-table/useTableColumns'
import { makeData, makeParticipantsData, type Participant, type Person } from './helpers/makeData'
import style from './StyledTableStories.module.scss'

const meta: Meta = {
    title: 'Table/TableV2',
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Tables](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=11291-102403).',
            },
        },
    },
    component: StyledTable,
    decorators: [(Story) => <SnackbarProvider><Story /></SnackbarProvider>],
    tags: [],
    argTypes: {},
    args: {
        columns: [],
        data: [],
    },
}

export default meta

const loadColumnVisibilityInitState = (basicData: Record<string, boolean>): Record<string, boolean> => {
    const localStorageColumnVisibility = localStorage.getItem('exampleColumnVisibility')
    let localStorageColumnVisibilityParsed: Record<string, boolean> | null = null
    localStorageColumnVisibility && (localStorageColumnVisibilityParsed = JSON.parse(localStorageColumnVisibility))
    return localStorageColumnVisibilityParsed || basicData
}

export const TableV2 = () => {
    const { columns } = useStyledTableColumns()

    const [data, setData] = useState<Person[]>([])
    const [loading, setLoading] = useState(false)
    const [participants, setParticipants] = useState<Map<string, Participant[]>>(new Map())
    const [globalFilter, setGlobalFilter] = useState('')
    const [rowSelection, setRowSelection] = useState({})

    const tableRef = useRef<TanstackTable<Person>>(null)

    const [columnsVisibility, setColumnsVisibility] = useState<Record<string, boolean>>(() => {
        return loadColumnVisibilityInitState({
            firstName: false,
            select: false,
        })
    })

    useEffect(() => {
        localStorage.setItem('exampleColumnVisibility', JSON.stringify(columnsVisibility))
    }, [columnsVisibility])

    useEffect(() => {
        setLoading(true)
        setTimeout(() => {
            setData(makeData(100, 5))
            setLoading(false)
        }, 1500)
    }, [])

    useEffect(() => {
        data.forEach((row) => {
            const participants = makeParticipantsData(5)
            setParticipants((prev) => new Map(prev.set(row.id, participants)))
        })
    }, [data])

    // useEffect(() => {
    //     console.info('->>', tableRef?.current?.getSelectedRowModel().rowsById)
    //     const rows = Object.keys(tableRef?.current?.getSelectedRowModel().rowsById || {})
    //     console.info('rows', rows)
    // }, [rowSelection])

    return (
        <div className='ui:mx-auto ui:max-w-[1200px] ui:flex ui:flex-col ui:gap-10'>
            <div className='ui:flex ui:justify-between ui:gap-5'>
                <StyledTypography variant='h6'>Standard Table</StyledTypography>
                <input
                    value={globalFilter ?? ''}
                    onChange={(e) => setGlobalFilter(String(e.target.value))}
                    className='ui:p-2 font-lg ui:shadow ui:border border-block'
                    placeholder='Search all columns...'
                />
                <StyledButton
                    dataTest='test'
                    onClick={() =>
                        tableRef.current?.setColumnVisibility((old) => ({
                            ...old,
                            select: !old['select'],
                        }))
                    }
                >
                    Toggle row selection
                </StyledButton>
            </div>
            <StyledTable<Person, Participant>
                // data={data.splice(0, 49)}
                // hideFooter
                //enableDnd
                //disableDndForRow={() => true}
                //customDndColumnProps={{
                //    cell({ row }) {
                //        return <RowDragHandleCell disabled rowId={row.id} />
                //    },
                //}}
                enableColumnResizing={true}
                columnResizeMode='onChange'
                defaultColumn={{
                    maxSize: 600,
                }}
                persistColumnOrderKey='ColumnOrderKey'
                focusable
                data={data}
                stickyHeader
                className='ui:h-[calc(100vh-170px)]'
                locale='no'
                tableInstanceRef={tableRef}
                actions={(row) => {
                    return row.original.progress > 50
                        ? getRowActions(row)
                        : [
                            {
                                label: 'Test action',
                                hide: true,
                            },
                            //   {
                            //       label: 'Toggle sub row',
                            //       className: 'text-amber-700',
                            //       onClick: () => row.getToggleExpandedHandler()(),
                            //   },
                        ]
                }}
                rowActionsState={(row) => {
                    if (row.original.progress > 80) {
                        return { state: 'disabled', tooltipTitle: 'Actions disabled for progress > 80' }
                    }
                    if (row.original.progress < 10) {
                        return { state: 'hidden' }
                    }
                    return { state: 'enabled' }
                }}
                customActionsNode={(cell) => (
                    <StyledButton
                        size='small'
                        dataTest='custom-button-action'
                        onMouseDown={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                        }}
                        onMouseUp={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                        }}
                        onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                        }}
                    >
                        {cell.row.original.firstName}
                    </StyledButton>
                )}
                columns={columns}
                // headerPin={false}
                loading={loading}
                customSubRowData={participants}
                initialState={{
                    columnVisibility: columnsVisibility,
                }}
                customActionsColumnProps={{
                    size: 160,
                }}
                state={{
                    globalFilter,
                    rowSelection,
                    columnVisibility: columnsVisibility,
                }}
                expandArrow={true}
                textExpandArrow={true}
                onRowSelectionChange={(e) => {
                    setRowSelection(e)
                }}
                onRowClick={(e, row) => {
                    console.info('e', e, structuredClone(row.original))
                }}
                enableGlobalFilter={true}
                enableRowSelection={true}
                getRowCanExpand={(row) => row.original.progress < 50}
                onGlobalFilterChange={setGlobalFilter}
                onColumnVisibilityChange={(e) => {
                    setColumnsVisibility(e)
                }}
                // getSubRows={(row) => row.subRows}
                renderSubRows={(data) => <RenderSubRows subRows={data.rows} rowHeight={60} />}
                getRowClassName={(row) => cn(row.original.progress > 50 && style['high-progress'])}
                noRowsOverlay={
                    <div className='ui:flex ui:h-full ui:w-full ui:items-center ui:justify-center'>
                        <div className='ui:flex ui:flex-col ui:items-center'>No recipients found</div>
                    </div>
                }
                rowHeight={48}
                pageSize={20}
                // getRowId={(row: Person, _index: number, parent?: Row<Person>) =>
                //     parent ? `abrakadabra${_index}` : _index.toString()
                // }
                footer={(table) => {
                    return <div>columns - {table.getAllColumns().length}</div>
                }}
                stickyFooter
            />
        </div>
    )
}

// axe: empty-table-header (table header cell has no text). ASMA-8136 allowlist - see docs/a11y-allowlist.md
TableV2.parameters = { a11y: { test: 'todo' } }
