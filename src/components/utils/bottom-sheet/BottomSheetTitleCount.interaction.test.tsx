import { useState } from 'react'
import { afterEach, beforeEach, describe, it } from 'vitest'
import { page } from 'vitest/browser'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { StyledFilterButton } from 'src/components/utils/filter-menu/StyledFilterButton'
import { PopoverSheet } from '../popover/PopoverSheet'
import { StyledBottomSheet } from './StyledBottomSheet'

/**
 * ASMA-9698: a Filter Bottom Sheet repeats the Filter button's number badge after its title. Same N as the
 * button, none at 0, 99+ above 99, `aria-hidden`, no announcement of its own. The popover (744px+) shows none.
 */

const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1280, height: 720 }

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
    document.querySelector<T>(`[data-testid="${id}"]`)

const Sheet = ({ title = 'Filter', titleCount }: { title?: string; titleCount?: number }): JSX.Element => (
    <StyledBottomSheet dataTest='s' open onClose={() => undefined} title={title} titleCount={titleCount} resultCount={12}>
        <p>Body</p>
    </StyledBottomSheet>
)

const dialog = (dataTest: string): HTMLElement => document.querySelector<HTMLElement>(`[data-test="${dataTest}"]`)!
const titleOf = (dataTest: string): HTMLElement => document.getElementById(dialog(dataTest).getAttribute('aria-labelledby')!)!

describe('StyledBottomSheet — the filter count badge in the title', () => {
    beforeEach(async () => {
        await page.viewport(PHONE.width, PHONE.height)
    })
    afterEach(async () => {
        cleanup()
        await page.viewport(DESKTOP.width, DESKTOP.height)
    })

    it.each([undefined, 0])('shows no badge when the count is %s', async (titleCount) => {
        mount(<Sheet titleCount={titleCount} />)
        await waitFor(() => expect(titleOf('s')).toHaveTextContent('Filter'))
        await expect(byTestId('s-title-count')).toBeNull()
    })

    it.each([
        [1, '1', 20],
        [12, '12', 28],
        [99, '99', 28],
        [120, '99+', 36],
    ])('shows %i as %s in the 20px-high gama-500 pill', async (titleCount, text, width) => {
        mount(<Sheet titleCount={titleCount} />)
        await waitFor(() => expect(byTestId('s-title-count')).not.toBeNull())
        const pill = byTestId('s-title-count')!.firstElementChild as HTMLElement
        await expect(pill).toHaveTextContent(text)
        const box = pill.getBoundingClientRect()
        await expect(box.width).toBe(width)
        await expect(box.height).toBe(20)
        await expect(pill.style.backgroundColor).toBe('var(--colors-gama-500)')
        await expect(getComputedStyle(pill).color).toBe('rgb(255, 255, 255)')
    })

    it('sits 4px after the title text, centred on it, outside the element that names the sheet', async () => {
        mount(<Sheet titleCount={3} />)
        await waitFor(() => expect(byTestId('s-title-count')).not.toBeNull())
        const badge = byTestId('s-title-count')!
        const title = titleOf('s')
        await expect(title.contains(badge)).toBe(false)
        await expect(badge.parentElement!.previousElementSibling).toBe(title)
        const titleBox = title.getBoundingClientRect()
        const text = document.createRange()
        text.selectNodeContents(title)
        const badgeBox = badge.getBoundingClientRect()
        await expect(Math.round(badgeBox.left - text.getBoundingClientRect().right)).toBe(4)
        await expect(Math.abs(badgeBox.top + badgeBox.height / 2 - (titleBox.top + titleBox.height / 2))).toBeLessThanOrEqual(0.5)
    })

    it('is hidden from assistive technology: the name stays the title and nothing new is announced', async () => {
        mount(<Sheet titleCount={3} />)
        await waitFor(() => expect(byTestId('s-title-count')).not.toBeNull())
        await expect(byTestId('s-title-count')).toHaveAttribute('aria-hidden', 'true')
        await expect(dialog('s')).toHaveAccessibleName('Filter')
        // The result count's live region stays the only one in the sheet.
        await expect(dialog('s').querySelectorAll('[role="status"], [aria-live]')).toHaveLength(1)
    })

    it.each([
        ['a long title', 'Filtrer søknader om tilrettelegging etter oppstart'],
        ['one long word', 'Tilretteleggingsbehovsvurderingsskjemaoversikten'],
    ])('wraps %s at 320px instead of cutting it, and the whole badge follows its last word', async (_, title) => {
        await page.viewport(320, PHONE.height)
        mount(<Sheet title={title} titleCount={120} />)
        await waitFor(() => expect(byTestId('s-title-count')).not.toBeNull())
        const titleEl = titleOf('s')
        await expect(titleEl).toHaveTextContent(title)
        const lines = [...titleEl.getClientRects()]
        await expect(lines.length).toBeGreaterThan(1)
        for (const line of lines) await expect(line.right).toBeLessThanOrEqual(320 - 16)
        const last = lines.at(-1)!
        const pill = byTestId('s-title-count')!.firstElementChild as HTMLElement
        const pillBox = pill.getBoundingClientRect()
        await expect(pill).toHaveTextContent('99+')
        await expect(pillBox.width).toBe(36)
        await expect(pillBox.right).toBeLessThanOrEqual(320 - 16)
        await expect(Math.round(pillBox.left - last.right)).toBe(4)
        await expect(Math.abs(pillBox.top + pillBox.height / 2 - (last.top + last.height / 2))).toBeLessThanOrEqual(0.5)
        await expect(document.documentElement.scrollWidth).toBe(320)
    })

    it('wraps a long title at 0 too, so the header keeps its lines when the first filter changes', async () => {
        await page.viewport(320, PHONE.height)
        mount(<Sheet title='Filtrer søknader om tilrettelegging etter oppstart' titleCount={0} />)
        await waitFor(() => expect(titleOf('s')).toHaveTextContent('Filtrer'))
        await expect(titleOf('s').getClientRects().length).toBeGreaterThan(1)
        await expect(byTestId('s-title-count')).toBeNull()
    })

    it('still cuts a long title with an ellipsis on a sheet without a filter count', async () => {
        await page.viewport(320, PHONE.height)
        mount(<Sheet title='Handlinger — søknad 4417 om tilrettelegging etter oppstart' />)
        await waitFor(() => expect(titleOf('s')).toHaveTextContent('Handlinger'))
        const title = titleOf('s')
        await expect(getComputedStyle(title).textOverflow).toBe('ellipsis')
        await expect(title.scrollWidth).toBeGreaterThan(title.clientWidth)
        await expect(title.getBoundingClientRect().height).toBe(28)
    })
})

