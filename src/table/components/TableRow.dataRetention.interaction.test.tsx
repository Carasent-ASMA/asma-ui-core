import { createRef } from 'react'
import type { Table } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { people, personColumns, type Person } from 'src/test-utils/tableFixture'
import { StyledTable } from './StyledTableIndex'

/**
 * ASMA-9309: a table row must never hold the table's `data`.
 *
 * React keeps a spare copy of every component (its alternate fiber) with the props of the last render it took
 * part in, and a row that stays on screen without re-rendering keeps those props alive. Rows used to receive the
 * whole options object, `data` included, so each such row held an earlier render's entire list: reloading an
 * Outbox of ~8,700 rows left one full list in memory per reload, until the tab passed a gigabyte. Rows read their
 * own data from `row.original`; only `TableBody` needs the list.
 */

interface FiberLike {
    return: FiberLike | null
    alternate: FiberLike | null
    memoizedProps?: Record<string, unknown> | null
    pendingProps?: Record<string, unknown> | null
    stateNode?: unknown
}

const fiberOf = (element: Element): FiberLike | null => {
    const key = Object.keys(element).find((name) => name.startsWith('__reactFiber$'))
    return key ? ((element as unknown as Record<string, FiberLike>)[key] ?? null) : null
}

/**
 * Every `styledTableProps` held by the row-level components, the ones between a body row and its `<tbody>`, on
 * both their current and their spare fiber. `TableBody` itself, above the `<tbody>`, legitimately holds the list.
 */
const optionsHeldByRows = (container: HTMLElement): Record<string, unknown>[] => {
    const tbody = container.querySelector('tbody')
    const held = new Set<Record<string, unknown>>()
    container.querySelectorAll('tbody tr').forEach((tr) => {
        const pending: (FiberLike | null)[] = [fiberOf(tr)]
        const seen = new Set<FiberLike>()
        while (pending.length) {
            const fiber = pending.pop()
            if (!fiber || seen.has(fiber) || fiber.stateNode === tbody) continue
            seen.add(fiber)
            for (const props of [fiber.memoizedProps, fiber.pendingProps]) {
                const options = props?.['styledTableProps']
                if (options && typeof options === 'object') held.add(options as Record<string, unknown>)
            }
            pending.push(fiber.return, fiber.alternate)
        }
    })
    return [...held]
}

const table = (data: Person[], tableInstanceRef?: React.MutableRefObject<Table<Person> | null>): JSX.Element => (
    <StyledTable columns={personColumns} data={data} hideFooter locale='en' tableInstanceRef={tableInstanceRef} />
)

interface Visit {
    id: string
    label: string
}

const visitsOf = (person: Person): Visit[] => [{ id: `${person.id}-visit`, label: `Visit of ${person.name}` }]

const tableWithSubRows = (data: Person[]): JSX.Element => (
    <StyledTable<Person, Visit>
        columns={personColumns}
        data={data}
        hideFooter
        locale='en'
        initialState={{ expanded: true }}
        getRowCanExpand={() => true}
        customSubRowData={new Map(data.map((person) => [person.id, visitsOf(person)]))}
        renderSubRows={({ rows }) => (
            <>
                {rows.map((visit) => (
                    <tr key={visit.id}>
                        <td>{visit.label}</td>
                    </tr>
                ))}
            </>
        )}
    />
)

/** Every prop object held by the row-level components, as `optionsHeldByRows` walks them. */
const rowPropsOf = (container: HTMLElement): Record<string, unknown>[] => {
    const tbody = container.querySelector('tbody')
    const held = new Set<Record<string, unknown>>()
    container.querySelectorAll('tbody tr').forEach((tr) => {
        const pending: (FiberLike | null)[] = [fiberOf(tr)]
        const seen = new Set<FiberLike>()
        while (pending.length) {
            const fiber = pending.pop()
            if (!fiber || seen.has(fiber) || fiber.stateNode === tbody) continue
            seen.add(fiber)
            for (const props of [fiber.memoizedProps, fiber.pendingProps]) if (props) held.add(props)
            pending.push(fiber.return, fiber.alternate)
        }
    })
    return [...held]
}

