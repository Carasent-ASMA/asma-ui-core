// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusPageHeading } from './focusPageHeading'

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

describe('focusPageHeading (ASMA-9191)', () => {
    it('returns null when no h1 is present', () => {
        render(<div><h2>Not main heading</h2></div>)
        expect(focusPageHeading()).toBeNull()
    })

    it('adds transient tabindex=-1 only when absent, focuses with preventScroll+focusVisible, and removes it on blur', () => {
        const view = render(
            <>
                <h1>Page title</h1>
                <button type='button'>Next</button>
            </>,
        )
        const heading = view.container.querySelector('h1')!
        const button = view.container.querySelector('button')!
        const focus = vi.spyOn(heading, 'focus')

        expect(focusPageHeading()).toBe(heading)
        expect(heading.getAttribute('tabindex')).toBe('-1')
        expect(focus).toHaveBeenCalledExactlyOnceWith({ focusVisible: true, preventScroll: true })
        expect(document.activeElement).toBe(heading)

        button.focus()
        expect(heading.hasAttribute('tabindex')).toBe(false)
    })

    it('keeps a preexisting tabindex when blurred', () => {
        const view = render(
            <>
                <h1 tabIndex={-1}>Existing focusable heading</h1>
                <button type='button'>Next</button>
            </>,
        )
        const heading = view.container.querySelector('h1')!
        const button = view.container.querySelector('button')!

        focusPageHeading()
        expect(document.activeElement).toBe(heading)
        button.focus()
        expect(heading.getAttribute('tabindex')).toBe('-1')
    })
})
