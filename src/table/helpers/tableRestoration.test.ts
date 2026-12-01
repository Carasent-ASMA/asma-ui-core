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
        [300, 350, false],
        [384, 398, true],
    ])('row at %s–%s scrolls only when obscured: %s', (top, bottom, shouldScroll) => {
        // Scroller 100–400; sticky head 32px, so the visible span is 132–400.
        document.head.insertAdjacentHTML('beforeend', '<style id="restoration-test">tr { scroll-margin-top: 4px; scroll-margin-bottom: 4px }</style>')
        document.body.innerHTML = '<div><table><thead style="position: sticky"></thead><tbody><tr></tr></tbody></table></div>'
        const scroller = document.querySelector('div')!
        const row = document.querySelector('tr')!
        Object.defineProperty(scroller, 'clientHeight', { value: 300 })
        vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 500, 300))
        vi.spyOn(document.querySelector('thead')!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 500, 32))
        vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, top, 500, bottom - top))
        const focus = vi.spyOn(row, 'focus')
        const margins: string[] = []
        row.scrollIntoView = vi.fn(() => margins.push(row.style.scrollMarginTop, row.style.scrollMarginBottom))
        row.style.scrollMarginTop = '7px'
        restoreRowFocus(row, scroller)
        expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true, focusVisible: true })
        expect(row.scrollIntoView).toHaveBeenCalledTimes(shouldScroll ? 1 : 0)
        if (shouldScroll) expect(margins).toEqual(['36px', '4px'])
        expect(row.style.scrollMarginTop).toBe('7px')
        expect(row.style.scrollMarginBottom).toBe('')
        document.getElementById('restoration-test')!.remove()
    })
})
