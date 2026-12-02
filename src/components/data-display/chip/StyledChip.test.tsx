// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { StyledChip } from './StyledChip'

afterEach(cleanup)

describe('StyledChip without a layout-capable Range', () => {
    it('renders a string label when getClientRects is absent (jsdom)', () => {
        // jsdom implements Range but not layout, so `Range.getClientRects` does not exist there.
        // The wrap measurement must skip itself instead of throwing in a consumer's unit test.
        render(<StyledChip dataTest='chip' label='First Name' />)

        const chip = screen.getByTestId('chip')
        expect(chip.textContent).toBe('First Name')
        // A skipped measurement leaves the original one-line row as the default.
        expect(chip.className).toContain('items-center')
        expect(chip.className).not.toContain('items-start')
    })
})
