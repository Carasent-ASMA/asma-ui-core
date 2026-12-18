import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledFilterButton } from 'src/components/utils/filter-menu/StyledFilterButton'
import { StyledWidget } from './StyledWidget'

/*
 * ASMA-9447 W10 — a filter count badge overhangs its trigger by 4px up and 4px right. A trigger
 * mounted flush with the top-right corner of `.widget-content` (the SMS sent overview widget) had
 * that overhang cut by the content box's overflow clip. The content box now reserves the overhang
 * inside its own padding and gives it back with negative margins, so nothing visible moves.
 */

const CARD_PADDING = 16
const CARD_GAP = 16
const OVERHANG = 4

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T =>
    document.querySelector<T>(`[data-testid="${id}"]`)!

/** First ancestor whose overflow clips any part of the element's border box, or null when unclipped. */
const clippingAncestor = (element: HTMLElement): HTMLElement | null => {
    const rect = element.getBoundingClientRect()
    let ancestor = element.parentElement

    while (ancestor) {
        const style = getComputedStyle(ancestor)
        const clipsX = style.overflowX !== 'visible'
        const clipsY = style.overflowY !== 'visible'

        if (clipsX || clipsY) {
            const box = ancestor.getBoundingClientRect()
            const outside =
                (clipsX && (rect.left < box.left - 0.5 || rect.right > box.right + 0.5)) ||
                (clipsY && (rect.top < box.top - 0.5 || rect.bottom > box.bottom + 0.5))

            if (outside) return ancestor
        }

        ancestor = ancestor.parentElement
    }

    return null
}

/** The `.widget-content` box: the parent of the first child the test put into the widget. */
const contentOf = (childTestId: string): HTMLElement => byTestId(childTestId).parentElement!

/** Content-box rect (border box minus padding) — where the widget's children are laid out. */
const contentBoxOf = (element: HTMLElement): { top: number; right: number; bottom: number; left: number } => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)

    return {
        top: rect.top + parseFloat(style.paddingTop),
        right: rect.right - parseFloat(style.paddingRight),
        bottom: rect.bottom - parseFloat(style.paddingBottom),
        left: rect.left + parseFloat(style.paddingLeft),
    }
}

