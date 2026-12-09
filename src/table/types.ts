import type {
    ColumnPinningColumnDef,
    ColumnSizingColumnDef,
    GroupingColumnDef,
    RowData,
    SortingColumnDef,
    VisibilityColumnDef,
    AccessorFn,
    ColumnDefTemplate,
    CellContext,
    ColumnMeta,
    HeaderContext,
    Row,
    RowModel,
    TableOptions,
    Table,
    ColumnDef,
    VisibilityState,
} from '@tanstack/react-table'
export type * from '@tanstack/react-table'

import type { CSSProperties, MouseEvent, MutableRefObject, ReactElement, ReactNode } from 'react'
import type {
    ExpandedRow,
    ExpandedRowsInstance,
    ExpandedRowsOptions,
    ExpandedRowsTableState,
} from './custom-features/expand-rows'
import type { TooltipProps } from 'src/components/data-display/tooltip/StyledTooltip'
import type {
    FocusedRowsOptions,
    FocusedRowsTableState,
    FocusedRow,
    FocusedRowsInstance,
} from './custom-features/focus-rows'
import type {
    ColumnSettingsInstance,
    OrderedColumnsOptions,
    OrderedColumnsTableState,
} from './custom-features/order-columns'
import type { RowSelectionTooltipOptions, RowSelectionTooltipRow } from './custom-features/row-selection-tooltip'

declare module '@tanstack/react-table' {
    interface TableState extends ExpandedRowsTableState, FocusedRowsTableState, OrderedColumnsTableState {}

    interface TableOptionsResolved<TData extends RowData>
        extends ExpandedRowsOptions, FocusedRowsOptions, OrderedColumnsOptions, RowSelectionTooltipOptions<TData> {}

    interface Row<TData extends RowData> extends ExpandedRow, FocusedRow, RowSelectionTooltipRow<TData> {}

    interface Table<TData extends RowData> extends ExpandedRowsInstance, FocusedRowsInstance, ColumnSettingsInstance {
        getCoreRowModel: () => RowModel<TData>
    }

    interface ColumnDefExtensions<TData extends RowData, TValue = unknown>
        extends
            VisibilityColumnDef,
            ColumnPinningColumnDef,
            // TODO find out what if replacement is needed
            // FiltersColumnDef<TData>,
            SortingColumnDef<TData>,
            GroupingColumnDef<TData, TValue>,
            ColumnSizingColumnDef {
        className?: string
        cellAlign?: 'left' | 'center' | 'right'
        headerAlign?: 'left' | 'center' | 'right'
        fixedLeft?: boolean
        fixedRight?: boolean
        pinnedHeaderText?: string
    }
    interface TableMeta<TData extends RowData> {
        locale?: 'no' | 'en' | (TData extends never ? never : never)
    }

    interface ColumnDefBase<TData extends RowData, TValue = unknown> extends ColumnDefExtensions<TData, TValue> {
        getUniqueValues?: AccessorFn<TData, unknown[]>
        footer?: ColumnDefTemplate<HeaderContext<TData, TValue>>
        cell?: ColumnDefTemplate<CellContext<TData, TValue>>
        meta?: ColumnMeta<TData, TValue>
    }
}

export interface IAction<TData> {
    label: ReactNode
    className?: string
    disabled?: boolean
    hide?: boolean
    tooltipTitle?: string
    tooltipPlacement?: TooltipProps['placement']
    onClick?: (row: Row<TData>) => void
}

export interface ICustomAction<TData> {
    component: (row: Row<TData>, handleClose: () => void) => ReactNode
}

export const isCustomAction = <TData>(
    action: IAction<TData> | ICustomAction<TData>,
): action is ICustomAction<TData> => {
    return (action as ICustomAction<TData>).component !== undefined
}

interface IFooter<TData> {
    footer?: (table: Table<TData>) => ReactNode
    hideFooter?: never
}

interface IHideFooter {
    footer?: never
    hideFooter?: boolean
}

type TFooter<TData> = IFooter<TData> | IHideFooter
type TTableOptions<TData> = TableOptions<TData>

export type RowActionsState =
    | { state: 'hidden' }
    | { state: 'disabled'; tooltipTitle?: string; tooltipPlacement?: TooltipProps['placement'] }
    | { state: 'enabled' }

