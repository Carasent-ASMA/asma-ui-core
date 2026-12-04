import { afterEach, it, vi } from 'vitest'
import { expect } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { useRouteHeadingFocus } from './useRouteHeadingFocus'

const Page = ({ route, action }: { route: string; action: 'PUSH' | 'POP' | 'REPLACE' }): JSX.Element => {
    const ref = useRouteHeadingFocus(route, action)
    return <div style={{ height: 200, overflow: 'auto' }}>
        <h1 ref={ref} tabIndex={-1}>{route}</h1>
        <div style={{ height: 1000 }}>Page content</div>
        <button>Keep focus</button>
    </div>
}

afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('PUSH focuses the h1 without scrolling; POP and REPLACE preserve focus and scroll', async () => {
    const view = mount(<Page route='a' action='POP' />)
    const scroller = view.container.firstElementChild as HTMLElement
    const heading = view.container.querySelector('h1')!
    const button = view.container.querySelector('button')!
    const focus = vi.spyOn(heading, 'focus')
    scroller.scrollTop = 400
    view.rerender(<Page route='b' action='PUSH' />)
    await expect(heading).toHaveFocus()
    await expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    await expect(focus).toHaveBeenCalledTimes(1)
    await expect(scroller.scrollTop).toBe(400)
    button.focus({ preventScroll: true })
    view.rerender(<Page route='a' action='POP' />)
    await expect(button).toHaveFocus()
    view.rerender(<Page route='tab' action='REPLACE' />)
    await expect(button).toHaveFocus()
    await expect(scroller.scrollTop).toBe(400)
    await expect(focus).toHaveBeenCalledTimes(1)
})
