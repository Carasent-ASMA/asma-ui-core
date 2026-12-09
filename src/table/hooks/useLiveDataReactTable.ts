import { createTable, type RowData, type Table, type TableOptions, type TableOptionsResolved, type TableState } from '@tanstack/react-table'
import { useState } from 'react'
import { readDataFrom, type LiveTableData } from '../helpers/liveTableData'

const ignoreStateChange = (): void => undefined

/** TanStack's defaults under the app's options, with `data` read live. Outside the hook: see below. */
const withTableDefaults = <TData extends RowData>(
    options: TableOptions<TData>,
    liveData: LiveTableData<TData>,
): TableOptionsResolved<TData> =>
    readDataFrom({ state: {}, onStateChange: ignoreStateChange, renderFallbackValue: null, ...options }, liveData)

/**
 * TanStack's `useReactTable`, step for step, except that no options object holding `data` stays in its scope (ASMA-9309).
 *
 * Theirs spreads the options into a local copy for `createTable`. V8 gives every function created in a call one shared
 * scope, so the `onStateChange` wrapper it builds on each render kept that copy, `data` included, and every options object
 * TanStack builds holds such a wrapper. Any cell or column surviving on a spare React fiber then kept a whole old row list.
 * Here the copy is made outside the hook, and `options.data` is read from `liveData`.
 */
export const useLiveDataReactTable = <TData extends RowData>(
    options: TableOptions<TData>,
    liveData: LiveTableData<TData>,
): Table<TData> => {
    const [table] = useState(() => createTable<TData>(withTableDefaults(options, liveData)))
    const [state, setState] = useState<TableState>(() => table.initialState)

    table.setOptions((previous) => ({
        ...previous,
        ...options,
        state: { ...state, ...options.state },
        onStateChange: (updater) => {
            setState(updater)
            options.onStateChange?.(updater)
        },
    }))

    return table
}
