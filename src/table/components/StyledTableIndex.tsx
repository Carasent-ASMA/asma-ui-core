import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DndContext, closestCenter, type DragEndEvent, type UniqueIdentifier } from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import { arrayMove } from '@dnd-kit/sortable'

import { cn } from 'src/table/helpers/cn'
import { RootContextProvider } from 'src/table/context/RootContext'
import { mobileView, useWindowWidthSize } from 'src/table/hooks/useWindowWidthSize.hook'

import type { StyledTableProps, TableState, ColumnSizingState } from '../types'
import { useStyledTable } from '../hooks/useStyledTable'
import { injectColumns } from '../helpers/injectColumns'

import { TableHeader } from './table-header/TableHeader'
import { TableBody } from './TableBody'
import { Fetching } from './Fetching'
import { TableFooter } from './table-footer/TableFooter'

import { useProxyHorizontalScrollSync } from './columns/helpers/useProxyHorizontalScrollSync'
import { useElementHeightPx } from 'src/hooks/useElementHeightPx'

import style from './StyledTable.module.scss'
import { useColumnVirtualizer } from 'src/table/hooks/useColumnVirtualizer'
import { useTableRestoration } from 'src/table/hooks/useTableRestoration'
import { useTableTabStops } from 'src/table/hooks/useTableTabStops'
import { handleTableKeyDown } from 'src/table/helpers/tableKeyboard'
import { handleTableContextMenu } from 'src/table/helpers/rowActionsMenu'

interface RowWithId {
    id: string | number
}

function DndProvider<TData extends RowWithId>({
    enabled,
    data,
    setData,
    children,
}: {
    enabled: boolean
    data: TData[]
    setData?: (callback: (data: TData[]) => TData[]) => void
    children: React.ReactNode
}) {
    const dataIds = useMemo<UniqueIdentifier[]>(() => data.map((d) => d.id), [data])

    const onDragEnd = (event: DragEndEvent) => {
        if (!enabled || !setData) return

        const { active, over } = event
        if (!active || !over || active.id === over.id) return

        setData((prev) => {
            const oldIndex = dataIds.indexOf(active.id)
            const newIndex = dataIds.indexOf(over.id)
            return arrayMove(prev, oldIndex, newIndex)
        })
    }

    if (!enabled) return <>{children}</>

    return (
        <DndContext
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={onDragEnd}
        >
            {children}
        </DndContext>
    )
}

function OverlayShell({
    enabled,
    className,
    children,
}: {
    enabled: boolean
    className?: string
    children: React.ReactNode
}) {
    if (!enabled) return <>{children}</>
    return <div className={className}>{children}</div>
}

