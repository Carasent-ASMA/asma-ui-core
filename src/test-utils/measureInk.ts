import { page } from 'vitest/browser'
import robotoUrl from 'src/styles/fonts/roboto/Roboto-Medium.ttf?url'

/**
 * Pixel-level checks for text that must sit visually centred in a small box (ASMA-8602).
 *
 * Box metrics cannot show this: flex centring centres the line box, and whether the *glyphs*
 * end up centred depends on the font's ascent/descent and on how the browser rounds the
 * baseline. Only the rendered pixels tell, so these helpers screenshot an element and find the
 * rows that hold ink.
 */

/**
 * Family name to put on the element under test. Roboto is loaded from the repo so a result
 * never depends on a system fallback font or the network. Every Roboto weight shares the same
 * vertical metrics (ascent, descent, cap height), so the bundled Medium file stands in for the
 * SemiBold the badges render.
 */
export const ROBOTO_PROBE_FAMILY = 'Roboto ink probe'

export const loadRobotoProbe = async (): Promise<void> => {
    const face = new FontFace(ROBOTO_PROBE_FAMILY, `url(${robotoUrl})`, { weight: '600' })
    document.fonts.add(await face.load())
}

export interface InkGaps {
    /** Element height in CSS px. */
    height: number
    /** CSS px between the element's top edge and the first row holding ink. */
    top: number
    /** CSS px between the last row holding ink and the element's bottom edge. */
    bottom: number
}

/**
 * Measures where dark pixels sit inside `element`. Columns within `insetX` CSS px of either
 * side are ignored, so side padding or a rounded border is never counted as text. The page
 * behind must be light and the text dark; anything else in the element must be light too.
 */
export const measureInk = async (element: HTMLElement, insetX = 0): Promise<InkGaps> => {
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
    const inset = Math.ceil(insetX * scale)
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
    if (inkRows.length === 0) throw new Error('measureInk: no dark pixels found in the element')

    return {
        height: image.height / scale,
        top: inkRows[0]! / scale,
        bottom: (image.height - 1 - inkRows[inkRows.length - 1]!) / scale,
    }
}
