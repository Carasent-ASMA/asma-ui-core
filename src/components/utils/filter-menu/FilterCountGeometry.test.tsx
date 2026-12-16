/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { StyledFilterButton } from './StyledFilterButton'
import { StyledFilterMenu } from './StyledFilterMenu'

const pillOf = (dataTest: string): HTMLElement => {
    const badge = screen.getByTestId(`${dataTest}-count`)
    return badge.querySelector<HTMLElement>('span[aria-hidden="true"]')!
}

describe('filter count badge inline geometry', () => {
    afterEach(cleanup)

    it('positions the badge 4px outside the top-right corner with inline styles on both controls', () => {
        render(
            <>
                <StyledFilterButton dataTest='button-filter' label='Filter' activeCount={8} />
                <StyledFilterMenu dataTest='menu-filter' label='Filter' activeCount={8} popoverContent='Body' />
            </>,
        )

        for (const dataTest of ['button-filter', 'menu-filter']) {
            const badge = screen.getByTestId(`${dataTest}-count`)
            expect(badge.style.position).toBe('absolute')
            expect(badge.style.top).toBe('-4px')
            expect(badge.style.right).toBe('-4px')
        }
    })

    it('sets 20px, 28px and 36px inline widths for 1 digit, 2 digits and 99+', () => {
        const { rerender } = render(<StyledFilterButton dataTest='sized-filter' label='Filter' activeCount={8} />)
        expect(pillOf('sized-filter').style.width).toBe('20px')

        rerender(<StyledFilterButton dataTest='sized-filter' label='Filter' activeCount={88} />)
        expect(pillOf('sized-filter').style.width).toBe('28px')

        rerender(<StyledFilterButton dataTest='sized-filter' label='Filter' activeCount={99} />)
        expect(pillOf('sized-filter').style.width).toBe('28px')

        rerender(<StyledFilterButton dataTest='sized-filter' label='Filter' activeCount={100} />)
        expect(pillOf('sized-filter').style.width).toBe('36px')
    })
})