export const StyledTable = <TData extends RowWithId, TCustomData = Record<string, unknown>>(
    props: StyledTableProps<TData, TCustomData> & {
        getColumnSizing?: (column_sizing: ColumnSizingState) => void
        getTableState?: (tableState: TableState) => void
        setData?: (callback: (data: TData[]) => TData[]) => void
    },
): JSX.Element => {
    const options = useMemo(() => {
        const resolvedProps = { ...props, rowHeight: props.rowHeight ?? 48 }

        return { ...resolvedProps, columns: injectColumns(resolvedProps) }
    }, [props])

    const { className, tableClassName, height, noRowsOverlay, data, enableDnd, setData, loading } = options

    const { table } = useStyledTable(options)

    const hasRows = data.length > 0
    const fetching = hasRows && !!loading
    const showNoRowsOverlay = !hasRows && !loading

    const windowWidth = useWindowWidthSize()
    const isMobileView = mobileView(windowWidth)
    const wantsStickyFooter = !!options.stickyFooter

    const canShowStickyFooter = wantsStickyFooter && !isMobileView
    const [hasInternalOverflow, setHasInternalOverflow] = useState(false)
    const wrapperRef = useRef<HTMLDivElement | null>(null)
    const noRowsContentRef = useRef<HTMLDivElement | null>(null)
    const noRowsOverlayTop = options.hideHeader ? 0 : 32

    const enableProxyHScroll = !canShowStickyFooter
    const { tableScrollRef, tableXRef, hScrollRef, hScrollContentRef } =
        useProxyHorizontalScrollSync(enableProxyHScroll)

    useLayoutEffect(() => {
        const host = canShowStickyFooter ? wrapperRef.current : (tableXRef.current ?? tableScrollRef.current)

        if (!host) {
            setHasInternalOverflow(false)
            return
        }

        const content = host.querySelector('table')

        const updateOverflow = () => {
            const nextHasOverflow = host.scrollWidth > host.clientWidth
            setHasInternalOverflow((prevHasOverflow) =>
                prevHasOverflow === nextHasOverflow ? prevHasOverflow : nextHasOverflow,
            )
        }

        updateOverflow()

        const resizeObserver = new ResizeObserver(updateOverflow)
        resizeObserver.observe(host)

        if (content) {
            resizeObserver.observe(content)
        }

        return () => {
            resizeObserver.disconnect()
        }
    }, [canShowStickyFooter, tableXRef, tableScrollRef])

    const { ref: containerRef, heightPx: rowsAreaPx } = useElementHeightPx<HTMLDivElement>()
    const { ref: inlineFooterRef, heightPx: inlineFooterHeightPx } = useElementHeightPx<HTMLDivElement>()

    const rowHeightPx = options.rowHeight ?? 48
    const visibleRows = table.getRowModel().rows.length
    const inlineHeaderHeightPx = options.hideHeader ? 0 : 32
    const inlineHScrollHeightPx = 12

    const rowsFit = useMemo(() => {
        if (rowHeightPx <= 0) return 0

        const reservedHeightPx = canShowStickyFooter
            ? 0
            : inlineHeaderHeightPx + inlineFooterHeightPx + inlineHScrollHeightPx
        const availableRowsAreaPx = Math.max(0, rowsAreaPx - reservedHeightPx)

        return Math.floor(availableRowsAreaPx / rowHeightPx)
    }, [
        canShowStickyFooter,
        inlineFooterHeightPx,
        inlineHeaderHeightPx,
        inlineHScrollHeightPx,
        rowHeightPx,
        rowsAreaPx,
    ])

    const isShortTable = !canShowStickyFooter && visibleRows > 0 && visibleRows <= rowsFit
    const shouldExpandEmptyBody = !canShowStickyFooter && showNoRowsOverlay

    const tableWrapperClass = cn(
        canShowStickyFooter
            ? style['table-wrapper']
            : isShortTable || shouldExpandEmptyBody
              ? style['table-wrapper--proxy-bottom']
              : style['table-wrapper--proxy'],
        fetching && style['table-wrapper-fetching'],
        showNoRowsOverlay && style['table-wrapper--no-rows'],
        className,
    )
    const scrollRef = canShowStickyFooter ? wrapperRef : tableScrollRef
    const rowRefs = useRef(new Map<string, HTMLTableRowElement>())
    const registerRowRef = useCallback((id: string, element: HTMLTableRowElement | null): void => {
        if (element) rowRefs.current.set(id, element)
        else rowRefs.current.delete(id)
    }, [])

    useTableRestoration({
        table, scrollRef, rowRefs,
        owner: canShowStickyFooter ? 'wrapper' : 'table',
        restoration: options.scrollRestoration,
        openedRowId: options.openedRowId,
        onOpenedRowMissing: options.onOpenedRowMissing,
        loading,
    })

    const { columnWindow, columnVirtualizer } = useColumnVirtualizer({ table, scrollRef, isMobileView })
    // Two tab stops for the whole table, the header's and the active row; the arrow keys reach the rest (ASMA-8875).
    const [tableTabStopsRef, isKeyboardOwner] = useTableTabStops(columnVirtualizer)

    useLayoutEffect(() => {
        const wrapper = wrapperRef.current
        const content = noRowsContentRef.current

        const clearHeight = () => wrapper?.style.removeProperty('--no-rows-content-height')

        if (!wrapper || !showNoRowsOverlay || !content) {
            clearHeight()
            return
        }

        const updateHeight = () =>
            wrapper.style.setProperty(
                '--no-rows-content-height',
                `${Math.ceil(content.getBoundingClientRect().height) + noRowsOverlayTop}px`,
            )

        updateHeight()

        const ro = new ResizeObserver(updateHeight)
        ro.observe(content)

        return () => {
            ro.disconnect()
            clearHeight()
        }
    }, [showNoRowsOverlay, noRowsOverlayTop])

    const TableMarkup = (
        <div className={style['table-content']}>
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the table hosts the keyboard of the
                composite (WAI-ARIA Grid, ASMA-8875): its rows and controls are what takes the focus, and their keys bubble
                here, after the controls' own handlers. The context-menu key's `contextmenu` opens the focused row's ⋮. */}
            <table
                ref={tableTabStopsRef}
                data-styled-table=''
                className={style['styled-table']}
                style={{ width: table.getTotalSize(), minWidth: '100%' }}
                // Only the outermost table takes the keys: a nested one leaves them to it (`useTableTabStops`).
                onKeyDown={isKeyboardOwner ? handleTableKeyDown : undefined}
                onContextMenu={isKeyboardOwner ? handleTableContextMenu : undefined}
            >
                <TableHeader
                    table={table}
                    styledTableProps={options}
                    tableCanResize={options.enableColumnResizing ?? true}
                    tableWidth={null}
                    columnWindow={columnWindow}
                />
                <TableBody registerRowRef={registerRowRef} table={table} styledTableProps={options} columnWindow={columnWindow} />
            </table>
            <Fetching fetching={!!fetching} />
        </div>
    )

    const NoRowsOverlay = showNoRowsOverlay ? (
        <div className={style['no-rows-overlay-container']} style={{ top: noRowsOverlayTop }}>
            <div ref={noRowsContentRef} className={style['no-rows-overlay-content']}>
                {noRowsOverlay}
            </div>
        </div>
    ) : null

    return (
        <RootContextProvider>
            <DndProvider enabled={!!enableDnd} data={data} setData={setData}>
                <div
                    ref={containerRef}
                    className={cn(style['asma-ui-table-styled-table'], tableClassName)}
                    data-x-overflow={hasInternalOverflow ? 'true' : 'false'}
                    style={{ height }}
                    data-scroll-area={options.scrollRestoration?.areaId}
                >
                    <OverlayShell enabled={canShowStickyFooter} className={style['table-shell']}>
                        <div ref={wrapperRef} className={tableWrapperClass}>
                            {canShowStickyFooter ? (
                                TableMarkup
                            ) : (
                                <div ref={tableScrollRef} className={cn(style['table-scroll'])}>
                                    <div
                                        ref={tableXRef}
                                        className={cn(style['table-x'], !isShortTable && style['table-x--fill-height'])}
                                    >
                                        {TableMarkup}
                                    </div>

                                    <div ref={hScrollRef} className={style['table-hscroll']} data-table-scroll-obstruction=''>
                                        <div ref={hScrollContentRef} className={style['table-hscroll__content']} />
                                    </div>

                                    <div
                                        ref={inlineFooterRef}
                                        data-table-scroll-obstruction=''
                                        className={cn(
                                            style['table-bottom'],
                                            isShortTable && style['table-bottom--sticky'],
                                        )}
                                    >
                                        <TableFooter
                                            table={table}
                                            styledTableProps={options}
                                            canShowStickyFooter={false}
                                        />
                                    </div>
                                </div>
                            )}

                            {NoRowsOverlay}
                        </div>
                    </OverlayShell>

                    {canShowStickyFooter && (
                        <TableFooter table={table} styledTableProps={options} canShowStickyFooter />
                    )}
                </div>
            </DndProvider>
        </RootContextProvider>
    )
}
