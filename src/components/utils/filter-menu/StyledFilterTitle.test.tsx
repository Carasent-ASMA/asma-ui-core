import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StyledFilterTitle } from './StyledFilterTitle'

describe('StyledFilterTitle (ASMA-9447)', () => {
    it('renders only the label at count 0', () => {
        const html = renderToStaticMarkup(<StyledFilterTitle label='Filter' count={0} dataTest='orders-filter' />)

        expect(html).toContain('>Filter<')
        expect(html).not.toContain('-count"')
    })

    it.each([
        [1, '1'],
        [88, '88'],
        [120, '99+'],
    ])('shows count %i as %s in an aria-hidden badge named after the trigger testid', (count, text) => {
        const html = renderToStaticMarkup(<StyledFilterTitle label='Filtrer' count={count} dataTest='orders-filter' />)

        expect(html).toContain('>Filtrer<')
        expect(html).toContain('data-testid="orders-filter-count"')
        expect(html).toContain(`>${text}<`)
        expect(html).toMatch(
            /data-testid="orders-filter-count"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*data-testid="orders-filter-count"/,
        )
        expect(html).not.toContain(`(${count})`)
    })

    it('falls back to filter-title-count without a testid', () => {
        const html = renderToStaticMarkup(<StyledFilterTitle label='Filter' count={3} />)

        expect(html).toContain('data-testid="filter-title-count"')
    })
})
