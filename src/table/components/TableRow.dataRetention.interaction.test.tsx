import { afterEach, describe, it } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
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

const table = (data: Person[]): JSX.Element => (
    <StyledTable columns={personColumns} data={data} hideFooter locale='en' />
)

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
})
