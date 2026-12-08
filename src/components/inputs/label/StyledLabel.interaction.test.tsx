import { afterEach, beforeAll, describe, it } from 'vitest'
import { expect, page } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import robotoUrl from 'src/styles/fonts/roboto/Roboto-Medium.ttf?url'
import { StyledLabel } from './StyledLabel'

/**
 * ASMA-8602 — the label's capitals must sit in the middle of its 16px box.
 *
 * Flex centring centres the *line box*, and an always-uppercase label never uses the line's
 * descender room, so the capitals rendered 3px from the top and 5px from the bottom. Only the
 * rendered pixels show this: the computed box metrics look symmetric either way. So this
 * screenshots the label and measures where the ink actually is.
 *
 * Roboto is loaded from the repo so the result never depends on a system fallback font or the
 * network. Every Roboto weight shares the same vertical metrics (ascent, descent, cap height),
 * so the bundled Medium file stands in for the SemiBold the label renders.
 */
const FONT_FAMILY = 'Roboto ASMA-8602 probe'

const loadRoboto = async (): Promise<void> => {
    const face = new FontFace(FONT_FAMILY, `url(${robotoUrl})`, { weight: '600' })
    document.fonts.add(await face.load())
}

interface InkRows {
    height: number
    top: number
    bottom: number
}

/** First and last pixel rows inside the border that hold dark (text) pixels, in CSS px. */
const measureInk = async (element: HTMLElement): Promise<InkRows> => {
    const base64 = await page.elementLocator(element).screenshot({ save: false })
    const image = new Image()
    image.src = `data:image/png;base64,${base64}`
    await image.decode()

    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)

    const scale = image.height / element.getBoundingClientRect().height
    // Skip the border and the side padding so neither can be counted as ink.
    const inset = Math.ceil(6 * scale)
    const isInk = (x: number, y: number): boolean => data[(y * image.width + x) * 4]! < 128

    const inkRows: number[] = []
    for (let y = 0; y < image.height; y++) {
        for (let x = inset; x < image.width - inset; x++) {
            if (isInk(x, y)) {
                inkRows.push(y)
                break
            }
        }
    }

    return {
        height: image.height / scale,
        top: inkRows[0]! / scale,
        bottom: (image.height - 1 - inkRows[inkRows.length - 1]!) / scale,
    }
}

describe('StyledLabel vertical centring', () => {
    beforeAll(loadRoboto)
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
                <div style={{ fontFamily: `'${FONT_FAMILY}'` }}>
                    <StyledLabel dataTest='label-under-test' className={className}>
                        DTP
                    </StyledLabel>
                </div>,
            )
            const label = container.querySelector<HTMLElement>('[data-testid="label-under-test"]')!

            const ink = await measureInk(label)

            await expect(ink.height).toBe(16)
            // One pixel of slack for rasterisation differences between hosts. The defect was 2px.
            await expect(
                Math.abs(ink.top - ink.bottom),
                `caps sit ${ink.top}px from the top and ${ink.bottom}px from the bottom`,
            ).toBeLessThanOrEqual(1)
        })
    }
})
