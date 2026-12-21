import { afterEach, describe, it } from 'vitest'
import { expect, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledCheckbox } from '../../inputs/checkbox'
import { StyledDynamicSelect } from '../../inputs/dynamic-select'
import { StyledSelect } from '../../inputs/select'
import { StyledSelectItem } from '../../inputs/select/StyledSelectItem'
import { StyledFormControlLabel } from '../../miscellaneous/StyledFormControlLabel'
import { StyledFilterMenu } from './StyledFilterMenu'

const FilterFixture = (): JSX.Element => (
    <>
        <button type='button'>Before</button>
        <StyledFilterMenu
            dataTest='filter'
            activeCount={0}
            popoverContent={
                <>
                    <StyledFormControlLabel label='Status' control={<StyledCheckbox dataTest='status' />} />
                    <StyledFormControlLabel label='Category' control={<StyledCheckbox dataTest='category' />} />
                    <StyledFormControlLabel label='Owner' control={<StyledCheckbox dataTest='owner' />} />
                </>
            }
        />
        <button type='button'>After</button>
    </>
)

const FilterWithAutocompleteFixture = (): JSX.Element => (
    <StyledFilterMenu
        dataTest='filter'
        activeCount={0}
        popoverContent={
            <StyledDynamicSelect
                dataTest='category'
                title='Category'
                multiple
                options={['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot']}
                value={[]}
                onChange={() => undefined}
            />
        }
    />
)

const FilterWithSelectFixture = (): JSX.Element => (
    <StyledFilterMenu
        dataTest='filter'
        activeCount={0}
        popoverContent={
            <StyledSelect dataTest='status' name='Status'>
                <StyledSelectItem value='active'>Active</StyledSelectItem>
                <StyledSelectItem value='paused'>Paused</StyledSelectItem>
            </StyledSelect>
        }
    />
)

describe('StyledFilterMenu keyboard contract', () => {
    afterEach(cleanup)

    it('moves into the portalled non-modal popover, then closes and continues in document order', async () => {
        const { container } = mount(<FilterFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        trigger.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.tab()
        const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
        await expect(document.activeElement).toBe(inputs[0])
        await userEvent.tab()
        await expect(document.activeElement).toBe(inputs[1])
        await userEvent.tab()
        await expect(document.activeElement).toBe(inputs[2])
        await userEvent.tab()

        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
        await expect(document.activeElement).toBe(
            Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((button) => button.textContent === 'After'),
        )
    })

    it('closes when Shift+Tab leaves the open trigger backwards', async () => {
        const { container } = mount(<FilterFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        trigger.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.tab({ shift: true })

        // No popover left hanging open behind the focus point, and the backwards move is not blocked.
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
        await expect(document.activeElement).toBe(
            Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent === 'Before'),
        )
    })

    it('closes on Shift+Tab from the first popover control and restores the trigger', async () => {
        const { container } = mount(<FilterFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        await userEvent.click(trigger)
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))
        await userEvent.tab()
        await userEvent.tab({ shift: true })

        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
        await expect(document.activeElement).toBe(trigger)
    })

    it('lets Tab leave normally when the popover holds nothing to focus (2.1.2)', async () => {
        // A panel can be empty, all-disabled, or still behind a Suspense skeleton — the CRM's
        // "Generate document" menu is exactly that. Redirecting Tab into it then would swallow the
        // keystroke and pin focus to the trigger.
        const { container } = mount(
            <>
                <button type='button'>Before</button>
                <StyledFilterMenu dataTest='filter' activeCount={0} popoverContent={<p>Loading…</p>} />
                <button type='button'>After</button>
            </>,
        )
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        trigger.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.tab()

        await expect(document.activeElement).toBe(
            Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent === 'After'),
        )
    })

    it('lets Escape dismiss an open nested autocomplete before the filter menu', async () => {
        const { container } = mount(<FilterWithAutocompleteFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        await userEvent.click(trigger)
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.tab()
        await userEvent.keyboard('{ArrowDown}')
        await waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull())

        await userEvent.keyboard('{Escape}')

        await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    })

    it('lets Escape dismiss an open nested select before the filter menu', async () => {
        const { container } = mount(<FilterWithSelectFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        await userEvent.click(trigger)
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.tab()
        await userEvent.keyboard('{ArrowDown}')
        await waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull())

        await userEvent.keyboard('{Escape}')

        await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    })

    it('keeps Shift+Tab inside the panel until its first control (2.1.1)', async () => {
        // Only the first control is an exit. From anywhere else backwards is ordinary movement
        // between the filters, and closing there would throw the user out mid-list.
        const { container } = mount(<FilterFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="filter"]')!
        trigger.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))
        await userEvent.tab()
        await userEvent.tab()

        await userEvent.tab({ shift: true })

        const inputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))
        await expect(document.activeElement).toBe(inputs[0])
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    })
})

describe('StyledFilterMenu custom anchor (ASMA-9294 U4)', () => {
    afterEach(cleanup)

    const CustomAnchorFixture = (): JSX.Element => (
        <StyledFilterMenu
            dataTest='custom-filter'
            filterIsActive={false}
            anchorNode={() => (
                <button type='button' data-testid='custom-anchor'>
                    Filter
                </button>
            )}
            popoverContent={<p>Body</p>}
        />
    )

    it('injects aria-haspopup, aria-expanded and aria-controls into the anchor it clones', async () => {
        const { container } = mount(<CustomAnchorFixture />)
        const anchor = container.querySelector<HTMLButtonElement>('[data-testid="custom-anchor"]')!

        await expect(anchor).toHaveAttribute('aria-haspopup', 'true')
        await expect(anchor).toHaveAttribute('aria-expanded', 'false')
        await expect(anchor).not.toHaveAttribute('aria-controls')

        await userEvent.click(anchor)
        await waitFor(() => expect(anchor).toHaveAttribute('aria-expanded', 'true'))

        const controls = anchor.getAttribute('aria-controls')
        await expect(controls).toBeTruthy()
        await expect(document.getElementById(controls!)).not.toBeNull()

        await userEvent.click(anchor)
        await waitFor(() => expect(anchor).toHaveAttribute('aria-expanded', 'false'))
        await expect(anchor).not.toHaveAttribute('aria-controls')
    })
})

/**
 * ASMA-9687. The filter popover sits 8px under its trigger (Figma), like every `StyledPopover`. It used to pass its own
 * `my-1` margin as the paper class, so the gap was an offset plus a margin; a `popoverProps.className` replaced that
 * margin and left the popover 4px off.
 */
describe('StyledFilterMenu gap to its trigger (ASMA-9687)', () => {
    afterEach(cleanup)

    it.each([undefined, 'caller-class'])('opens 8px below its trigger (popoverProps.className: %s)', async (className) => {
        mount(
            <div style={{ position: 'fixed', top: 200, left: 400 }}>
                <StyledFilterMenu
                    dataTest='gap-filter'
                    activeCount={0}
                    popoverProps={className ? { className } : undefined}
                    popoverContent={<p style={{ margin: 0, padding: 8 }}>Filters</p>}
                />
            </div>,
        )
        const trigger = document.querySelector<HTMLElement>('[data-testid="gap-filter"]')!
        await userEvent.click(trigger)

        await waitFor(async () => {
            const paper = document.getElementById(trigger.getAttribute('aria-controls') ?? '')
            await expect(paper).not.toBeNull()
            await expect(paper!.getBoundingClientRect().top - trigger.getBoundingClientRect().bottom).toBe(8)
        })
    })
})
