import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, beforeEach, describe, it } from 'vitest'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { ariaSorts, row, sortButton } from 'src/test-utils/tableFixture'
import { StyledTable } from './StyledTableIndex'

/**
 * A label column whose accessor reads the app's current language (ASMA-8698). TanStack caches each row's accessor values and
 * rebuilds the rows only when `data` changes identity, so a language switch (a new `locale`, the same data) must hand it a new
 * array, or the label sort keeps the previous language's labels. Real Chromium, the real `useStyledTable`.
 *
 * The labels are ordered differently in the two languages, so the displayed order shows which language the rows were built in.
 */

interface Item {
    id: string
    labels: Record<'en' | 'no', string>
}

const items: Item[] = [
    { id: 'a', labels: { en: 'Apple', no: 'Sitron' } },
    { id: 'b', labels: { en: 'Banana', no: 'Pære' } },
    { id: 'c', labels: { en: 'Cherry', no: 'Fersken' } },
]

/** The app's "current language": read by the accessor, switched by the test before the table is told. */
let language: 'en' | 'no' = 'en'
let accessorCalls = 0

const columns: ColumnDef<Item>[] = [
    {
        id: 'label',
        header: 'Label',
        size: 200,
        accessorFn: (row) => {
            accessorCalls += 1

            return row.labels[language]
        },
        cell: ({ getValue }) => <span data-label=''>{getValue<string>()}</span>,
    },
]

const Table = ({ locale, data = items }: { locale: 'en' | 'no'; data?: Item[] }): JSX.Element => (
    <StyledTable<Item, Item>
        locale={locale}
        columns={columns}
        data={data}
        hideFooter
        enableRowSelection
        expandArrow
        getRowCanExpand={() => true}
        customSubRowData={new Map(items.map((item) => [item.id, [item]]))}
        renderSubRows={({ row }) => (
            <tr id={`sub-${row.id}`}>
                <td colSpan={3}>{`Details of ${row.id}`}</td>
            </tr>
        )}
        initialState={{ columnVisibility: { select: true } }}
    />
)

const checkbox = (rowId: string): HTMLElement => document.querySelector<HTMLElement>(`tr[id="${rowId}"] [role="checkbox"]`)!
const isChecked = (rowId: string): boolean => checkbox(rowId).getAttribute('aria-checked') === 'true'
const expandButton = (rowId: string): HTMLElement => document.querySelector<HTMLElement>(`tr[id="${rowId}"] button[aria-expanded]`)!
const subRows = (): string[] => [...document.querySelectorAll('tr[id^="sub-"]')].map((row) => row.id)
/** The label of each row, in the order shown. */
const labels = (): string[] => [...document.querySelectorAll<HTMLElement>('tbody [data-label]')].map((cell) => cell.textContent)

describe('StyledTable rebuilds its row values when the locale changes', () => {
    beforeEach(() => {
        localStorage.clear()
        language = 'en'
        accessorCalls = 0
    })
    afterEach(cleanup)

    it('sorts by the labels of the new language, and keeps the selection, the expanded row and the sort', async () => {
        const view = mount(<Table locale='en' />)

        await userEvent.click(sortButton('Label'))
        await expect(ariaSorts()['Label']).toBe('ascending')
        await expect(labels()).toEqual(['Apple', 'Banana', 'Cherry'])

        await userEvent.click(checkbox('b'))
        await userEvent.click(expandButton('c'))
        await expect(isChecked('b')).toBe(true)
        await expect(subRows()).toEqual(['sub-c'])

        // A row the user is on: the table's focused row, and the DOM focus on it.
        await userEvent.click(row('a').querySelector<HTMLElement>('[data-label]')!)
        await expect(document.activeElement).toBe(row('a'))

        // The app switches its language first, then tells the table.
        language = 'no'
        view.rerender(<Table locale='no' />)

        await waitFor(() => expect(labels()).toEqual(['Fersken', 'Pære', 'Sitron']))
        // The same sort, the same selected row, the same expanded row.
        await expect(ariaSorts()['Label']).toBe('ascending')
        await expect(isChecked('b')).toBe(true)
        await expect(isChecked('a')).toBe(false)
        await expect(isChecked('c')).toBe(false)
        await expect(expandButton('c').getAttribute('aria-expanded')).toBe('true')
        await expect(subRows()).toEqual(['sub-c'])
        await expect(document.activeElement).toBe(row('a'))

        // And descending, which the user picks next, uses the new labels too.
        await userEvent.click(sortButton('Label'))
        await expect(ariaSorts()['Label']).toBe('descending')
        await expect(labels()).toEqual(['Sitron', 'Pære', 'Fersken'])
    })

    it('does not rebuild the rows when it renders again with the same locale and the same data', async () => {
        const view = mount(<Table locale='en' />)

        await userEvent.click(sortButton('Label'))
        await expect(labels()).toEqual(['Apple', 'Banana', 'Cherry'])

        const before = accessorCalls

        view.rerender(<Table locale='en' />)
        await userEvent.click(checkbox('a'))
        await expect(isChecked('a')).toBe(true)

        await expect(accessorCalls).toBe(before)
    })

    it('rebuilds the rows when the data changes, as before', async () => {
        const view = mount(<Table locale='en' />)

        const before = accessorCalls

        view.rerender(<Table locale='en' data={items.slice().reverse()} />)

        await waitFor(() => expect(accessorCalls).toBeGreaterThan(before))
    })
})
