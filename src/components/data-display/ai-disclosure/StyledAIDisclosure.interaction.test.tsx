import { afterEach, beforeAll, describe, it } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
import { loadRobotoProbe, measureInk, ROBOTO_PROBE_FAMILY } from 'src/test-utils/measureInk'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledAIDisclosure } from './StyledAIDisclosure'

/**
 * ASMA-8602 — the "AI" text must sit in the middle of its 13px watermark pill.
 *
 * Same hazard as StyledLabel: uppercase text in a flex-centred box that is smaller than its line
 * box. Here the 10px text happens to land centred (2px above and below, inside the border), so
 * this pins that against later edits to the pill's size, padding or type.
 */
describe('StyledAIDisclosure watermark centring', () => {
    beforeAll(loadRobotoProbe)
    afterEach(cleanup)

    it('centres the AI text inside the watermark border', async () => {
        const { container } = mount(<StyledAIDisclosure />)
        const text = Array.from(container.querySelectorAll('span')).find((span) => span.textContent === 'AI')!
        const watermark = text.parentElement!
        const root = watermark.parentElement!

        // The component pins `font-family: Roboto`; swap in the bundled Roboto so the result never
        // depends on what the host has installed. Whiten the border (its 1px width stays, so the
        // geometry is unchanged) and blacken the text, so only the glyphs count as ink.
        root.style.fontFamily = `'${ROBOTO_PROBE_FAMILY}'`
        watermark.style.borderColor = 'white'
        watermark.style.backgroundColor = 'white'
        text.style.color = 'black'

        const ink = await measureInk(watermark)
        const border = 1

        await expect(ink.height).toBe(13)
        const above = ink.top - border
        const below = ink.bottom - border
        // One pixel of slack for rasterisation differences between hosts.
        await expect(
            Math.abs(above - below),
            `AI sits ${above}px below the top border and ${below}px above the bottom border`,
        ).toBeLessThanOrEqual(1)
    })
})
