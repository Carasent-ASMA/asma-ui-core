import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTable } from '../StyledTableIndex'

const columns: ColumnDef<{ id: string; name: string }>[] = [{ accessorKey: 'name', header: 'Name' }]
const data = Array.from({ length: 12 }, (_, index) => ({ id: `r-${index + 1}`, name: `Row ${index + 1}` }))

/**
 * A range over an option's label text only. Its rects are the laid-out text, not any wrapper box, so
 * text a wrapper clips still measures at its full width.
 */
const labelTextRange = (option: HTMLElement): Range => {
    const walker = document.createTreeWalker(option, NodeFilter.SHOW_TEXT)
    const texts: Text[] = []
    while (walker.nextNode()) texts.push(walker.currentNode as Text)
    const range = document.createRange()
    range.setStart(texts[0]!, 0)
    range.setEnd(texts.at(-1)!, texts.at(-1)!.length)
    return range
}

describe('rows-per-page menu shows every label in full (ASMA-9590)', () => {
    afterEach(cleanup)

    for (const locale of ['en', 'no'] as const) {
        it(`is at least as wide as its trigger and never clips or wraps an option (${locale})`, async () => {
            mount(
                <StyledTable
                    columns={columns}
                    data={data}
                    locale={locale}
                    pageSize={5}
                    uniqueKey={`rows-menu-labels-fit-${locale}`}
                />,
            )
            const trigger = await waitFor(async () => {
                const button = document.querySelector<HTMLButtonElement>('[data-testid="table-rows-count-button"]')
                await expect(button).not.toBeNull()
                return button!
            })

            await userEvent.click(trigger)
            const listbox = await waitFor(async () => {
                const listboxId = trigger.getAttribute('aria-controls')
                await expect(listboxId).toBeTruthy()
                const list = document.getElementById(listboxId!)
                await expect(list).not.toBeNull()
                return list!
            })
            const paper = listbox.parentElement!
            const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]
            const unit = locale === 'no' ? 'rader' : 'rows'
            await expect(options.map((option) => option.textContent?.trim())).toEqual(
                [5, 10, 20, 50, 100].map((size) => `${size} ${unit}`),
            )

            const triggerWidth = trigger.getBoundingClientRect().width
            const paperWidth = paper.getBoundingClientRect().width
            await expect(paperWidth, `menu ${paperWidth}px vs trigger ${triggerWidth}px`).toBeGreaterThanOrEqual(
                triggerWidth,
            )
            await expect(paper.scrollWidth, 'menu scrolls sideways').toBeLessThanOrEqual(paper.clientWidth)

            for (const option of options) {
                const range = labelTextRange(option)
                const lineTops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
                await expect(lineTops.size, `"${option.textContent}" wraps onto ${lineTops.size} lines`).toBe(1)
                // The label's wrapper clips with `overflow: hidden`, so text past the option's content box is
                // cut off without an ellipsis — the reported "100 row".
                const textRight = range.getBoundingClientRect().right
                const contentRight =
                    option.getBoundingClientRect().right - parseFloat(getComputedStyle(option).paddingRight)
                await expect(
                    textRight,
                    `"${option.textContent}" ends at ${textRight}px, past the option's content edge ${contentRight}px`,
                ).toBeLessThanOrEqual(contentRight)
            }

            await userEvent.keyboard('{Escape}')
            await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
        })
    }
})
