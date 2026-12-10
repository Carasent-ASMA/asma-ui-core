/*
 * The React Compiler rules never checked this hook: they skipped it for calling TanStack's `useReactTable`, which they know
 * cannot be memoised. It now calls `useLiveDataReactTable` (ASMA-9309), which is that same hook and cannot be memoised either,
 * but the rules do not know it by name. The patterns they report are TanStack's own and were here before: the table is mutated
 * during render, and refs are filled during render (see `sortingTableRef`). Hence these three rules are off for this file.
 */
/* eslint-disable react-hooks/refs, react-hooks/immutability, react-hooks/preserve-manual-memoization */
import {
    type ColumnOrderState,
    type ColumnResizeMode,
    type ColumnSizingState,
    type SortingState,
    type Table,
    type VisibilityState,
    getCoreRowModel,
    getExpandedRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    getPaginationRowModel,
} from '@tanstack/react-table'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SELECT_COLUMN_ID, type StyledTableProps } from '../types'
import { ExpandedRowsFeature } from 'src/table/custom-features/expand-rows'
import { FocusedRowsFeature } from 'src/table/custom-features/focus-rows/FocusRowsFeature'
import { OrderColumnsFeature } from 'src/table/custom-features/order-columns/OrderColumnsFeature'
import { usePersistColumnOrder } from '../custom-features/order-columns/usePersistColumnOrder'
import { usePersistedColumnOrder } from 'src/table/custom-features/order-columns/usePersistedColumnOrder'

import { DEFAULT_TABLE_PAGE_SIZE, getPersistedPageSizeKey, usePersistedPageSize } from './usePersistedPageSize'
import {
    columnSizingSignature,
    getColumnSizingStorageKey,
    serializeColumnSizing,
    usePersistedColumnSizing,
} from './useColumnSizingPersistence'
import {
    getSortingStorageKey,
    readSortingFromStorage,
    savesSorting,
    serializeSorting,
    sortingSignature,
} from './usePersistedSorting'
import { usePersistedStateWriter } from './usePersistedStateWriter'
import { useColumnLayoutReconcile, useColumnLayoutWriter, useSavedColumnLayout } from './useColumnLayoutPersistence'
import { normalizeDefaultColumnOrder, resetHideableColumns } from '../custom-features/order-columns/columnLayout'
import { RowSelectionTooltipFeature } from 'src/table/custom-features/row-selection-tooltip/RowSelectionTooltipFeature'
import { getLeafColumnInfos } from '../helpers/columnIds'
import { resolveColumnSizingDefaults } from '../helpers/columnSizingDefaults'
import {
    createStyledDefaultSortingFn,
    resolveSortUndefinedDefaults,
    STYLED_DEFAULT_SORTING_FN,
} from '../helpers/defaultSortingFn'
import { tableStorage } from '../helpers/tableStorage'
import { defaultGetRowId, mergeOptionsWithLiveData, readDataFrom, type LiveTableData } from '../helpers/liveTableData'
import { useLiveDataReactTable } from './useLiveDataReactTable'

const NO_SORTING: SortingState = []
const NO_COLUMN_SIZING: ColumnSizingState = {}
const NO_COLUMN_ORDER: ColumnOrderState = []
/** An app that owns the visibility and declares no defaults shows every column by default. */
const NO_COLUMN_VISIBILITY: VisibilityState = {}
/**
 * How a column follows the pointer while it is resized (ASMA-8597): live, as the user drags, unlike TanStack's own default
 * `'onEnd'`, which keeps the width until the button is released and then jumps. The one place the default is set; a table's
 * own `columnResizeMode` (`'onEnd'` included) wins because it is spread after it. Saved widths are written when a drag ends
 * whichever mode is used (`settled` below).
 */
const DEFAULT_COLUMN_RESIZE_MODE: ColumnResizeMode = 'onChange'
/** What a table opens with when the app declares no visibility: the select column is hidden until the app shows it. */
const DEFAULT_COLUMN_VISIBILITY: VisibilityState = { [SELECT_COLUMN_ID]: false }

const createLiveData = <TData,>(): LiveTableData<TData> => ({ current: [] })

