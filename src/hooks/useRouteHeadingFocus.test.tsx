// @vitest-environment jsdom
import { StrictMode } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRouteHeadingFocus } from './useRouteHeadingFocus'

const Heading = ({ route, action, visible = true }: {
    route: string
    action?: 'PUSH' | 'POP' | 'REPLACE'
    visible?: boolean
}): JSX.Element => {
    const ref = useRouteHeadingFocus(route, action)
    return <>{visible && <h1 ref={ref} tabIndex={-1}>{route}</h1>}</>
}

afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('route heading focus', () => {
    it('focuses only a changed PUSH, with preventScroll, once in StrictMode', () => {
        const focus = vi.spyOn(HTMLElement.prototype, 'focus')
        const view = render(<StrictMode><Heading route='a' action='PUSH' /></StrictMode>)
        expect(focus).not.toHaveBeenCalled()
        view.rerender(<StrictMode><Heading route='b' action='PUSH' /></StrictMode>)
        expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
        view.rerender(<StrictMode><Heading route='b' action='PUSH' /></StrictMode>)
        expect(focus).toHaveBeenCalledTimes(1)
    })

    it.each(['POP', 'REPLACE', undefined] as const)('skips %s', (action) => {
        const focus = vi.spyOn(HTMLElement.prototype, 'focus')
        const view = render(<Heading route='a' action='PUSH' />)
        view.rerender(<Heading route='b' action={action} />)
        expect(focus).not.toHaveBeenCalled()
    })

    it('focuses a late title after PUSH, but cancels that request on POP', () => {
        const focus = vi.spyOn(HTMLElement.prototype, 'focus')
        const view = render(<Heading route='a' action='POP' />)
        view.rerender(<Heading route='b' action='PUSH' visible={false} />)
        view.rerender(<Heading route='b' action='PUSH' />)
        expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
        focus.mockClear()
        view.rerender(<Heading route='c' action='PUSH' visible={false} />)
        view.rerender(<Heading route='a' action='POP' />)
        expect(focus).not.toHaveBeenCalled()
    })
})
