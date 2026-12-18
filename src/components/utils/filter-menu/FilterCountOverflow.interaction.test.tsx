import { useState } from 'react'
import { afterEach, describe, it } from 'vitest'
import { expect, page, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { DynamicToolbar } from 'src/components/custom/module/header-layout/DynamicToolbar'
import { StyledDialog } from 'src/components/feedback/dialog/StyledDialog'
import { StyledBottomSheet } from 'src/components/utils/bottom-sheet/StyledBottomSheet'
import { StyledAccordion } from 'src/components/utils/accordion/base-ui/StyledAccordion'
import { StyledAccordionDetails } from 'src/components/utils/accordion/base-ui/StyledAccordionDetails'
import { StyledAccordionSummary } from 'src/components/utils/accordion/base-ui/StyledAccordionSummary'
import { StyledFilterButton } from './StyledFilterButton'

const byTestId = <T extends HTMLElement = HTMLElement>(id: string): T =>
    document.querySelector<T>(`[data-testid="${id}"]`)!

/** First ancestor whose overflow clips any part of the element's border box, or null when unclipped. */
const clippingAncestor = (element: HTMLElement): HTMLElement | null => {
    const rect = element.getBoundingClientRect()
    let ancestor = element.parentElement

    while (ancestor) {
        const style = getComputedStyle(ancestor)
        const clipsX = style.overflowX !== 'visible'
        const clipsY = style.overflowY !== 'visible'

        if (clipsX || clipsY) {
            const box = ancestor.getBoundingClientRect()
            const outside =
                (clipsX && (rect.left < box.left - 0.5 || rect.right > box.right + 0.5)) ||
                (clipsY && (rect.top < box.top - 0.5 || rect.bottom > box.bottom + 0.5))

            if (outside) return ancestor
        }

        ancestor = ancestor.parentElement
    }

    return null
}

const expectUnclippedBadge = async (dataTest: string): Promise<void> => {
    await waitFor(async () => {
        const badge = byTestId(`${dataTest}-count`)
        await expect(badge).toBeTruthy()
        await expect(clippingAncestor(badge)).toBeNull()
    })
    const badge = byTestId(`${dataTest}-count`)
    const button = byTestId<HTMLButtonElement>(dataTest)
    const badgeRect = badge.getBoundingClientRect()
    const buttonRect = button.getBoundingClientRect()

    await expect(badgeRect.width).toBeGreaterThan(0)
    await expect(Math.round(badgeRect.top - buttonRect.top)).toBe(-4)
    await expect(Math.round(badgeRect.right - buttonRect.right)).toBe(4)
}

describe('filter count badge is not clipped by ui-core containers (ASMA-9447 D9)', () => {
    afterEach(cleanup)

    it('keeps the overhang visible in an inline DynamicToolbar', async () => {
        mount(
            <div style={{ width: 900, padding: 16 }}>
                <DynamicToolbar
                    dataTest='wide-toolbar'
                    title='Consents'
                    filter={<StyledFilterButton dataTest='wide-filter' label='Filter' activeCount={8} size='medium' />}
                />
            </div>,
        )
        await waitFor(() => expect(byTestId('wide-toolbar')).toHaveAttribute('data-layout', 'inline'))
        await expectUnclippedBadge('wide-filter')
    })

    it('keeps the overhang visible in a compact 320px DynamicToolbar', async () => {
        mount(
            <div style={{ width: 320, padding: 16 }}>
                <DynamicToolbar
                    dataTest='narrow-toolbar'
                    title='Consents'
                    filter={<StyledFilterButton dataTest='narrow-filter' label='Filter' activeCount={8} size='medium' />}
                />
            </div>,
        )
        await waitFor(() => expect(byTestId('narrow-toolbar')).toHaveAttribute('data-layout', 'compact'))
        await expectUnclippedBadge('narrow-filter')
    })

    it('keeps the overhang visible in a StyledAccordion toolbar header', async () => {
        mount(
            <div style={{ width: 900, padding: 16 }}>
                <StyledAccordion defaultExpanded>
                    <DynamicToolbar
                        dataTest='accordion-toolbar'
                        title={
                            <StyledAccordionSummary sx={{ '--trigger-padding-x': '0px' } as React.CSSProperties}>
                                Consents
                            </StyledAccordionSummary>
                        }
                        className='ui:px-4'
                        filter={
                            <StyledFilterButton
                                dataTest='accordion-filter'
                                label='Filter'
                                activeCount={8}
                                size='medium'
                            />
                        }
                    />
                    <StyledAccordionDetails toolbarHeader>Content</StyledAccordionDetails>
                </StyledAccordion>
            </div>,
        )
        await waitFor(() => expect(byTestId('accordion-toolbar')).toHaveAttribute('data-layout', 'inline'))
        await expectUnclippedBadge('accordion-filter')
    })

    it('keeps the overhang visible in a dialog header', async () => {
        const DialogFixture = (): JSX.Element => {
            const [open, setOpen] = useState(true)
            return (
                <StyledDialog
                    open={open}
                    dataTest='filter-dialog'
                    onClose={() => setOpen(false)}
                    onCloseText='Close'
                    dialogLabel='Søknader'
                    dialogTitle='Filter'
                    dialogHeaderNode={
                        <StyledFilterButton dataTest='dialog-filter' label='Filter' activeCount={8} />
                    }
                >
                    <div style={{ padding: 16 }}>Body</div>
                </StyledDialog>
            )
        }

        mount(<DialogFixture />)
        await waitFor(() => expect(byTestId('filter-dialog')).toBeTruthy())
        await expectUnclippedBadge('dialog-filter')
    })

    it('keeps the overhang visible in a dialog header at 320px', async () => {
        await page.viewport(320, 640)
        try {
            mount(
                <StyledDialog
                    open
                    dataTest='narrow-dialog'
                    onClose={() => undefined}
                    onCloseText='Close'
                    dialogLabel='Søknader'
                    dialogTitle='Filter'
                    dialogHeaderNode={
                        <StyledFilterButton dataTest='narrow-dialog-filter' label='Filter' activeCount={8} />
                    }
                >
                    <div style={{ padding: 16 }}>Body</div>
                </StyledDialog>,
            )
            await waitFor(() => expect(byTestId('narrow-dialog')).toBeTruthy())
            await expectUnclippedBadge('narrow-dialog-filter')
        } finally {
            cleanup()
            await page.viewport(1280, 720)
        }
    })

    it('keeps the overhang visible inside a StyledBottomSheet body at the edge padding', async () => {
        mount(
            <StyledBottomSheet
                open
                dataTest='filter-sheet'
                onClose={() => undefined}
                title='Filtrer søknader'
                ariaLabel='Filtrer søknader'
            >
                <div className='ui:flex ui:justify-end'>
                    <StyledFilterButton dataTest='sheet-filter' label='Filter' activeCount={8} />
                </div>
            </StyledBottomSheet>,
        )
        await waitFor(() => expect(byTestId('filter-sheet')).toBeTruthy())
        await expectUnclippedBadge('sheet-filter')
    })
})