const ResponsiveFilter = (): JSX.Element => {
    const [changed, setChanged] = useState(1)
    return (
        <PopoverSheet
            dataTest='rf'
            variant='action'
            title='Filter'
            resultCount={12}
            renderTrigger={({ ref, triggerProps }) => (
                <StyledFilterButton dataTest='rf-trigger' refLink={ref} activeCount={changed} {...triggerProps} />
            )}
            resetAction={
                <StyledButton dataTest='rf-reset' type='button' variant='text' onClick={() => setChanged(0)}>
                    Reset filter
                </StyledButton>
            }
        >
            <button type='button' data-testid='rf-more' onClick={() => setChanged((count) => count + 1)}>
                One more
            </button>
        </PopoverSheet>
    )
}

describe('PopoverSheet — the sheet title repeats its Filter button badge', () => {
    afterEach(async () => {
        cleanup()
        await page.viewport(DESKTOP.width, DESKTOP.height)
    })

    it('shows the same number as the button, follows every change and goes with Reset', async () => {
        await page.viewport(PHONE.width, PHONE.height)
        mount(<ResponsiveFilter />)
        await userEvent.click(byTestId('rf-trigger')!)
        await waitFor(() => expect(byTestId('rf-title-count')).toHaveTextContent('1'))
        await expect(byTestId('rf-trigger-count')).toHaveTextContent('1')

        await userEvent.click(byTestId('rf-more')!)
        await waitFor(() => expect(byTestId('rf-title-count')).toHaveTextContent('2'))
        await expect(byTestId('rf-trigger-count')).toHaveTextContent('2')

        await userEvent.click(byTestId('rf-reset')!)
        await waitFor(() => expect(byTestId('rf-title-count')).toBeNull())
        await expect(byTestId('rf-trigger-count')).toBeNull()
        await expect(dialog('rf')).toHaveAccessibleName('Filter')
    })

    it('shows no badge in the popover title from 744px: the button stays in view beside it', async () => {
        mount(<ResponsiveFilter />)
        await userEvent.click(byTestId('rf-trigger')!)
        await waitFor(() => expect(dialog('rf')).toHaveAttribute('role', 'dialog'))
        await expect(byTestId('rf-trigger-count')).toHaveTextContent('1')
        await expect(byTestId('rf-title-count')).toBeNull()
        await expect(dialog('rf').querySelector('[data-testid$="-count"]')).toBeNull()
    })

    it('shows no badge for a trigger that is not a Filter button', async () => {
        await page.viewport(PHONE.width, PHONE.height)
        mount(
            <PopoverSheet
                dataTest='plain'
                variant='action'
                title='Actions'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton dataTest='plain-trigger' refLink={ref} type='button' {...triggerProps}>
                        Actions
                    </StyledButton>
                )}
            >
                <p>Body</p>
            </PopoverSheet>,
        )
        await userEvent.click(byTestId('plain-trigger')!)
        await waitFor(() => expect(dialog('plain')).toHaveAccessibleName('Actions'))
        await expect(byTestId('plain-title-count')).toBeNull()
    })
})
