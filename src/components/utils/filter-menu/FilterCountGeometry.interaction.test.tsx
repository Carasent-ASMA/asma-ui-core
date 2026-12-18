import { afterAll, afterEach, beforeAll, describe, it } from 'vitest'
import robotoUrl from 'src/styles/fonts/roboto/Roboto-Medium.ttf?url'
import { expect } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledButton } from 'src/components/inputs/button'
import { FilterIcon } from 'src/components/icons'
import { StyledFilterButton } from './StyledFilterButton'
import { StyledFilterMenu } from './StyledFilterMenu'

/**
 * Real-Chromium companion of `FilterCountGeometry.test.tsx` (jsdom has no layout).
 *
 * Figma "Filter button" examples (wXrXt5uKNNzV2DnQCgyYZH, node 48927:228368) stroke the 1px border
 * inside the box: the icon-only trigger is 40×40, the labelled "Filter" trigger 93×40, and the count
 * badge sits top:-4px right:-4px of that box. StyledButton draws its border outside the padding, so
 * the Filter trigger alone takes 1px less horizontal padding (ASMA-9447, operator decision 2026-12-18).
 *
 * The label width depends on the font. The test page loads no web font, so the bundled Roboto stands
 * in for the "Roboto" the button asks for (Medium for SemiBold, as in `measureInk.ts`): "Filter" is
 * 36.5px in it against Figma's 37px. The chrome around the label (border, padding, icon) is checked
 * on its own as well, which does not depend on the font.
 */

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T =>
    document.querySelector<T>(`[data-testid="${id}"]`)!

const PX_TOLERANCE = 0.5

const expectSize = async (element: HTMLElement, width: number, height: number): Promise<void> => {
    const rect = element.getBoundingClientRect()
    await expect(Math.abs(rect.width - width)).toBeLessThanOrEqual(PX_TOLERANCE)
    await expect(Math.abs(rect.height - height)).toBeLessThanOrEqual(PX_TOLERANCE)
}

/** Figma 93 − 37 ("Filter" text): 2 × (1 border + 7 padding) + 24 icon + 2 × 8 label padding. */
const LABELLED_CHROME = 56

const expectLabelledChrome = async (dataTest: string): Promise<void> => {
    const button = byTestId(dataTest)
    const range = document.createRange()
    range.selectNodeContents(button.querySelector('div')!)
    const textWidth = range.getBoundingClientRect().width
    await expect(Math.abs(button.getBoundingClientRect().width - textWidth - LABELLED_CHROME)).toBeLessThanOrEqual(
        PX_TOLERANCE,
    )
}

const expectBadgeAtCorner = async (dataTest: string): Promise<void> => {
    const button = byTestId(dataTest).getBoundingClientRect()
    const badge = byTestId(`${dataTest}-count`).getBoundingClientRect()
    await expect(badge.width).toBeGreaterThan(0)
    await expect(Math.abs(badge.top - (button.top - 4))).toBeLessThanOrEqual(PX_TOLERANCE)
    await expect(Math.abs(badge.right - (button.right + 4))).toBeLessThanOrEqual(PX_TOLERANCE)
}

const expectPaddingX = async (dataTest: string, padding: string): Promise<void> => {
    const style = getComputedStyle(byTestId(dataTest))
    await expect(style.paddingLeft).toBe(padding)
    await expect(style.paddingRight).toBe(padding)
}

