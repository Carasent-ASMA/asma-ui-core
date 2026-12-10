import { afterEach, beforeAll, describe, it } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
import { loadRobotoProbe, measureInk, ROBOTO_PROBE_FAMILY } from 'src/test-utils/measureInk'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledLabel } from './StyledLabel'

/**
 * ASMA-8602 — the label's capitals must sit in the middle of its 16px box, at every zoom level.
 *
 * Flex centring centres the *line box*, and an always-uppercase label never uses the line's
 * descender room, so the capitals first rendered 3px from the top and 5px from the bottom. A 1px
 * padding nudge fixed that at 100% only: where the glyphs land in the line depends on how the
 * browser rounds the font's ascent, which changes with zoom, so at 300% the text sat 4 screen px
 * low. Trimming the text to its capitals (`text-box: trim-both cap alphabetic`) makes the
 * centring independent of font metrics. Only the rendered pixels show any of this: the computed
 * box metrics look symmetric either way.
 *
 * CSS `zoom` on a wrapper stands in for browser zoom: both scale layout, not just the raster, and
 * it is layout rounding that moved the text. Device-pixel-ratio scaling alone never did.
 */
describe('StyledLabel vertical centring', () => {
    beforeAll(loadRobotoProbe)
    afterEach(cleanup)

    // White fill and border, black text: only the glyphs are dark. The DTP consumer adds a 1px
    // border, so the bordered case is the one that shipped the defect.
    const looks = [
        { name: 'without a border', className: 'ui:bg-white ui:text-black' },
        { name: 'with a 1px consumer border', className: 'ui:bg-white ui:text-black ui:border ui:border-white' },
    ]
    // 100% to 400%. 110% is left out: a 17.6px box cannot split evenly into whole pixels, so it
    // is off by under one screen pixel whatever the CSS does.
    const zooms = [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4]

    for (const { name, className } of looks) {
        for (const zoom of zooms) {
            it(`centres uppercase text ${name} at ${zoom * 100}% zoom`, async () => {
                const { container } = mount(
                    <div style={{ fontFamily: `'${ROBOTO_PROBE_FAMILY}'`, zoom }}>
                        <StyledLabel dataTest='label-under-test' className={className}>
                            DTP
                        </StyledLabel>
                    </div>,
                )
                const label = container.querySelector<HTMLElement>('[data-testid="label-under-test"]')!

                // Skip the 6px side padding so the border is never counted as ink. Under CSS zoom the
                // element's rect is already in screen pixels, so these gaps are screen pixels too.
                const ink = await measureInk(label, 6 * zoom)

                await expect(ink.height).toBe(16 * zoom)
                // Equal to the screen pixel. The 100% fix alone left 4px of difference at 300%.
                await expect(
                    Math.abs(ink.top - ink.bottom),
                    `caps sit ${ink.top}px from the top and ${ink.bottom}px from the bottom at ${zoom * 100}%`,
                ).toBeLessThanOrEqual(0)
            })
        }
    }
})

describe('StyledLabel text', () => {
    afterEach(cleanup)

    it('still ends a long label in an ellipsis when the consumer lets it shrink', async () => {
        // The templates list (asma-app-activities) passes `min-w-0` and a `truncate` span (`ui:` here, the test's stylesheet).
        const { container } = mount(
            <div style={{ width: 60, display: 'flex' }}>
                <StyledLabel dataTest='long-label' className='ui:min-w-0'>
                    <span className='ui:truncate'>A very long label that cannot fit</span>
                </StyledLabel>
            </div>,
        )
        const label = container.querySelector<HTMLElement>('[data-testid="long-label"]')!
        const text = label.firstElementChild as HTMLElement

        await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(60)
        await expect(text.scrollWidth, 'the text overflows its box').toBeGreaterThan(text.clientWidth)
        await expect(getComputedStyle(text).textOverflow).toBe('ellipsis')
    })

    it('never clips the text vertically, so a ring above a capital (Å) stays whole', async () => {
        const { container } = mount(<StyledLabel dataTest='label'>Å</StyledLabel>)
        const text = container.querySelector<HTMLElement>('[data-testid="label"]')!.firstElementChild!

        await expect(getComputedStyle(text).overflowY).toBe('visible')
    })
})