export interface TableScrollPosition {
    areaId: string
    owner: 'wrapper' | 'table'
    top: number
    left: number
}

export interface TableScrollRestoration {
    /** Stable, caller-owned ID, unique among the page's tables. Never use a generated mount ID. */
    areaId: string
    /** Supply only for a restored visit, after applying filters, sorting and pagination. */
    position?: TableScrollPosition
    /** Save to the caller's current history entry. No writes occur on unmount. */
    onPositionChange?: (position: TableScrollPosition) => void
    /** The actual scroll owner; null detaches it on unmount or a breakpoint change. */
    scrollRef?: (element: HTMLDivElement | null, owner: TableScrollPosition['owner']) => void
}

/**
 * The table options a single row reads: everything but `data` (ASMA-9309).
 *
 * React keeps a spare copy of every component with the props of the last render it took part in. A row that
 * stays on screen without re-rendering keeps those props alive, so when rows received the whole options object,
 * each such row held the entire `data` array of an earlier render, and every row object in it: reloading a
 * large table (an Outbox of ~8,700 rows) left one full list behind per reload, until the tab passed a gigabyte.
 * Rows read their own data from `row.original`; only `TableBody` needs the list.
 */
export type StyledTableRowProps<TData, TCustomData> = Omit<StyledTableProps<TData, TCustomData>, 'data' | 'customSubRowData'>

