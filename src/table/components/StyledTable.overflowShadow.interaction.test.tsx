import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTable } from './StyledTableIndex'

/**
 * A table that scrolls sideways shades its fixed and action columns. The shade is set on those cells only: set on the
 * table, the custom property would be inherited by every element in it, so the `data-x-overflow` flip that follows the
 * first measurement restyled the whole table (~85 ms for 50 rows x 24 columns on My participants).
 */

interface Row {
    id: string
    name: string
}

const data: Row[] = [
    { id: 'r-1', name: 'First' },
    { id: 'r-2', name: 'Second' },
]
const columns: ColumnDef<Row>[] = Array.from({ length: 8 }, (_, index) => ({
    id: `c${String(index + 1)}`,
    accessorFn: (item: Row) => item.name,
    header: `C${String(index + 1)}`,
    size: 150,
    minSize: 150,
}))

const mountTable = (width: number): void => {
    mount(
        <div style={{ width }}>
            <StyledTable<Row>
                locale='en'
                columns={columns}
                data={data}
                hideFooter
                actions={() => [{ label: 'Edit', onClick: () => undefined }]}
            />
        </div>,
    )
}

const tableRoot = (): HTMLElement => document.querySelector<HTMLElement>('[data-x-overflow]')!
const actionCell = (): HTMLElement => document.querySelector<HTMLElement>('tbody td[class*="action-cell"]')!
const plainCell = (): HTMLElement => document.querySelector<HTMLElement>('tbody td:not([class*="action-cell"])')!
const SHADE = /15px/

describe('StyledTable overflow shade', () => {
    afterEach(cleanup)

    it('shades the action column of a table that scrolls sideways, without setting the shade on the table', async () => {
        mountTable(640)

        await waitFor(() => expect(tableRoot().getAttribute('data-x-overflow')).toBe('true'))
        await expect(getComputedStyle(actionCell()).boxShadow).toMatch(SHADE)
        // Nothing the overflow sets reaches a plain cell: the table keeps the default it always has.
        await expect(getComputedStyle(plainCell()).getPropertyValue('--action-cell-shadow').trim()).toBe('0 0 transparent')
        await expect(getComputedStyle(tableRoot()).getPropertyValue('--action-cell-shadow').trim()).toBe('0 0 transparent')
    })

    it('does not shade a table that fits', async () => {
        mountTable(2000)

        await waitFor(() => expect(actionCell()).toBeTruthy())
        await expect(tableRoot().getAttribute('data-x-overflow')).toBe('false')
        await expect(getComputedStyle(actionCell()).boxShadow).not.toMatch(SHADE)
    })
})
