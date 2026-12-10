import type { Row, RowData, TableOptions, TableOptionsResolved } from '@tanstack/react-table'

/**
 * Where a table keeps its current rows, so that TanStack's options can read them without holding them (ASMA-9309).
 *
 * TanStack copies the whole options object into every column, row and cell it creates: each memo of theirs keeps it
 * for its `debug` flag, and React's `onStateChange` wrapper keeps the options it was rendered with. So any one of
 * those objects that outlives its render, as a cell or column on a spare React fiber does, held that render's whole
 * `data` array. Reloading a large table (an Outbox of ~8,700 rows) left one full list behind per reload. With `data`
 * read through this holder, an old options object only reaches the rows the table shows now.
 */
export interface LiveTableData<TData> {
    current: TData[]
}

/** Gives `options` a `data` that reads the holder, in place of the array it may hold. */
export const readDataFrom = <TOptions extends object, TData>(options: TOptions, holder: LiveTableData<TData>): TOptions =>
    Object.defineProperty(options, 'data', { get: () => holder.current, enumerable: true, configurable: true })

/**
 * TanStack's `mergeOptions`, which builds every options object the table keeps, giving each the live `data`. An app's
 * own `mergeOptions` still runs first. Defined here, outside any component, so the function holds nothing but the holder
 * and the app's function.
 */
export const mergeOptionsWithLiveData =
    <TData extends RowData>(
        holder: LiveTableData<TData>,
        appMergeOptions?: TableOptions<TData>['mergeOptions'],
    ): NonNullable<TableOptions<TData>['mergeOptions']> =>
    (defaultOptions, options) => {
        const merged = appMergeOptions
            ? appMergeOptions(defaultOptions, options)
            : ({ ...defaultOptions, ...options } as TableOptionsResolved<TData>)

        return readDataFrom(merged, holder)
    }

/**
 * The row id of a table whose app passes none. Outside the hook on purpose: a function created inside `useStyledTable`
 * would share the hook's scope, and with it that render's rows, which TanStack's options then kept.
 */
export const defaultGetRowId = <TData extends { id: string | number }>(
    row: TData,
    _index: number,
    parent?: Row<TData>,
): string => (parent ? [parent.id, row.id].join('.') : row.id.toString())
