import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTable } from '../StyledTableIndex'

const columns: ColumnDef<{ id: string; name: string }>[] = [{ accessorKey: 'name', header: 'Name' }]
const data = Array.from({ length: 120 }, (_, index) => ({ id: `r-${index + 1}`, name: `Row ${index + 1}` }))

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

const openRowsMenu = async (): Promise<{ trigger: HTMLButtonElement; paper: HTMLElement; options: HTMLElement[] }> => {
    const trigger = await waitFor(async () => {
        const button = document.querySelector<HTMLButtonElement>('[data-testid="table-rows-count-button"]')
        await expect(button).not.toBeNull()
        return button!
    })
    await userEvent.click(trigger)
    const listbox = await waitFor(async () => {
        const list = document.getElementById(trigger.getAttribute('aria-controls') ?? '')
        await expect(list).not.toBeNull()
        return list!
    })
    return { trigger, paper: listbox.parentElement!, options: [...listbox.querySelectorAll<HTMLElement>('[role="option"]')] }
}

/**
 * ASMA-9590: the menu takes its trigger's width, and the trigger used to take the width of the chosen
 * label, so "5 rows" made the narrowest menu and clipped "10 rows" to "100 rows" without an ellipsis,
 * while a table showing "50 rows" fitted all but "100 rows". The trigger now always keeps the room of
 * the longest option, so every table shows the same button and the same menu, whatever is chosen.
 */
describe('rows-per-page button and menu keep one width (ASMA-9590)', () => {
    afterEach(cleanup)

    for (const locale of ['en', 'no'] as const) {
        const unit = locale === 'no' ? 'rader' : 'rows'

        it(`keeps the button as wide as with the longest option, and the menu as wide as the button (${locale})`, async () => {
            const widths: number[] = []

            for (const pageSize of [5, 50, 100]) {
                mount(
                    <StyledTable
                        columns={columns}
                        data={data}
                        locale={locale}
                        pageSize={pageSize}
                        uniqueKey={`rows-menu-same-width-${locale}-${pageSize}`}
                    />,
                )
                const { trigger, paper, options } = await openRowsMenu()

                // The button's text and name stay the chosen label; the room is a CSS layer.
                await expect(trigger.textContent).toBe(`${pageSize} ${unit}`)
                await expect(trigger).toHaveAccessibleName(`${pageSize} ${unit}`)
                await expect(options.map((option) => option.textContent?.trim())).toEqual(
                    [5, 10, 20, 50, 100].map((size) => `${size} ${unit}`),
                )

                const triggerWidth = trigger.getBoundingClientRect().width
                const paperWidth = paper.getBoundingClientRect().width
                widths.push(triggerWidth)
                await expect(
                    Math.abs(paperWidth - triggerWidth),
                    `menu ${paperWidth}px vs button ${triggerWidth}px with ${pageSize} chosen`,
                ).toBeLessThanOrEqual(1)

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
                        `"${option.textContent}" ends at ${textRight}px, past the option's content edge ${contentRight}px (${pageSize} chosen)`,
                    ).toBeLessThanOrEqual(contentRight)
                }

                await userEvent.keyboard('{Escape}')
                await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
                cleanup()
            }

            await expect(
                Math.max(...widths) - Math.min(...widths),
                `button widths for 5, 50, 100: ${widths.join(', ')}`,
            ).toBeLessThanOrEqual(0.5)
        })
    }
})
