import { afterEach, describe, it, vi } from 'vitest'
import { expect, page, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { RestorationTable, restoredRow, rowClearsStickyBars } from 'src/test-utils/tableRestorationFixture'
import type { TableScrollPosition, TableScrollRestoration } from '../types'

afterEach(async () => {
    cleanup()
    vi.restoreAllMocks()
    await page.viewport(1280, 720)
})

describe('ASMA-9108 scoped scroll and focus restoration', () => {
    it.each([true, false])('restores the actual owner with stickyFooter=%s', async (stickyFooter) => {
        const scrollRef = vi.fn()
        const onPositionChange = vi.fn()
        const owner = stickyFooter ? 'wrapper' : 'table'
        mount(<RestorationTable stickyFooter={stickyFooter} restoration={{
            areaId: 'people', position: { areaId: 'people', owner, top: 350, left: 0 }, scrollRef, onPositionChange,
        }} />)
        const element = scrollRef.mock.calls[0]![0] as HTMLDivElement
        await expect(scrollRef).toHaveBeenCalledWith(element, owner)
        await expect(element.scrollTop).toBe(350)
        element.scrollTop = 425
        await waitFor(() => expect(onPositionChange).toHaveBeenLastCalledWith({ areaId: 'people', owner, top: 425, left: 0 }))
    })

    it('switches desktop → mobile → desktop without replaying stale coordinates or leaving the old ref attached', async () => {
        const scrollRef = vi.fn()
        const position: TableScrollPosition = { areaId: 'people', owner: 'wrapper', top: 400, left: 0 }
        mount(<RestorationTable restoration={{ areaId: 'people', position, scrollRef }} />)
        const desktop = scrollRef.mock.calls[0]![0] as HTMLDivElement
        await expect(desktop.scrollTop).toBe(400)
        await page.viewport(390, 844)
        await waitFor(() => expect(scrollRef).toHaveBeenCalledWith(null, 'wrapper'))
        const mobile = scrollRef.mock.lastCall![0] as HTMLDivElement
        await expect(scrollRef).toHaveBeenLastCalledWith(mobile, 'table')
        await expect(mobile.scrollTop).toBe(0)
        await page.viewport(1280, 720)
        await waitFor(() => expect(scrollRef.mock.lastCall?.[1]).toBe('wrapper'))
        await expect((scrollRef.mock.lastCall![0] as HTMLDivElement).scrollTop).toBe(0)
    })

    it('ignores positions for a different area or owner on first mount', async () => {
        const scrollRef = vi.fn()
        const view = mount(<RestorationTable restoration={{ areaId: 'people', scrollRef,
            position: { areaId: 'other', owner: 'wrapper', top: 400, left: 0 },
        }} />)
        await expect((scrollRef.mock.lastCall![0] as HTMLDivElement).scrollTop).toBe(0)
        view.rerender(<RestorationTable restoration={{ areaId: 'people', scrollRef,
            position: { areaId: 'people', owner: 'table', top: 400, left: 0 },
        }} />)
        await expect((scrollRef.mock.lastCall![0] as HTMLDivElement).scrollTop).toBe(0)
    })

    it('keeps two areas and duplicate row IDs independent, focusing with preventScroll and no redundant scroll', async () => {
        const firstRef = vi.fn()
        const secondRef = vi.fn()
        const first = { areaId: 'first', scrollRef: firstRef, position: { areaId: 'first', owner: 'wrapper', top: 100, left: 0 } as const }
        const second = { areaId: 'second', scrollRef: secondRef, position: { areaId: 'second', owner: 'wrapper', top: 200, left: 0 } as const }
        const view = mount(<><RestorationTable restoration={first} /><RestorationTable restoration={second} /></>)
        const rows = view.container.querySelectorAll<HTMLTableRowElement>('[id="row-5"]')
        const focus = vi.spyOn(rows[1]!, 'focus')
        const scroll = vi.spyOn(rows[1]!, 'scrollIntoView')
        view.rerender(<><RestorationTable restoration={first} /><RestorationTable restoration={second} openedRowId='row-5' /></>)
        await expect(document.activeElement).toBe(rows[1])
        await expect(rows[1]!.tabIndex).toBe(0)
        await expect(rows[0]).not.toHaveFocus()
        await expect(focus).toHaveBeenCalledWith({ preventScroll: true, focusVisible: true })
        await expect(scroll).not.toHaveBeenCalled()
        await expect((firstRef.mock.lastCall![0] as HTMLDivElement).scrollTop).toBe(100)
        await expect((secondRef.mock.lastCall![0] as HTMLDivElement).scrollTop).toBe(200)
    })

    it.each([true, false])('clears sticky header and footer when restoring above or below the viewport (stickyFooter=%s)', async (stickyFooter) => {
        const view = mount(<RestorationTable stickyFooter={stickyFooter} />)
        const below = restoredRow(view.container, 'row-20')
        const scroll = vi.spyOn(below, 'scrollIntoView')
        view.rerender(<RestorationTable stickyFooter={stickyFooter} openedRowId='row-20' />)
        await expect(below).toHaveFocus()
        await expect(scroll).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
        await waitFor(() => expect(rowClearsStickyBars(below)).toBe(true))
        await expect(getComputedStyle(below).scrollMarginTop).toBe('4px')
        view.rerender(<RestorationTable stickyFooter={stickyFooter} openedRowId='row-2' />)
        const above = restoredRow(view.container, 'row-2')
        await expect(above).toHaveFocus()
        await expect(rowClearsStickyBars(above)).toBe(true)
    })

    // The inline footer (`.table-bottom`) is `position: sticky; bottom: auto`: it sticks sideways only, so it never covers a
    // row and must not add clearance. Only the 1px `.table-hscroll` pins to the bottom of the scroll box.
    describe.each([
        { layout: 'desktop stickyFooter=false', width: 1280, height: 720, stickyFooter: false },
        { layout: 'mobile 390×844', width: 390, height: 844, stickyFooter: true },
    ])('inline footer on $layout', ({ width, height, stickyFooter }) => {
        const scrollBox = (row: HTMLTableRowElement): HTMLElement => {
            let node = row.parentElement
            while (node && !['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) node = node.parentElement
            if (!node) throw new Error('Missing scroll owner')
            return node
        }

        it('leaves an already visible row near the bottom where it is', async () => {
            await page.viewport(width, height)
            const view = mount(<RestorationTable stickyFooter={stickyFooter} />)
            const row = restoredRow(view.container, 'row-8')
            const scroller = scrollBox(row)
            scroller.scrollTop += row.getBoundingClientRect().bottom - (scroller.getBoundingClientRect().bottom - 12)
            const top = scroller.scrollTop
            const scroll = vi.spyOn(row, 'scrollIntoView')
            view.rerender(<RestorationTable stickyFooter={stickyFooter} openedRowId='row-8' />)
            await expect(row).toHaveFocus()
            await expect(scroll).not.toHaveBeenCalled()
            await expect(scroller.scrollTop).toBe(top)
        })

        it('clears the horizontal scrollbar below an obscured row by its margin, not by the footer height', async () => {
            await page.viewport(width, height)
            const view = mount(<RestorationTable stickyFooter={stickyFooter} />)
            const row = restoredRow(view.container, 'row-20')
            view.rerender(<RestorationTable stickyFooter={stickyFooter} openedRowId='row-20' />)
            await expect(row).toHaveFocus()
            const bar = view.container.querySelector<HTMLElement>('[class*="table-hscroll"]')!
            await waitFor(() => expect(bar.getBoundingClientRect().top - row.getBoundingClientRect().bottom).toBeCloseTo(4, 0))
        })
    })

    it('applies an area\'s position again when switching away and back, and restores its opened row again', async () => {
        const scrollRef = vi.fn()
        const a = (): TableScrollRestoration => ({ areaId: 'a', scrollRef, position: { areaId: 'a', owner: 'wrapper', top: 300, left: 0 } })
        const b = (): TableScrollRestoration => ({ areaId: 'b', scrollRef, position: { areaId: 'a', owner: 'wrapper', top: 300, left: 0 } })
        const view = mount(<RestorationTable restoration={a()} openedRowId='row-9' />)
        const scroller = scrollRef.mock.lastCall![0] as HTMLDivElement
        await expect(scroller.scrollTop).toBe(300)
        await expect(restoredRow(view.container, 'row-9')).toHaveFocus()
        view.rerender(<RestorationTable restoration={b()} openedRowId='row-9' />)
        scroller.scrollTop = 0
        ;(document.activeElement as HTMLElement).blur()
        view.rerender(<RestorationTable restoration={a()} openedRowId='row-9' />)
        await expect(scroller.scrollTop).toBe(300)
        await expect(restoredRow(view.container, 'row-9')).toHaveFocus()
    })

    it('keeps the scroller ref attached when only onPositionChange changes', async () => {
        const scrollRef = vi.fn()
        const view = mount(<RestorationTable restoration={{ areaId: 'people', scrollRef, onPositionChange: () => undefined }} />)
        const calls = scrollRef.mock.calls.length
        view.rerender(<RestorationTable restoration={{ areaId: 'people', scrollRef, onPositionChange: () => undefined }} />)
        await expect(scrollRef.mock.calls).toHaveLength(calls)
    })

    it('waits for loading, reports a missing row once, and restores when rows arrive', async () => {
        const missing = vi.fn()
        const view = mount(<RestorationTable loading openedRowId='deleted' missing={missing} />)
        await expect(missing).not.toHaveBeenCalled()
        view.rerender(<RestorationTable openedRowId='deleted' missing={missing} />)
        await expect(missing).toHaveBeenCalledWith('deleted')
        view.rerender(<RestorationTable openedRowId='deleted' missing={missing} />)
        await expect(missing).toHaveBeenCalledTimes(1)
        view.rerender(<RestorationTable loading openedRowId='row-20' missing={missing} />)
        view.rerender(<RestorationTable openedRowId='row-20' missing={missing} />)
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()
    })

    it.each([
        ['clicks', 'row-20', async () => userEvent.click(document.querySelector('input')!)],
        ['presses a key', 'row-20', async () => { document.querySelector('input')!.focus(); await userEvent.keyboard('a') }],
        ['clicks', 'deleted', async () => userEvent.click(document.querySelector('input')!)],
        ['presses a key', 'deleted', async () => { document.querySelector('input')!.focus(); await userEvent.keyboard('a') }],
    ])('keeps the user\'s focus and reports nothing when the user %s while %s is pending on a loading table', async (_action, id, interact) => {
        const missing = vi.fn()
        const view = mount(<><input aria-label='Search' /><RestorationTable loading openedRowId={id} missing={missing} /></>)
        await interact()
        view.rerender(<><input aria-label='Search' /><RestorationTable openedRowId={id} missing={missing} /></>)
        await expect(view.container.querySelector('input')).toHaveFocus()
        await expect(missing).not.toHaveBeenCalled()
    })

    it('shows the focus ring on a restored row even after a mouse click', async () => {
        const view = mount(<><button type='button'>Open</button><RestorationTable /></>)
        await userEvent.click(view.container.querySelector('button')!)
        view.rerender(<><button type='button'>Open</button><RestorationTable openedRowId='row-20' /></>)
        const row = restoredRow(view.container, 'row-20')
        await expect(row).toHaveFocus()
        await expect(row.matches(':focus-visible')).toBe(true)
    })

    it('handles an opened row once: filtering it away and back neither reports it missing nor steals focus', async () => {
        const missing = vi.fn()
        const view = mount(<><input aria-label='Search' /><RestorationTable missing={missing} /></>)
        const search = view.container.querySelector('input')!
        view.rerender(<><input aria-label='Search' /><RestorationTable openedRowId='row-20' missing={missing} /></>)
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()
        view.rerender(<><input aria-label='Search' /><RestorationTable openedRowId='row-20' missing={missing} search='Participant 3' /></>)
        await expect(missing).not.toHaveBeenCalled()
        search.focus()
        view.rerender(<><input aria-label='Search' /><RestorationTable openedRowId='row-20' missing={missing} /></>)
        await expect(search).toHaveFocus()
        await expect(missing).not.toHaveBeenCalled()
    })

    it.each([true, false])('does not move a scrolled table when the sticky header is clicked or tabbed into (stickyFooter=%s)', async (stickyFooter) => {
        const scrollRef = vi.fn()
        const owner = stickyFooter ? 'wrapper' : 'table'
        const view = mount(<><input aria-label='Before' /><RestorationTable stickyFooter={stickyFooter} restoration={{
            areaId: 'people', scrollRef, position: { areaId: 'people', owner, top: 500, left: 0 },
        }} /></>)
        const scroller = scrollRef.mock.lastCall![0] as HTMLDivElement
        await expect(scroller.scrollTop).toBe(500)
        await userEvent.click(view.container.querySelector<HTMLElement>('thead [role="button"]')!)
        await expect(scroller.scrollTop).toBe(500)
        view.container.querySelector('input')!.focus()
        await userEvent.tab()
        await expect(view.container.querySelector('thead')).toContainElement(document.activeElement as HTMLElement)
        await userEvent.keyboard('{ArrowRight}{ArrowLeft}')
        await expect(scroller.scrollTop).toBe(500)
        await userEvent.tab({ shift: true })
        await expect(scroller.scrollTop).toBe(500)
    })

    it('recovers focus to h1 when refetch removes the restored row and returns it when a later refetch brings it back without user input', async () => {
        const view = mount(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' /></>)
        const heading = view.container.querySelector('h1')!
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()

        // Background refetch drops row-20 without user input: focus lands on h1 rather than document.body.
        view.rerender(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' search='Participant 3' /></>)
        await expect(heading).toHaveFocus()

        // Later refetch brings row-20 back while h1 still holds focus: focus returns to row-20.
        view.rerender(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' /></>)
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()
    })

    it('keeps user-moved focus when refetch brings back a previously missing row', async () => {
        const view = mount(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' /></>)
        const heading = view.container.querySelector('h1')!
        const filter = view.container.querySelector('input')!
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()

        view.rerender(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' search='Participant 3' /></>)
        await expect(heading).toHaveFocus()

        await userEvent.click(filter)
        await expect(filter).toHaveFocus()

        view.rerender(<><h1>Participants</h1><input aria-label='Filter' /><RestorationTable openedRowId='row-20' /></>)
        await expect(filter).toHaveFocus()
    })

    it('restores row focus when a loading skeleton refetch unmounts and returns the previously focused row', async () => {
        const view = mount(<><h1>Participants</h1><RestorationTable openedRowId='row-20' /></>)
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()

        // Refetch shows a loading skeleton that unmounts the row and drops focus to body.
        view.rerender(<><h1>Participants</h1><RestorationTable loading openedRowId='row-20' /></>)
        view.rerender(<><h1>Participants</h1><RestorationTable openedRowId='row-20' /></>)
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()
    })

    it('does not steal focus when the user wheel-scrolls while h1 holds focus for a dropped row', async () => {
        const view = mount(<><h1>Participants</h1><RestorationTable openedRowId='row-20' /></>)
        const heading = view.container.querySelector('h1')!
        await expect(restoredRow(view.container, 'row-20')).toHaveFocus()

        view.rerender(<><h1>Participants</h1><RestorationTable openedRowId='row-20' search='Participant 3' /></>)
        await expect(heading).toHaveFocus()

        window.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))
        view.rerender(<><h1>Participants</h1><RestorationTable openedRowId='row-20' /></>)
        await expect(heading).toHaveFocus()
    })
})
