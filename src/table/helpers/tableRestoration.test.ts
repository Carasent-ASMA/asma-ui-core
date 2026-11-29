// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { matchesScrollOwner, restoreRowFocus } from './tableRestoration'

afterEach(() => vi.restoreAllMocks())

describe('table restoration', () => {
    it('accepts only finite coordinates from the same area and scroll owner', () => {
        const position = { areaId: 'participants', owner: 'wrapper', top: 180, left: 25 } as const
        expect(matchesScrollOwner(position, 'participants', 'wrapper')).toBe(true)
        expect(matchesScrollOwner(position, 'other', 'wrapper')).toBe(false)
        expect(matchesScrollOwner(position, 'participants', 'table')).toBe(false)
        expect(matchesScrollOwner({ ...position, top: NaN }, 'participants', 'wrapper')).toBe(false)
    })

    it.each([
        [150, 200, false],
        [110, 160, true],
        [300, 350, true],
    ])('row at %s–%s scrolls only when obscured: %s', (top, bottom, shouldScroll) => {
        const scroller = document.createElement('div')
        const row = document.createElement('tr')
        scroller.style.scrollPaddingTop = '32px'
        scroller.style.scrollPaddingBottom = '60px'
        row.style.scrollMarginTop = '4px'
        row.style.scrollMarginBottom = '4px'
        document.body.append(scroller)
        scroller.append(row)
        Object.defineProperty(scroller, 'clientHeight', { value: 300 })
        vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 500, 300))
        vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 500, bottom - top))
        const focus = vi.spyOn(row, 'focus')
        const scroll = vi.fn()
        row.scrollIntoView = scroll
        restoreRowFocus(row, scroller)
        expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
        if (shouldScroll) expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
        else expect(scroll).not.toHaveBeenCalled()
        scroller.remove()
    })
})