export type StyledTableProps<TData, TCustomData> = {
    scrollRestoration?: TableScrollRestoration
    /** Restore focus once per ID, after loading. Clear to null before requesting the same row again. */
    openedRowId?: string | null
    /** The requested row is absent from the rendered page after loading. */
    onOpenedRowMissing?: (rowId: string) => void
    /**
     * The table's language. It sets the labels, and also the text order of the default sort: names compare in this locale,
     * ignoring case and accents, with digit runs as numbers (`'no'` puts æ, ø and å after z).
     *
     * **Default sort.** Unless a column sets its own `sortingFn` (or the table's `defaultColumn` does), the column sorts with
     * `sortingFns.styledDefault` (ASMA-8597, P2f): numbers, dates and booleans by value, ISO date strings by time, other
     * text in the table locale, ties in the data order. Empty cells (`undefined`, `null`, `''`, whitespace, `NaN`, an invalid
     * `Date`) always go last, in both directions. A column with its own `sortingFn`, or one that `defaultColumn: { sortingFn }`
     * covers, is not touched: its comparator, and TanStack's handling of `undefined` before it, stay as they were. A column's own
     * `sortUndefined` only decides where `undefined` goes (TanStack handles it before the comparison); `null`, `''`,
     * whitespace, `NaN` and an invalid `Date` still go last through `styledDefault`. The table's own `sortingFns` are kept
     * beside `styledDefault`.
     */
    locale?: 'no' | 'en'
    height?: string | number
    actions?: (row: Row<TData>) => (IAction<TData> | ICustomAction<TData>)[]
    /**
     * Receives the actions cell context for the internal actions column.
     * Use row.original and the row APIs instead of getValue(), because this column stores an unknown accessor value.
     */
    customActionsNode?: (row: CellContext<TData, unknown>) => ReactNode
    customSubRowData?: Map<string, TCustomData[]>
    headerPin?: boolean
    /**
     * Pins the internal actions column's body cells to the right edge. By default they are pinned
     * when the column renders actions (`actions` / `customActionsNode`) or the table has fixed-right
     * columns; a column that only hosts the header pin menu scrolls with the data. The header cell
     * with the pin menu stays pinned either way. Not supported as `false` together with fixed-right
     * columns: their body and header offsets would no longer match.
     */
    stickyActions?: boolean
    expandArrow?: boolean
    defaultExpanded?: boolean
    loading?: boolean
    noRowsOverlay?: ReactNode
    tableInstanceRef?: React.MutableRefObject<Table<TData> | null>
    className?: string
    tableClassName?: string
    tableHeaderClassName?: string
    tableHeaderRef?: MutableRefObject<HTMLTableSectionElement>
    tableHeaderStyle?: CSSProperties
    rowHeight?: number
    tdClassName?: string
    focusable?: boolean
    stickyHeader?: boolean
    getRowClassName?: (row: Row<TData>) => string
    /**
     * The row the user is working with — e.g. the one opened in a side panel or preview — matched
     * against `row.id`. Drawn in the Figma table-row **Selected** state: the `table/bg-row-selected`
     * (gama-25) fill with a 2px `border/selected` (gama-400) frame around the whole row, kept on
     * hover. Keyboard focus on it still shows the 3px Focused frame. Pass the
     * opened row's id (and `null` when nothing is open). Opt-in: tables that do not pass it are unchanged.
     */
    activeRowId?: string | null
    onRowClick?: (
        e: MouseEvent<HTMLTableRowElement, globalThis.MouseEvent> | React.KeyboardEvent<HTMLTableRowElement>,
        row: Row<TData>,
    ) => void
    renderSubRows?: (props: { rows: TCustomData[]; row: TData }) => ReactElement | null
    getRowSelectionIds?: (ids: string[]) => void
    /**
     * Hides the header visually. It stays in the accessibility tree (column names and `aria-sort` are still announced)
     * and has no tab stop at all: the table takes every control in it out of the Tab sequence, its own (the sort header,
     * the pin, the select-all checkbox) and yours (a button or link in a header cell) alike (ASMA-8702, ASMA-8875).
     */
    hideHeader?: boolean
    pageSize?: number
    enableResizing?: boolean
    enableDnd?: boolean
    customDndColumnProps?: ColumnDef<TData, unknown>
    disableDndForRow?: (row: Row<TData>) => boolean
    textExpandArrow?: boolean
    customActionsColumnProps?: Partial<ColumnDef<TData, unknown>>
    paginationAlignLeft?: boolean
    singleSelectionRow?: boolean
    rowActionsState?: (row: Row<TData>) => RowActionsState | undefined
    stickyFooter?: boolean
    hideRowCountSelect?: boolean
    /**
     * @info A unique identifier for the table. This name is used to store the table's state in localStorage,
     * ensuring that the table state is persisted across sessions for the specific table instance.
     */
    uniqueKey?: string
    /**
     * Whether the table saves and restores its sorting under `${uniqueKey}:sorting`, and lets Reset columns reset it
     * (ASMA-8698). It does by default: a table with a `uniqueKey` remembers each user's sort, like their column widths. Without
     * `uniqueKey` nothing is saved.
     *
     * - `false` is the opt-out, for a table whose order is the user's own (drag and drop rows) or that must always open as the
     *   app declares it. Nothing is read or written for sorting then.
     * - Leaving it out, or `true`, saves a sort that `StyledTable` owns. `true` is the default spelled out: nothing changes
     *   for a table that has it (it will not be removed before the next major version).
     * - A table whose app owns the sorting state (`state.sorting`, or `onSortingChange`, which TanStack calls instead of
     *   updating the table's own state) is **not** saved by default: the saved sort could not be applied to a state the table
     *   does not own, and an app with its own persistence would have two writers. Such a table that wants it saved writes
     *   `persistSorting` (`true`), makes `StyledTable` the only writer, and reads the sort back with `usePersistedSorting`.
     *
     * A saved sort of a column that is gone or cannot sort is ignored, and so is storage that is corrupt, full or blocked: the
     * table opens with its `initialState.sorting`, which Reset columns also returns to.
     */
    persistSorting?: boolean
    /**
     * Opt-in (ASMA-8695, D-OPTIN): save and restore this table's column order under `${uniqueKey}:column-order` and its
     * column visibility under `${uniqueKey}:column-visibility`. Needs a per-user `uniqueKey` (`getTableSettingsKey` of
     * asma-core-helpers); without one nothing is saved. Off by default: a table that does not set it behaves as before.
     *
     * Declare the layout the table opens with in `initialState.columnOrder` and `initialState.columnVisibility`; they are
     * the defaults, so a column hidden by default is hidden for every user until one shows it. A saved layout beats them
     * (the saved order and visibility, not `initialState`, decide what a user sees), the column settings dot follows the
     * defaults (no dot for a column that is hidden by default), a column missing from a saved order appears at its
     * definition position, and Reset columns also restores the default visibility.
     *
     * The table then owns visibility: do not pass `state.columnVisibility` or `onColumnVisibilityChange` (development builds
     * warn). The old unscoped entries are migrated once, by the first user who opens the table on a browser, and then
     * deleted (only after the user's own entry is written): `persistColumnOrderKey`'s order, and the visibility entry named by
     * `legacyColumnVisibilityKey`. A table with this prop and no `uniqueKey` saves nothing and leaves the old entries alone.
     *
     * The table also keeps its state in step with its props: a column added later takes its definition position in an order
     * the user changed, and a changed `initialState` default reaches the user who had not changed that column. A column that
     * an order does not list, a saved one or `initialState.columnOrder`, appears at its definition position, not at the end
     * (so a partial `initialState.columnOrder` no longer puts the listed columns first on a table that opts in).
     */
    persistColumnLayout?: boolean
    /**
     * The key an app used to save its column visibility under before it opted in with `persistColumnLayout`: a raw
     * `{ [columnId]: boolean }` map of the whole visibility state. It is read once, to carry the user's layout over into the
     * user's own entry, and deleted once that entry is written (if storage refuses the write the old entry stays, and the
     * next visit tries again). Reset columns deletes it too. Used only by a table with `persistColumnLayout` **and** a
     * `uniqueKey`; without a key the table neither reads nor deletes it (ASMA-8695, D-MIGRATE).
     */
    legacyColumnVisibilityKey?: string
    /**
     * The column visibility **Reset columns** puts back on a table whose app owns the visibility (it passes
     * `state.columnVisibility` or `onColumnVisibilityChange`, without `persistColumnLayout`): the same defaults the app's own
     * visibility state starts from, for example `{ category: false }` for a column hidden until the user shows it. A column it
     * does not list is visible. Without it, Reset shows every column the user can hide. The column settings dot compares with
     * it too, so a column hidden by default shows no dot (designer ruling 2026-12-08, ASMA-8597).
     *
     * Reset changes only the columns the user can show or hide in the column settings; a column the app hides itself (not
     * hideable, or with no header) keeps what the app gives it. A table that leaves the visibility to `StyledTable`, or opts in
     * with `persistColumnLayout`, declares its defaults in `initialState.columnVisibility` instead and needs no prop.
     */
    defaultColumnVisibility?: VisibilityState
    /**
     * Whether the table's columns can be resized with the pointer. **On by default** (ASMA-8597, UX round 4, D15): every data
     * column has a handle, except ui-core's own columns (select, expand, actions, drag handle, show full text), a column that
     * opts out with `enableResizing: false` or has a fixed width (`minSize` equal to `maxSize`), and the last data column,
     * which keeps filling the remaining width (unless the table sets `enableResizing`). `enableColumnResizing={false}` turns
     * resizing off for the table.
     *
     * Saving the widths is a separate opt-in (D17): widths are read and written under `${uniqueKey}:column-sizing` only when
     * a table sets `enableColumnResizing` itself, as `true`. A table that gets resizing from the default resizes in memory only.
     * Give it a per-user `uniqueKey` (`getTableSettingsKey` of asma-core-helpers) and write `enableColumnResizing` to save.
     *
     * A column without a `minSize` gets the smaller of 100 px and its default width as its minimum. Every sortable data column
     * is 20 px wider by default (so its sort triangle fits), and so are its `minSize` and `maxSize` when set; widths a user
     * saved and the app's `initialState.columnSizing` are applied as given.
     *
     * The column follows the pointer while it is dragged: `columnResizeMode` defaults to `'onChange'` here, not TanStack's
     * `'onEnd'` (the column jumps on release). A table that passes `columnResizeMode='onEnd'` keeps that. Widths are saved when
     * the drag ends, in either mode.
     */
    enableColumnResizing?: boolean
} & Omit<
    TTableOptions<TData>,
    'getCoreRowModel' | 'getExpandedRowModel' | 'getFilteredRowModel' | 'getSortedRowModel'
> &
    TFooter<TData>

export const SELECT_COLUMN_ID = 'select'
export const EXPAND_COLUMN_ID = 'expand-column-id'
export const ACTIONS_COLUMN_ID = 'actions'
export const DND_HANDLE_COLUMN_ID = 'dnd-handle'
export const SHOW_FULL_TEXT_ID = 'show-full-text'

export const INTERNAL_COLUMN_IDS = [
    SELECT_COLUMN_ID,
    EXPAND_COLUMN_ID,
    ACTIONS_COLUMN_ID,
    DND_HANDLE_COLUMN_ID,
    SHOW_FULL_TEXT_ID,
]
