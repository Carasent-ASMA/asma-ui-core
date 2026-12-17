import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledSearchField } from 'src/components/inputs/search-field/StyledSearchField'
import { DynamicToolbar } from './DynamicToolbar'

/**
 * ASMA-9325 — a toolbar in a narrow container keeps its fixed-width search.
 *
 * The compact layout stretches the search across a row of its own once the toolbar is narrower than
 * 744px. A dialog's split pane is narrower than that at any window size, so its picker search always
 * stretched, where the design keeps it at 160px beside the selection count. `compactBreakpointPx`
 * lets such a toolbar choose its layout by measured fit instead.
 */

const PANE_WIDTH_PX = 520

const toolbar = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-testid="dynamic-toolbar"]')!

const searchInput = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('input')!

/** The search field's outer box: the input's ancestor that carries its configured width. */
const searchWidthPx = (container: HTMLElement): number => {
    const toolbarRect = toolbar(container).getBoundingClientRect()
    let node: HTMLElement | null = searchInput(container)
    let width = 0
    while (node && node !== toolbar(container)) {
        const rect = node.getBoundingClientRect()
        if (rect.width < toolbarRect.width) width = rect.width
        node = node.parentElement
    }
    return Math.round(width)
}

const renderInPane = (props: { compactBreakpointPx?: number; selectedCount?: number }) =>
    mount(
        <div style={{ width: PANE_WIDTH_PX }}>
            <DynamicToolbar
                search={
                    <StyledSearchField
                        dataTest='toolbar-search'
                        label='Search'
                        value=''
                        onChange={() => undefined}
                        size='small'
                    />
                }
                selectedCount={props.selectedCount}
                onClearSelection={() => undefined}
                compactBreakpointPx={props.compactBreakpointPx}
            />
        </div>,
    )

describe('ASMA-9325 — DynamicToolbar compactBreakpointPx', () => {
    afterEach(cleanup)

    it('still drops to the compact layout below 744px by default', async () => {
        const { container } = renderInPane({})

        await waitFor(() => expect(toolbar(container)).toHaveAttribute('data-layout', 'compact'))
    })

    it('keeps the inline layout and the 160px search in a narrow pane when the breakpoint is 0', async () => {
        const { container } = renderInPane({ compactBreakpointPx: 0 })

        await waitFor(() => expect(toolbar(container)).toHaveAttribute('data-layout', 'inline'))
        await waitFor(() => expect(searchWidthPx(container)).toBe(160))
    })

    it('puts the selection count on the same row as the search when both fit', async () => {
        const { container } = renderInPane({ compactBreakpointPx: 0, selectedCount: 3 })

        await waitFor(() => expect(toolbar(container)).toHaveAttribute('data-layout', 'inline'))
        await waitFor(() => expect(searchWidthPx(container)).toBe(160))
    })
})
