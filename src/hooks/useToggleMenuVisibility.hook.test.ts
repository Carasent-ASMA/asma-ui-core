/**
 * @vitest-environment jsdom
 */
import { act, renderHook } from '@testing-library/react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { useToggleMenuVisibility as useHooksToggleMenuVisibility } from './useToggleMenuVisibility.hook'
import { useToggleMenuVisibility as useDatetimeToggleMenuVisibility } from 'src/datetime/hooks/useToggleMenuVisibility.hook'
import {
    useKeyboardSelectMenu,
    useToggleMenuVisibility as useTableToggleMenuVisibility,
} from 'src/table/hooks/useToggleMenuVisibility.hook'

const openEvent = (button: HTMLButtonElement) =>
    ({ currentTarget: button }) as unknown as ReactMouseEvent<HTMLElement | SVGSVGElement>

const hookCases = [
    ['src/hooks', useHooksToggleMenuVisibility],
    ['src/datetime/hooks', useDatetimeToggleMenuVisibility],
    ['src/table/hooks', useTableToggleMenuVisibility],
] as const

describe.each(hookCases)('useToggleMenuVisibility in %s (ASMA-9294 U3)', (_path, useToggleMenu) => {
    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('returns triggerProps with aria-haspopup=menu and aria-expanded tracking open', () => {
        const button = document.createElement('button')
        document.body.append(button)
        const { result } = renderHook(() => useToggleMenu())
        const event = openEvent(button)

        expect(result.current.triggerProps).toEqual({ 'aria-haspopup': 'menu', 'aria-expanded': false })
        expect(result.current.open).toBe(false)

        act(() => result.current.handleOpen(event))
        expect(result.current.open).toBe(true)
        expect(result.current.anchorEl).toBe(button)
        expect(result.current.triggerProps).toEqual({ 'aria-haspopup': 'menu', 'aria-expanded': true })

        act(() => result.current.handleClose())
        expect(result.current.open).toBe(false)
        expect(result.current.triggerProps).toEqual({ 'aria-haspopup': 'menu', 'aria-expanded': false })
    })
})

describe('useKeyboardSelectMenu triggerProps (ASMA-9294 U3)', () => {
    it('forwards the same menu trigger props', () => {
        const button = document.createElement('button')
        document.body.append(button)
        const { result } = renderHook(() =>
            useKeyboardSelectMenu({
                optionCount: 2,
                selectedIndex: 0,
                onSelect: () => undefined,
            }),
        )

        expect(result.current.triggerProps).toEqual({ 'aria-haspopup': 'menu', 'aria-expanded': false })

        act(() => result.current.handleOpen(openEvent(button)))
        expect(result.current.triggerProps).toEqual({ 'aria-haspopup': 'menu', 'aria-expanded': true })
    })
})
