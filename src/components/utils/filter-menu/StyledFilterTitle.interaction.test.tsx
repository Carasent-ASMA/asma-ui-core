import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledDialog } from 'src/components/feedback/dialog/StyledDialog'
import { StyledFilterButton } from './StyledFilterButton'
import { StyledFilterTitle } from './StyledFilterTitle'

const byTestId = (id: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)

describe('StyledFilterTitle in a real browser (ASMA-9447)', () => {
    afterEach(cleanup)

    it('draws no badge at count 0', async () => {
        mount(<StyledFilterTitle label='Filter' count={0} dataTest='zero' />)

        await expect(document.body.textContent).toContain('Filter')
        await expect(byTestId('zero-count')).toBeNull()
    })

    it('draws the trigger pill: 20 / 28 / 36px wide, 20px high, 8px after the label, centred on it', async () => {
        mount(
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 16 }}>
                <StyledFilterTitle label='Filter' count={1} dataTest='one' />
                <StyledFilterTitle label='Filter' count={88} dataTest='eighty-eight' />
                <StyledFilterTitle label='Filter' count={120} dataTest='capped' />
                <StyledFilterButton dataTest='trigger' label='Filter' activeCount={88} />
            </div>,
        )

        for (const [dataTest, width, text] of [
            ['one', 20, '1'],
            ['eighty-eight', 28, '88'],
            ['capped', 36, '99+'],
        ] as const) {
            const badge = byTestId(`${dataTest}-count`)!
            const label = badge.previousElementSibling!.getBoundingClientRect()
            const rect = badge.getBoundingClientRect()

            await expect(badge.textContent).toBe(text)
            await expect(rect.width).toBeCloseTo(width, 0)
            await expect(rect.height).toBeCloseTo(20, 0)
            await expect(rect.left - label.right).toBeCloseTo(8, 0)
            await expect(rect.top + rect.height / 2).toBeCloseTo(label.top + label.height / 2, 0)
        }

        // Same pill as the trigger badge for the same count.
        const title = getComputedStyle(
            byTestId('eighty-eight-count')!.querySelector('span') ?? byTestId('eighty-eight-count')!,
        )
        const trigger = getComputedStyle(byTestId('trigger-count')!.querySelector('span') ?? byTestId('trigger-count')!)
        await expect(title.backgroundColor).toBe(trigger.backgroundColor)
        await expect(title.color).toBe(trigger.color)
        await expect(byTestId('eighty-eight-count')!.getBoundingClientRect().width).toBeCloseTo(
            byTestId('trigger-count')!.getBoundingClientRect().width,
            0,
        )
    })

    it('keeps the dialog accessible name to the label: the badge is aria-hidden', async () => {
        mount(
            <StyledDialog
                open
                dataTest='filter-dialog'
                onClose={() => undefined}
                onCloseText='Close'
                dialogLabel='Søknader'
                dialogTitle={<StyledFilterTitle label='Filter' count={12} dataTest='dialog-filter' />}
            >
                <div>Body</div>
            </StyledDialog>,
        )

        const dialog = await waitFor(() => {
            const element = document.querySelector<HTMLDialogElement>('dialog[data-testid="filter-dialog"]')
            if (!element) throw new Error('dialog not mounted')
            return element
        })
        await expect(byTestId('dialog-filter-count')).toHaveAttribute('aria-hidden', 'true')
        await expect(byTestId('dialog-filter-count')!.textContent).toBe('12')
        await expect(dialog).toHaveAccessibleName('Filter')
    })
})