describe('table rows and the data array (ASMA-9309)', () => {
    afterEach(cleanup)

    it('gives a row the table options without data', async () => {
        const { container } = mount(table([...people]))

        const rowOptions = optionsHeldByRows(container)
        await expect(rowOptions.length).toBeGreaterThan(0)
        for (const options of rowOptions) await expect(options).not.toHaveProperty('data')
    })

    it('leaves no earlier data array reachable from the rows after the data changes', async () => {
        const first = [...people]
        const { container, rerender } = mount(table(first))

        // Two more renders with new arrays, so both fibers of every row have been swapped at least once.
        rerender(table(people.slice(0, 2)))
        const latest = people.slice(0, 2)
        rerender(table(latest))

        const rowOptions = optionsHeldByRows(container)
        await expect(rowOptions.length).toBeGreaterThan(0)
        const arraysHeldByRows = rowOptions.map((options) => options['data']).filter(Array.isArray)
        await expect(arraysHeldByRows).not.toContain(first)
        await expect(arraysHeldByRows).toEqual([])
    })

    it('leaves no earlier data array in the table options TanStack keeps', async () => {
        // TanStack copies the options object into every column, row and cell it builds, and React's state wrapper keeps
        // the options it was rendered with. An options object from the first render must not hold that render's list.
        const tableRef = createRef<Table<Person>>() as React.MutableRefObject<Table<Person> | null>
        const first = [...people]
        const { rerender } = mount(table(first, tableRef))
        const firstOptions = tableRef.current!.options

        const latest = people.slice(0, 2)
        rerender(table(latest, tableRef))

        await expect(Object.getOwnPropertyDescriptor(firstOptions, 'data')).not.toHaveProperty('value')
        await expect(firstOptions.data).not.toBe(first)
        await expect(tableRef.current!.options.data).toEqual(latest)
    })

    it('still shows the rows of the current data after it changes', async () => {
        const { container, rerender } = mount(table([...people]))

        rerender(table(people.slice(1)))

        const names = [...container.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent)
        await expect(names).toEqual(['Alice', 'Bob'])
    })

    it('hands each row its own sub-rows, never the map of every row', async () => {
        const { container, rerender } = mount(tableWithSubRows([...people]))
        await waitFor(() => expect(container.textContent).toContain('Visit of Bob'))
        rerender(tableWithSubRows(people.slice(0, 2)))
        await waitFor(() => expect(container.textContent).not.toContain('Visit of Bob'))

        // `TableRows` reads the map to hand each row its entry; it renders with `TableBody`, which holds the list anyway,
        // so it is never more than one render behind. The components of a single row must not get it.
        const rowLevelProps = rowPropsOf(container).filter((props) => 'row' in props)
        await expect(rowLevelProps.length).toBeGreaterThan(0)
        for (const props of rowPropsOf(container)) {
            if ('row' in props) await expect(props).not.toHaveProperty('customSubRowData')
            const options = props['styledTableProps']
            if (options && typeof options === 'object') await expect(options).not.toHaveProperty('customSubRowData')
        }
        await expect(container.textContent).toContain('Visit of Charlie')
        await expect(container.textContent).toContain('Visit of Alice')
        await expect(container.textContent).not.toContain('Visit of Bob')
    })

    it('keeps the sub-rows out of the table options TanStack keeps', async () => {
        const tableRef = createRef<Table<Person>>() as React.MutableRefObject<Table<Person> | null>
        mount(
            <StyledTable<Person, Visit>
                columns={personColumns}
                data={[...people]}
                hideFooter
                locale='en'
                tableInstanceRef={tableRef}
                customSubRowData={new Map(people.map((person) => [person.id, visitsOf(person)]))}
                renderSubRows={() => null}
            />,
        )

        await expect(tableRef.current!.options).not.toHaveProperty('customSubRowData')
        await expect(tableRef.current!.options).not.toHaveProperty('renderSubRows')
    })
})
