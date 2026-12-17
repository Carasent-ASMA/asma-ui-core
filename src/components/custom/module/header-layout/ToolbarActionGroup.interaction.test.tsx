import { afterEach, describe, it, vi } from 'vitest'
import { expect, fn, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import type { DynamicToolbarAction } from './planToolbarActions'
import { ToolbarActionButton, ToolbarActionGroup } from './ToolbarActionGroup'

/**
 * The overflow menu's trigger has to dismiss the menu it opened (ASMA-8151). `StyledPopover`
 * excludes the anchor from its outside-press handler on purpose, so a press on the trigger reaches
 * the button rather than closing the menu on its way — leaving dismissal to the trigger itself.
 */

const action = (id: string): DynamicToolbarAction => ({ id, label: id, onClick: () => undefined })

const plan = {
    inlineActions: [],
    overflowActions: [action('archive'), action('delete')],
    showMoreMenu: true,
}

const menu = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="menu"]')

const trigger = (container: HTMLElement): HTMLButtonElement =>
    container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-overflow-actions"]')!

describe('the toolbar overflow menu', () => {
    afterEach(cleanup)

    it('opens on the first press of More', async () => {
        const { container } = mount(<ToolbarActionGroup plan={plan} overflowMenuLabel='More' />)

        await userEvent.click(trigger(container))

        await waitFor(() => expect(menu()).not.toBeNull())
    })

    it('closes on the next press of More, rather than only on a press elsewhere', async () => {
        const { container } = mount(<ToolbarActionGroup plan={plan} overflowMenuLabel='More' />)

        await userEvent.click(trigger(container))
        await waitFor(() => expect(menu()).not.toBeNull())

        await userEvent.click(trigger(container))

        await waitFor(() => expect(menu()).toBeNull())
    })

    it('opens again on the press after that', async () => {
        const { container } = mount(<ToolbarActionGroup plan={plan} overflowMenuLabel='More' />)

        await userEvent.click(trigger(container))
        await waitFor(() => expect(menu()).not.toBeNull())
        await userEvent.click(trigger(container))
        await waitFor(() => expect(menu()).toBeNull())

        await userEvent.click(trigger(container))

        await waitFor(() => expect(menu()).not.toBeNull())
    })

    it('marks the trigger expanded and points aria-controls at the menu while open (ASMA-9294)', async () => {
        const { container } = mount(<ToolbarActionGroup plan={plan} overflowMenuLabel='More' />)
        const button = trigger(container)

        await expect(button).toHaveAttribute('aria-haspopup', 'menu')
        await expect(button).toHaveAttribute('aria-expanded', 'false')
        await expect(button).not.toHaveAttribute('aria-controls')

        await userEvent.click(button)
        await waitFor(() => expect(menu()).not.toBeNull())

        await expect(button).toHaveAttribute('aria-expanded', 'true')
        const controls = button.getAttribute('aria-controls')
        await expect(controls).toBeTruthy()
        await expect(document.getElementById(controls!)).not.toBeNull()

        await userEvent.click(button)
        await waitFor(() => expect(menu()).toBeNull())
        await expect(button).toHaveAttribute('aria-expanded', 'false')
        await expect(button).not.toHaveAttribute('aria-controls')
    })
})

describe('a loading toolbar action (disabled-states DIS-8)', () => {
    afterEach(cleanup)

    it('shows the inline button busy and ignores activation', async () => {
        const onClick = vi.fn()
        const busyPlan = {
            inlineActions: [{ action: { ...action('save'), onClick, loading: true }, showLabel: true, width: 80 }],
            overflowActions: [],
            showMoreMenu: false,
        }
        const { container } = mount(<ToolbarActionGroup plan={busyPlan} overflowMenuLabel='More' />)
        const button = container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-action-save"]')!

        await expect(button).toHaveAttribute('aria-busy', 'true')
        await expect(button).toHaveAccessibleName('save')
        button.click()
        button.focus()
        await userEvent.keyboard('{Enter}')
        await expect(onClick).not.toHaveBeenCalled()
    })

    it('disables the More-menu item with the busy reason in the toolbar locale', async () => {
        const onClick = vi.fn()
        const busyPlan = {
            inlineActions: [],
            overflowActions: [{ ...action('archive'), onClick, loading: true }, action('delete')],
            showMoreMenu: true,
        }
        const { container } = mount(
            <ToolbarActionGroup plan={busyPlan} overflowMenuLabel='Mer' inProgressLabel='Pågår' />,
        )

        await userEvent.click(trigger(container))
        await waitFor(() => expect(menu()).not.toBeNull())
        const item = Array.from(menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
            (node) => node.textContent === 'archive',
        )!

        await expect(item).toHaveAttribute('aria-busy', 'true')
        await expect(item).toHaveAttribute('aria-disabled', 'true')
        await waitFor(() => expect(item).toHaveAccessibleDescription('Pågår'))
        item.click()
        await expect(onClick).not.toHaveBeenCalled()
    })
})

