import { afterEach, describe, it, vi } from 'vitest'
import { expect, page, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { RestorationTable, restoredRow, rowClearsStickyBars } from 'src/test-utils/tableRestorationFixture'
import type { TableScrollPosition } from '../types'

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
        await expect(focus).toHaveBeenCalledWith({ preventScroll: true })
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
})