/** A table-like child (as in the SMS sent widget): a toolbar with the filter at its right end, then rows. */
const FlushFilter = ({ dataTest, width }: { dataTest: string; width?: number }): JSX.Element => (
    <div data-testid={`${dataTest}-row`} style={{ width: width ?? '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <StyledFilterButton dataTest={dataTest} label='Filter' activeCount={8} locale='en' />
        </div>
        <div style={{ height: 160 }} />
    </div>
)

describe('StyledWidget keeps a flush filter badge inside its content (ASMA-9447 W10)', () => {
    afterEach(cleanup)

    it('shows the whole badge of a filter trigger flush with the top-right corner of the content', async () => {
        mount(
            <div style={{ width: 600, padding: 16 }}>
                <StyledWidget title='SMS sent' isLoading={false} isEmpty={false} emptyText='No SMS'>
                    <FlushFilter dataTest='widget-filter' />
                </StyledWidget>
            </div>,
        )

        const badge = await waitFor(async () => {
            const element = byTestId('widget-filter-count')
            await expect(element).toBeTruthy()
            return element
        })
        const button = byTestId<HTMLButtonElement>('widget-filter')
        const content = contentBoxOf(contentOf('widget-filter-row'))
        const buttonRect = button.getBoundingClientRect()
        const badgeRect = badge.getBoundingClientRect()

        // The trigger really is flush with the content's top-right corner …
        await expect(Math.round(buttonRect.top - content.top)).toBe(0)
        await expect(Math.round(content.right - buttonRect.right)).toBe(0)
        // … its badge overhangs by design …
        await expect(Math.round(badgeRect.top - buttonRect.top)).toBe(-OVERHANG)
        await expect(Math.round(badgeRect.right - buttonRect.right)).toBe(OVERHANG)
        // … and no ancestor cuts it.
        await expect(clippingAncestor(badge)).toBeNull()
    })

    it('keeps the visible content box where it was: inside the card padding, below the header gap', async () => {
        mount(
            <div style={{ width: 600, padding: 16 }}>
                <StyledWidget title='SMS sent' isLoading={false} isEmpty={false} emptyText='No SMS'>
                    <div data-testid='fill' style={{ height: 120, width: '100%' }} />
                </StyledWidget>
            </div>,
        )

        const fill = await waitFor(async () => {
            const element = byTestId('fill')
            await expect(element).toBeTruthy()
            return element
        })
        const contentElement = contentOf('fill')
        const card = contentElement.parentElement!
        const header = card.firstElementChild!.getBoundingClientRect()
        const cardRect = card.getBoundingClientRect()
        const content = contentBoxOf(contentElement)
        const fillRect = fill.getBoundingClientRect()

        // Same content box as before the reserve: card padding on the left/right/bottom, gap below the header.
        await expect(content.left).toBeCloseTo(cardRect.left + CARD_PADDING, 1)
        await expect(content.right).toBeCloseTo(cardRect.right - CARD_PADDING, 1)
        await expect(content.top).toBeCloseTo(header.bottom + CARD_GAP, 1)
        await expect(content.bottom).toBeCloseTo(cardRect.bottom - CARD_PADDING, 1)
        // The card is exactly as tall as its parts: the reserve adds no height.
        await expect(cardRect.height).toBeCloseTo(CARD_PADDING + header.height + CARD_GAP + 120 + CARD_PADDING, 1)
        // The child fills that box, and the bottom clip edge has not moved into it.
        await expect(fillRect.left).toBeCloseTo(content.left, 1)
        await expect(fillRect.right).toBeCloseTo(content.right, 1)
        await expect(fillRect.top).toBeCloseTo(content.top, 1)
        await expect(fillRect.bottom).toBeCloseTo(content.bottom, 1)
        await expect(clippingAncestor(fill)).toBeNull()
        // The reserve stays inside the card's own padding.
        const outer = contentElement.getBoundingClientRect()
        await expect(outer.top).toBeGreaterThanOrEqual(header.bottom)
        await expect(outer.right).toBeLessThanOrEqual(cardRect.right - CARD_PADDING + OVERHANG + 0.5)
        // … and the layout still sees the old box: its margin box is exactly the card's content box,
        // so the reserve takes no extra room in the card's flex layout.
        const margins = getComputedStyle(contentElement)
        await expect(outer.top - parseFloat(margins.marginTop)).toBeCloseTo(header.bottom + CARD_GAP, 1)
        await expect(outer.right + parseFloat(margins.marginRight)).toBeCloseTo(cardRect.right - CARD_PADDING, 1)
    })

    it('adds no scrollbar for content that fits and still scrolls a wide table horizontally', async () => {
        mount(
            <div style={{ width: 600, padding: 16 }}>
                <StyledWidget title='Fits' isLoading={false} isEmpty={false} emptyText='None'>
                    <FlushFilter dataTest='fits-filter' />
                </StyledWidget>
                <StyledWidget title='Wide' isLoading={false} isEmpty={false} emptyText='None'>
                    <FlushFilter dataTest='wide-filter' width={1200} />
                </StyledWidget>
            </div>,
        )

        await waitFor(async () => expect(byTestId('wide-filter-count')).toBeTruthy())
        const fits = contentOf('fits-filter-row')
        const wide = contentOf('wide-filter-row')

        await expect(fits.scrollWidth).toBe(fits.clientWidth)
        await expect(fits.scrollHeight).toBe(fits.clientHeight)
        await expect(wide.scrollWidth).toBeGreaterThan(wide.clientWidth)

        wide.scrollLeft = wide.scrollWidth
        await waitFor(async () => {
            const badge = byTestId('wide-filter-count').getBoundingClientRect()
            const box = wide.getBoundingClientRect()
            await expect(wide.scrollLeft).toBeGreaterThan(0)
            // Scrolled to the end, the badge at the far right is whole inside the scrollport.
            await expect(badge.right).toBeLessThanOrEqual(box.right + 0.5)
            await expect(badge.top).toBeGreaterThanOrEqual(box.top - 0.5)
        })
    })

    it('leaves the header controls clickable at their bottom edge in the empty state (no gap)', async () => {
        mount(
            <div style={{ width: 600, padding: 16 }}>
                <StyledWidget
                    title='Empty'
                    isLoading={false}
                    isEmpty
                    emptyText='No SMS'
                    headerRight={<StyledFilterButton dataTest='header-filter' label='Filter' activeCount={2} />}
                >
                    <div data-testid='empty-child' />
                </StyledWidget>
            </div>,
        )

        const button = await waitFor(async () => {
            const element = byTestId<HTMLButtonElement>('header-filter')
            await expect(element).toBeTruthy()
            return element
        })
        const rect = button.getBoundingClientRect()
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 1)

        await expect(button.contains(hit)).toBe(true)
    })
})