/**
 * TanStack caches each row's accessor values and rebuilds the rows only when the identity of `data` changes. Label columns
 * read the current language in their accessors, so a language switch (a new `locale`, the same data) would keep sorting
 * by the old language's cached values. A new array for a new locale makes TanStack rebuild the rows (ASMA-8698). Row ids,
 * selection, expanded rows, focus and sorting are keyed by row id, so they survive the rebuild.
 *
 * A hook of its own so that the function below, which reads `data`, is not created in `useStyledTable`'s scope (ASMA-9309).
 */
const useRowsForLocale = <TData,>(data: TData[], locale: string | undefined): TData[] =>
    // `locale` is not read in the callback: it is the reason for the new array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useMemo(() => data.slice(), [data, locale])

export const useStyledTable = <
    TData extends {
        id: string | number
    },
    TCustomData = Record<string, unknown>,
>(
    props: StyledTableProps<TData, TCustomData>,
): { table: Table<TData> } => {
    // Never compiled, as when it called TanStack's `useReactTable` (see the top of the file).
    'use no memo'

    const {
        columns,
        data,
        initialState,
        pageSize,
        enableRowSelection,
        tableInstanceRef,
        locale,
        persistColumnOrderKey,
        uniqueKey,
        // Ours, not TanStack's: they must never reach `useReactTable` through `...rest`.
        persistSorting,
        persistColumnLayout,
        legacyColumnVisibilityKey,
        defaultColumnVisibility: appDefaultColumnVisibility,
        defaultColumn,
        // The rows' sub-rows (ASMA-9309): TanStack never reads them, and its options are kept by every column, row and cell
        // it builds, so an old options object held that load's whole sub-row map.
        customSubRowData: _customSubRowData,
        renderSubRows: _renderSubRows,
        ...rest
    } = props

    // What Reset columns and the storage rule treat as "the default" comes from the props of this render,
    // never from `table.initialState`, which holds the saved state (ASMA-8597, trap A).
    const defaultSorting = initialState?.sorting ?? NO_SORTING
    const defaultColumnSizing = initialState?.columnSizing ?? NO_COLUMN_SIZING

    // Resizing is on in every table unless it passes `enableColumnResizing={false}` (D15). Widths are saved only when the
    // app wrote the prop as `true` (D17), so a table that gets resizing from the default resizes in memory only.
    const canResize = props.enableColumnResizing ?? true
    const savesWidths = props.enableColumnResizing === true
    // The default widths (D16, DEC-NARROW) are resolved on the definitions, before TanStack sees them. So is
    // `sortUndefined: false` (P2f), which only the columns that sort with the default comparison get.
    const sizedColumns = useMemo(
        () =>
            resolveSortUndefinedDefaults(
                resolveColumnSizingDefaults(columns, { defaultColumn, enableSorting: rest.enableSorting, canResize }),
                defaultColumn,
            ),
        [columns, defaultColumn, rest.enableSorting, canResize],
    )
    const leafColumns = getLeafColumnInfos(columns, {
        defaultColumn,
        enableSorting: rest.enableSorting,
        enableMultiSort: rest.enableMultiSort,
        enableHiding: rest.enableHiding,
    })

    // Per-user column order and visibility, behind an explicit opt-in (ASMA-8695). A table that does not opt in keeps the
    // unscoped `persistColumnOrderKey` and the visibility its app owns, exactly as before (REQ-08).
    const layoutOptedIn = persistColumnLayout === true
    const definitionIds = leafColumns.map((column) => column.id)
    // The app's order with the columns it does not name at their definition position (DEC-03), as in a saved order.
    const defaultColumnOrder = normalizeDefaultColumnOrder(initialState?.columnOrder ?? NO_COLUMN_ORDER, definitionIds)
    const defaultColumnVisibility = initialState?.columnVisibility ?? DEFAULT_COLUMN_VISIBILITY
    const savedLayout = useSavedColumnLayout({
        enabled: layoutOptedIn,
        uniqueKey,
        legacyOrderKey: persistColumnOrderKey,
        legacyVisibilityKey: legacyColumnVisibilityKey,
        columns: leafColumns,
        defaultOrder: defaultColumnOrder,
        defaultVisibility: defaultColumnVisibility,
    })

    const columnOrder = usePersistedColumnOrder(layoutOptedIn ? undefined : persistColumnOrderKey)
    const columnSizingKey = savesWidths ? uniqueKey : undefined
    const columnSizingStorageKey = getColumnSizingStorageKey(columnSizingKey)
    const persistedColumnSizing = usePersistedColumnSizing(columnSizingKey, defaultColumnSizing)
    // Sorting is saved whenever the table has a key to save it under (ASMA-8698), unless it opts out with `persistSorting={false}`
    // or the app owns the state: `state.sorting`, or an `onSortingChange` that TanStack calls instead of updating it (`savesSorting`).
    const controlledSorting = rest.state?.sorting !== undefined || rest.onSortingChange !== undefined
    const sortingStorageKey = savesSorting({ uniqueKey, persistSorting, controlled: controlledSorting })
        ? getSortingStorageKey(uniqueKey)
        : undefined
    const persistedSorting = useMemo(
        () =>
            sortingStorageKey
                ? readSortingFromStorage(uniqueKey, {
                      sortableColumns: leafColumns.filter((column) => column.canSort),
                      maxMultiSortColCount: rest.maxMultiSortColCount,
                  })
                : undefined,
        // Read once per key; the columns of that render are the ones the saved sort is checked against.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [sortingStorageKey],
    )
    const persistedPageSize = usePersistedPageSize(uniqueKey)
    const resolvedPageSize = persistedPageSize ?? pageSize ?? DEFAULT_TABLE_PAGE_SIZE

    // The default comparison (ASMA-8597, P2f). It reads the direction of the column it compares from the table that sorts,
    // through this ref, which is filled right after `useReactTable` below: not the app's optional `tableInstanceRef`, and
    // not the sorting array of the render that registered the function, which is out of date by the next click.
    //
    // Why writing it during render is safe (DeepSeek's audit of #340): a `useRef` value lives on the component instance, not
    // on one render, so a write from a render that React later discards is not undone. It does no harm, because
    // `useReactTable` creates its table in a `useState` initialiser: the table of this instance never changes, and every
    // write, a discarded render's included, puts that same table into the ref. TanStack itself updates that table's options
    // during render. The comparison below reads only this instance's table, and the direction live from `table.getState()`
    // each time it runs. Pinned by the two-tables test in `StyledTable.defaultSort.interaction.test.tsx`.
    const sortingTableRef = useRef<Table<TData> | undefined>(undefined)
    const styledDefaultSortingFn = useMemo(() => createStyledDefaultSortingFn<TData>(() => sortingTableRef.current), [])
    // The default comparison, unless the app's own `defaultColumn` names one. It carries no `sortUndefined`: TanStack merges
    // `defaultColumn` under every column, so that would reach columns with their own `sortingFn` too. The columns that sort
    // with the default get `sortUndefined: false` on their definitions instead (`resolveSortUndefinedDefaults`). Memoised so
    // that TanStack's default column definition, which is derived from this, is not rebuilt on every render.
    const tableDefaultColumn = useMemo(
        () => ({ ...defaultColumn, sortingFn: defaultColumn?.sortingFn ?? STYLED_DEFAULT_SORTING_FN }),
        [defaultColumn],
    )

    const rows = useRowsForLocale(data, locale)

    // TanStack's options read the rows through this holder instead of holding them (ASMA-9309): see `liveTableData`.
    // Nothing in this hook may create a function that reads `data` or `rows`, or that function, sharing the hook's scope,
    // would hold them again; `useRowsForLocale` and `defaultGetRowId` live outside it for that reason.
    const [liveData] = useState<LiveTableData<TData>>(createLiveData)
    liveData.current = rows
    const mergeOptions = useMemo(
        () => mergeOptionsWithLiveData(liveData, rest.mergeOptions),
        [liveData, rest.mergeOptions],
    )

    const table = useLiveDataReactTable(
        readDataFrom(
            {
                _features: [ExpandedRowsFeature, FocusedRowsFeature, OrderColumnsFeature, RowSelectionTooltipFeature],
                columns: sizedColumns,
                data: rows,
                meta: { locale: locale ?? 'en' },
                initialState: {
                    pagination: { pageIndex: 0, pageSize: resolvedPageSize },
                    columnVisibility: {
                        ...initialState?.columnVisibility,
                        [SELECT_COLUMN_ID]: false,
                    },
                    ...(columnOrder && { columnOrder }),
                    ...initialState,
                    // A table that opted in with `persistColumnLayout` also lets a saved order and saved visibility beat the app's
                    // (ASMA-8695, REQ-02); any other table keeps its order of precedence (REQ-08).
                    ...(layoutOptedIn && defaultColumnOrder.length > 0 && { columnOrder: defaultColumnOrder }),
                    ...(savedLayout.order && { columnOrder: savedLayout.order }),
                    ...(savedLayout.visibility && { columnVisibility: savedLayout.visibility }),
                    // Saved values beat the app's own, widths and sorting alike (ASMA-8597, trap B). Sorting is
                    // tested with `!== undefined` so a saved `[]` (sorting turned off) beats a non-empty default.
                    ...(persistedColumnSizing && { columnSizing: persistedColumnSizing }),
                    ...(persistedSorting !== undefined && { sorting: persistedSorting }),
                },
                enableRowSelection,
                getCoreRowModel: getCoreRowModel(),
                getExpandedRowModel: getExpandedRowModel(),
                getFilteredRowModel: getFilteredRowModel(),
                getSortedRowModel: getSortedRowModel(),
                getPaginationRowModel: getPaginationRowModel(),
                getRowId: rest.getRowId ?? defaultGetRowId<TData>,
                defaultColumn: tableDefaultColumn,
                columnResizeMode: DEFAULT_COLUMN_RESIZE_MODE,
                ...rest,
                // After `...rest`, so the resolved default is what TanStack gets whether or not the app passed the prop (D15).
                enableColumnResizing: canResize,
                // The same, for the sorting functions: ours is kept beside the app's own, which stay available to its columns.
                sortingFns: { [STYLED_DEFAULT_SORTING_FN]: styledDefaultSortingFn, ...rest.sortingFns },
                // After `...rest` too: an app's own `mergeOptions` runs inside this one.
                mergeOptions,
            },
            liveData,
        ),
        liveData,
    )

    sortingTableRef.current = table

    // TanStack re-sorts only when the sorting or the rows change, and the text order depends on the locale too. So when the
    // locale of a table that stays mounted changes, the current sorting is set again as a new array, which has the same
    // content and a new identity, and the rows sort again in the new language. The first mount has nothing to redo, and an
    // unsorted table has nothing to sort.
    const sortLocale = table.options.meta?.locale
    const previousSortLocaleRef = useRef(sortLocale)

    useEffect(() => {
        if (previousSortLocaleRef.current === sortLocale) return

        previousSortLocaleRef.current = sortLocale

        if (table.getState().sorting.length > 0) table.setSorting((previous) => [...previous])
    }, [sortLocale, table])

    if (tableInstanceRef) {
        tableInstanceRef.current = table
    }

    usePersistColumnOrder(table, layoutOptedIn ? undefined : persistColumnOrderKey, {
        saved: columnOrder,
        defaultOrder: initialState?.columnOrder,
        controlled: rest.state?.columnOrder !== undefined,
    })

    // Brings the state in step with new columns and changed defaults before anything is saved (ASMA-8695).
    const reconcilingLayout = useColumnLayoutReconcile(table, {
        enabled: layoutOptedIn,
        definitionIds,
        defaultOrder: defaultColumnOrder,
        defaultVisibility: defaultColumnVisibility,
        controlledVisibility: rest.state?.columnVisibility !== undefined,
    })

    useColumnLayoutWriter(table, {
        saved: savedLayout,
        reconciling: reconcilingLayout,
        defaultOrder: defaultColumnOrder,
        defaultVisibility: defaultColumnVisibility,
        controlledVisibility: rest.state?.columnVisibility !== undefined,
    })

    const controlsVisibility = rest.state?.columnVisibility !== undefined || rest.onColumnVisibilityChange !== undefined
    // The visibility Reset columns puts back, and the column settings dot compares with, on a table that does not opt in
    // (designer ruling 2026-12-08, ASMA-8597): the defaults its app declares; else, on a table that leaves the visibility to
    // `StyledTable`, its `initialState`; else, where the app owns the visibility and declares none, every column shown.
    const resetColumnVisibility =
        appDefaultColumnVisibility ?? (controlsVisibility ? NO_COLUMN_VISIBILITY : defaultColumnVisibility)

    useEffect(() => {
        if (import.meta.env.DEV && layoutOptedIn && controlsVisibility) {
            console.warn(
                'StyledTable: `persistColumnLayout` saves and restores the visibility itself, so do not pass `state.columnVisibility` or `onColumnVisibilityChange`; declare the defaults in `initialState.columnVisibility`.',
            )
        }
    }, [layoutOptedIn, controlsVisibility])

    usePersistedStateWriter<SortingState>({
        storageKey: sortingStorageKey,
        state: table.getState().sorting,
        defaultValue: defaultSorting,
        saved: persistedSorting,
        // A table that owns `state.sorting` loads the new key's sort through `usePersistedSorting`.
        controlled: controlledSorting,
        toSignature: sortingSignature,
        toStorage: serializeSorting,
        applyState: (sorting) => table.setSorting(sorting),
    })

    usePersistedStateWriter<ColumnSizingState>({
        storageKey: columnSizingStorageKey,
        state: table.getState().columnSizing,
        defaultValue: defaultColumnSizing,
        saved: persistedColumnSizing,
        // Widths are saved when a drag ends, never during it.
        settled: !table.getState().columnSizingInfo.isResizingColumn,
        toSignature: columnSizingSignature,
        toStorage: serializeColumnSizing,
        applyState: (columnSizing) => table.setColumnSizing(columnSizing),
    })

    // What the column settings dot compares with (ASMA-8695, DEC-05): the table's own defaults where it saves the layout itself,
    // and otherwise the definition order and the visibility Reset columns puts back.
    table.columnLayoutDefaults = layoutOptedIn
        ? { order: defaultColumnOrder, visibility: defaultColumnVisibility }
        : { order: NO_COLUMN_ORDER, visibility: resetColumnVisibility }

    // Reset columns (ASMA-8597, REQ-008): order and widths go back to the defaults of this render, and
    // sorting does too on a table that saves it (ASMA-8698). The visibility goes back too: the whole state on a table with
    // `persistColumnLayout` (ASMA-8695, OQ-02), and on any other table the columns the user can show or hide (designer ruling
    // 2026-12-08). Pinning, page size, selection and expansion are left alone. Assigned on every render so it always sees the
    // current defaults.
    table.resetColumnSettings = () => {
        table.setColumnOrder(layoutOptedIn ? defaultColumnOrder : [])
        table.setColumnSizing(defaultColumnSizing)

        if (layoutOptedIn) {
            table.setColumnVisibility(defaultColumnVisibility)
        } else {
            resetHideableColumns(table, resetColumnVisibility)
        }

        if (sortingStorageKey) {
            table.setSorting(defaultSorting)
        }

        // An opted-in table without a per-user key does not own the old keys: it neither migrates nor deletes them.
        const hasLayoutKeys = layoutOptedIn && savedLayout.orderKey !== undefined
        const layoutStorageKeys = hasLayoutKeys
            ? [savedLayout.orderKey, savedLayout.visibilityKey, persistColumnOrderKey, legacyColumnVisibilityKey]
            : []
        const unscopedOrderKey = layoutOptedIn ? undefined : persistColumnOrderKey

        for (const storageKey of [sortingStorageKey, columnSizingStorageKey, unscopedOrderKey, ...layoutStorageKeys]) {
            if (storageKey) tableStorage.remove(storageKey)
        }
    }

    const storageKey = getPersistedPageSizeKey(uniqueKey)
    const pageSizeState = table.getState().pagination?.pageSize
    const hydratedStorageKeyRef = useRef<string | undefined>(undefined)
    /** The page size the table had when it was last loaded from, or saved to, the current key. */
    const lastPageSizeRef = useRef<number | undefined>(undefined)

    useEffect(() => {
        hydratedStorageKeyRef.current = undefined

        const currentPageSize = table.getState().pagination?.pageSize

        if (currentPageSize === resolvedPageSize) return

        table.setPageIndex(0)
        table.setPageSize(resolvedPageSize)
    }, [resolvedPageSize, storageKey, table])

    useEffect(() => {
        if (!storageKey || pageSizeState == null) return

        if (hydratedStorageKeyRef.current !== storageKey) {
            if (pageSizeState !== resolvedPageSize) return

            // Loaded: the saved size, or the table's own when none is saved. Mounting and loading a key write nothing; only a
            // change after that does (ASMA-8698). A table opened before its old entries were migrated would otherwise save the
            // default under the new key, and the migration, which never overwrites, would keep that and drop the user's size.
            hydratedStorageKeyRef.current = storageKey
            lastPageSizeRef.current = pageSizeState

            return
        }

        if (pageSizeState === lastPageSizeRef.current) return

        lastPageSizeRef.current = pageSizeState
        tableStorage.set(storageKey, JSON.stringify(pageSizeState))
    }, [pageSizeState, resolvedPageSize, storageKey])

    return { table }
}
