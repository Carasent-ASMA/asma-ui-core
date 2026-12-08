import { afterEach, beforeAll, describe, it } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
import { loadRobotoProbe, measureInk, ROBOTO_PROBE_FAMILY } from 'src/test-utils/measureInk'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledLabel } from './StyledLabel'

/**
 * ASMA-8602 — the label's capitals must sit in the middle of its 16px box.
 *
 * Flex centring centres the *line box*, and an always-uppercase label never uses the line's
 * descender room, so the capitals rendered 3px from the top and 5px from the bottom. Only the
 * rendered pixels show this: the computed box metrics look symmetric either way.
 */
describe('StyledLabel vertical centring', () => {
    beforeAll(loadRobotoProbe)
    afterEach(cleanup)

    // White fill and border, black text: only the glyphs are dark. The DTP consumer adds a 1px
    // border, so the bordered case is the one that shipped the defect.
    const cases = [
        { name: 'without a border', className: 'bg-white text-black' },
        { name: 'with a 1px consumer border', className: 'bg-white text-black border border-white' },
    ]

    for (const { name, className } of cases) {
        it(`centres uppercase text ${name}`, async () => {
            const { container } = mount(
                <div style={{ fontFamily: `'${ROBOTO_PROBE_FAMILY}'` }}>
                    <StyledLabel dataTest='label-under-test' className={className}>
                        DTP
                    </StyledLabel>
                </div>,
            )
            const label = container.querySelector<HTMLElement>('[data-testid="label-under-test"]')!

            // Skip the 6px side padding so the border is never counted as ink.
            const ink = await measureInk(label, 6)

            await expect(ink.height).toBe(16)
            // One pixel of slack for rasterisation differences between hosts. The defect was 2px.
            await expect(
                Math.abs(ink.top - ink.bottom),
                `caps sit ${ink.top}px from the top and ${ink.bottom}px from the bottom`,
            ).toBeLessThanOrEqual(1)
        })
    }
})
