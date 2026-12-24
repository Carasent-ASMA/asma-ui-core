import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTable } from '../StyledTableIndex'

/**
 * A row checkbox says which row it selects (WCAG 2.4.6, 4.1.2): `Select Workspace A`, not `Select row 1`,
 * which reads the same on every page of rows. The name is the row's first data column in the consumer's
 * column definitions. The blank header of the injected "show full text" column is named for a screen
 * reader's table navigation (axe `empty-table-header`).
 */

interface Row {
    id: string
    name: string
    owner: { label: string }
}

const data: Row[] = [
    { id: 'a', name: '  Workspace A ', owner: { label: 'Anna' } },
    { id: 'b', name: 'Workspace B', owner: { label: 'Ola' } },
]

const nameFirst: ColumnDef<Row>[] = [
    { accessorKey: 'name', header: 'Name' },
    { id: 'owner', accessorFn: (row) => row.owner.label, header: 'Owner' },
]

/** The first data column holds an object: there is no plain text to name the row by. */
const objectFirst: ColumnDef<Row>[] = [
    { id: 'owner', accessorFn: (row) => row.owner, header: 'Owner', cell: ({ row }) => row.original.owner.label },
    { accessorKey: 'name', header: 'Name' },
]

/**
 * What an app's table often starts with: a spacer that keeps the row id but shows nothing under an empty
 * header (the outbox sub-rows), and a custom chevron with no accessor. Neither names the row.
 */
const spacerAndChevronFirst: ColumnDef<Row>[] = [
    { id: 'empty_1', accessorFn: (row) => row.id, header: '', cell: () => null },
    { id: 'chevron', header: '', cell: () => <span aria-hidden>v</span> },
    { accessorKey: 'name', header: 'Name' },
]

const renderTable = (
    columns: ColumnDef<Row>[],
    locale: 'en' | 'no' = 'en',
    textExpandArrow = false,
    getRowSelectionLabel?: (row: { original: Row }) => string | undefined,
) =>
    mount(
        <StyledTable<Row, never>
            locale={locale}
            columns={columns}
            data={data}
            enableRowSelection
            textExpandArrow={textExpandArrow}
            getRowSelectionLabel={getRowSelectionLabel}
            state={{ columnVisibility: { select: true } }}
            initialState={{ columnVisibility: { select: true } }}
        />,
    )

const checkboxOf = (rowId: string): HTMLElement => {
    const control = document.querySelector<HTMLElement>(`tr[id="${rowId}"] [role="checkbox"]`)
    if (!control) throw new Error(`no select control on row ${rowId}`)
    return control
}

describe('StyledTable — row checkbox names and blank headers', () => {
    afterEach(() => {
        cleanup()
    })

    it('names each row checkbox after the row', async () => {
        renderTable(nameFirst)

        await expect(checkboxOf('a')).toHaveAttribute('aria-label', 'Select Workspace A')
        await expect(checkboxOf('b')).toHaveAttribute('aria-label', 'Select Workspace B')
    })

    it('names them in Norwegian too', async () => {
        renderTable(nameFirst, 'no')

        await expect(checkboxOf('a')).toHaveAttribute('aria-label', 'Velg Workspace A')
    })

    it('falls back to the row number when the first data column is not plain text', async () => {
        renderTable(objectFirst)

        await expect(checkboxOf('a')).toHaveAttribute('aria-label', 'Select row 1')
        await expect(checkboxOf('b')).toHaveAttribute('aria-label', 'Select row 2')
    })

    it('passes over a spacer column that keeps the id and a custom chevron column', async () => {
        renderTable(spacerAndChevronFirst)

        await expect(checkboxOf('a')).toHaveAttribute('aria-label', 'Select Workspace A')
    })

    it('uses the label the table gives a row over any column', async () => {
        renderTable(objectFirst, 'en', false, (row) => `${row.original.name.trim()} (${row.original.owner.label})`)

        await expect(checkboxOf('a')).toHaveAttribute('aria-label', 'Select Workspace A (Anna)')
    })

    it('names the blank header of the show full text column', async () => {
        renderTable(nameFirst, 'no', true)

        const headers = [...document.querySelectorAll<HTMLElement>('thead th')].map((th) => th.textContent?.trim())
        await expect(headers).toContain('Vis full tekst')
    })
})