/* A disabled toolbar action stays in the Tab order (disabled-states DIS-3): `aria-disabled`, not
 * native `disabled`, which would leave a keyboard user unable to find it or its reason. */
describe('a disabled toolbar action', () => {
    afterEach(cleanup)

    it('is reachable with Tab, announced as disabled, and does nothing when pressed', async () => {
        const onClick = fn()
        const { container } = mount(
            <ToolbarActionButton action={{ id: 'add', label: 'Add', onClick, disabled: true }} showLabel />,
        )
        const button = container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-action-add"]')!

        await expect(button).not.toBeDisabled()
        await expect(button).toHaveAttribute('aria-disabled', 'true')

        await userEvent.tab()
        await expect(document.activeElement).toBe(button)

        await userEvent.keyboard('{Enter}')
        // Playwright refuses to click an `aria-disabled` element, so the pointer press is dispatched directly.
        button.click()
        await expect(onClick).not.toHaveBeenCalled()
    })
})

describe('an inline action that opens a side panel (ASMA-9294 U5)', () => {
    afterEach(cleanup)

    const inlinePlan = (action: DynamicToolbarAction) => ({
        inlineActions: [{ action, showLabel: true, width: 120 }],
        overflowActions: [],
        showMoreMenu: false,
    })

    it('marks the inline button as an expanded dialog trigger when expanded is defined', async () => {
        const { container } = mount(
            <ToolbarActionGroup plan={inlinePlan({ ...action('panel'), expanded: true })} overflowMenuLabel='More' />,
        )
        const button = container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-action-panel"]')!

        await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
        await expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('keeps the dialog trigger attrs when expanded is explicitly false', async () => {
        const { container } = mount(
            <ToolbarActionGroup plan={inlinePlan({ ...action('panel'), expanded: false })} overflowMenuLabel='More' />,
        )
        const button = container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-action-panel"]')!

        await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
        await expect(button).toHaveAttribute('aria-expanded', 'false')
    })

    it('leaves a plain action without popup attributes', async () => {
        const { container } = mount(
            <ToolbarActionGroup plan={inlinePlan(action('plain'))} overflowMenuLabel='More' />,
        )
        const button = container.querySelector<HTMLButtonElement>('[data-testid="dynamic-toolbar-action-plain"]')!

        await expect(button).not.toHaveAttribute('aria-haspopup')
        await expect(button).not.toHaveAttribute('aria-expanded')
    })

    it('ignores expanded on an action that fell into the More overflow menu', async () => {
        const { container } = mount(
            <ToolbarActionGroup
                plan={{
                    inlineActions: [],
                    overflowActions: [{ ...action('panel'), expanded: true }],
                    showMoreMenu: true,
                }}
                overflowMenuLabel='More'
            />,
        )
        const more = trigger(container)
        await userEvent.click(more)
        await waitFor(() => expect(menu()).not.toBeNull())

        const item = menu()!.querySelector<HTMLElement>('[role="menuitem"]')!
        await expect(more).toHaveAttribute('aria-haspopup', 'menu')
        await expect(more).toHaveAttribute('aria-expanded', 'true')
        await expect(item).not.toHaveAttribute('aria-haspopup')
        await expect(item).not.toHaveAttribute('aria-expanded')
    })
})
