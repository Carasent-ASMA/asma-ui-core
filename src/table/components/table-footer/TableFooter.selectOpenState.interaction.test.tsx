import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount, resolveTokenColor } from 'src/test-utils/renderInteraction'
import { StyledTable } from '../StyledTableIndex'

const columns: ColumnDef<{ id: string; name: string }>[] = [{ accessorKey: 'name', header: 'Name' }]
const data = Array.from({ length: 12 }, (_, index) => ({ id: `r-${index + 1}`, name: `Row ${index + 1}` }))

const footerSelects = (): [HTMLButtonElement, HTMLButtonElement] => [
    document.querySelector<HTMLButtonElement>('[data-testid="table-rows-count-button"]')!,
    document.querySelector<HTMLButtonElement>('[data-testid="current-page-button"]')!,
]

describe('table footer selects never take the open look (ASMA-9294)', () => {
    afterEach(cleanup)

    it('keeps the focus border, no fill and a turned chevron on the row-count and page selects while open', async () => {
        mount(
            <StyledTable
                columns={columns}
                data={data}
                locale='en'
                pageSize={5}
                uniqueKey='footer-select-open-state'
            />,
        )
        const [rowCount, page] = await waitFor(async () => {
            const buttons = footerSelects()
            await expect(buttons[0].isConnected).toBe(true)
            await expect(buttons[1].isConnected).toBe(true)
            return buttons
        })
        const focus = resolveTokenColor('--colors-focus-ring')
        const restFill = resolveTokenColor('--colors-button-outlined-common-bg-color')
        const openFill = resolveTokenColor('--colors-button-outlined-common-open-bg-color')

        for (const button of [rowCount, page]) {
            await userEvent.click(button)
            await waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull())

            await expect(button).toHaveAttribute('aria-expanded', 'true')
            await waitFor(() => expect(getComputedStyle(button).borderTopColor).toBe(focus))
            await waitFor(() => expect(getComputedStyle(button).backgroundColor).toBe(restFill))
            await expect(getComputedStyle(button).backgroundColor).not.toBe(openFill)
            await expect(getComputedStyle(button).boxShadow).toMatch(/inset/)
            await expect(button.querySelector('svg')!.getAttribute('class')).toContain('flip-180')

            await userEvent.keyboard('{Escape}')
            await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
        }
    })
})