describe('filter trigger matches the Figma inside-stroke box (ASMA-9447)', () => {
    let roboto: FontFace | undefined

    beforeAll(async () => {
        roboto = await new FontFace('Roboto', `url(${robotoUrl})`, { weight: '600' }).load()
        document.fonts.add(roboto)
    })
    afterAll(() => {
        if (roboto) document.fonts.delete(roboto)
    })
    afterEach(cleanup)

    it('renders the icon-only trigger 40×40 and the labelled "Filter" trigger 93×40, badge at -4/+4', async () => {
        mount(
            <div style={{ display: 'flex', gap: 24, padding: 24 }}>
                <StyledFilterButton dataTest='button-icon' hideLabel activeCount={8} />
                <StyledFilterButton dataTest='button-label' label='Filter' hideLabel={false} activeCount={8} />
                <StyledFilterMenu dataTest='menu-icon' hideLabel activeCount={8} popoverContent='Body' />
                <StyledFilterMenu
                    dataTest='menu-label'
                    label='Filter'
                    hideLabel={false}
                    activeCount={8}
                    popoverContent='Body'
                />
            </div>,
        )

        for (const prefix of ['button', 'menu']) {
            await expectPaddingX(`${prefix}-icon`, '7px')
            await expectPaddingX(`${prefix}-label`, '7px')
            await expectSize(byTestId(`${prefix}-icon`), 40, 40)
            await expectSize(byTestId(`${prefix}-label`), 93, 40)
            await expectLabelledChrome(`${prefix}-label`)
            await expectBadgeAtCorner(`${prefix}-icon`)
            await expectBadgeAtCorner(`${prefix}-label`)
        }
    })

    it('keeps the small icon-only trigger 32×32 with 5px horizontal padding', async () => {
        mount(
            <div style={{ display: 'flex', gap: 24, padding: 24 }}>
                <StyledFilterButton dataTest='small-button' size='small' hideLabel activeCount={8} />
                <StyledFilterMenu dataTest='small-menu' size='small' hideLabel activeCount={8} popoverContent='Body' />
            </div>,
        )

        for (const dataTest of ['small-button', 'small-menu']) {
            await expectPaddingX(dataTest, '5px')
            await expectSize(byTestId(dataTest), 32, 32)
            await expectBadgeAtCorner(dataTest)
        }
    })

    it('starts a one-digit badge where the small label ends, in both variants', async () => {
        mount(
            <div style={{ display: 'flex', gap: 24, padding: 24 }}>
                {(['outlined', 'text'] as const).flatMap((variant) => [
                    <StyledFilterButton
                        key={`button-${variant}`}
                        dataTest={`small-label-button-${variant}`}
                        size='small'
                        variant={variant}
                        label='Filter'
                        hideLabel={false}
                        activeCount={8}
                    />,
                    <StyledFilterMenu
                        key={`menu-${variant}`}
                        dataTest={`small-label-menu-${variant}`}
                        size='small'
                        variant={variant}
                        label='Filter'
                        hideLabel={false}
                        activeCount={8}
                        popoverContent='Body'
                    />,
                ])}
                <StyledFilterButton dataTest='small-label-no-count' size='small' label='Filter' hideLabel={false} />
            </div>,
        )

        for (const kind of ['button', 'menu']) {
            for (const variant of ['outlined', 'text']) {
                const dataTest = `small-label-${kind}-${variant}`
                const button = byTestId(dataTest)
                const style = getComputedStyle(button)
                await expect(style.paddingLeft).toBe('5px')
                await expect(style.paddingRight).toBe('11px')
                await expect(Math.abs(button.getBoundingClientRect().height - 32)).toBeLessThanOrEqual(PX_TOLERANCE)

                const range = document.createRange()
                range.selectNodeContents(button.querySelector('div')!)
                const textEnd = range.getBoundingClientRect().right
                const badge = byTestId(`${dataTest}-count`).getBoundingClientRect()
                await expect(Math.abs(badge.left - textEnd)).toBeLessThanOrEqual(PX_TOLERANCE)
                await expect(Math.abs(button.getBoundingClientRect().right - (textEnd + 16))).toBeLessThanOrEqual(
                    PX_TOLERANCE,
                )
                await expectBadgeAtCorner(dataTest)
            }
        }

        // The padding follows the label, not the badge: no width jump when a count appears.
        await expect(
            Math.abs(
                byTestId('small-label-no-count').getBoundingClientRect().width -
                    byTestId('small-label-button-outlined').getBoundingClientRect().width,
            ),
        ).toBeLessThanOrEqual(PX_TOLERANCE)
    })

    it('keeps a caller className on StyledFilterButton next to the padding correction', async () => {
        mount(<StyledFilterButton dataTest='classed-filter' hideLabel className='ui:mt-2' />)

        await expect(byTestId('classed-filter')).toHaveClass('ui:mt-2')
        await expectPaddingX('classed-filter', '7px')
    })

    it('leaves a plain icon-only StyledButton at 42px wide (only the Filter trigger is corrected)', async () => {
        mount(
            <div style={{ display: 'flex', padding: 24 }}>
                <StyledButton
                    dataTest='plain-icon'
                    aria-label='Filter'
                    variant='outlined'
                    size='large'
                    startIcon={<FilterIcon width={24} height={24} />}
                />
            </div>,
        )

        await expectPaddingX('plain-icon', '8px')
        await expectSize(byTestId('plain-icon'), 42, 40)
    })
})
