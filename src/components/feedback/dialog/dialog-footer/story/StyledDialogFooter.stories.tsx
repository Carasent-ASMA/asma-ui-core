import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { ContentCopyIcon, DeleteOutlineIcon, SaveIcon } from 'src/components/icons'
import { StyledCheckbox } from 'src/components/inputs/checkbox'
import { StyledFormControlLabel } from 'src/components/miscellaneous/StyledFormControlLabel'
import type { DynamicToolbarAction } from '../../../../custom/module/header-layout/planToolbarActions'
import { StyledDialogFooter } from '../StyledDialogFooter'

const noop = () => undefined

const deleteAction: DynamicToolbarAction = {
    id: 'delete',
    label: 'Delete',
    icon: <DeleteOutlineIcon width={24} height={24} />,
    onClick: noop,
    tone: 'danger',
    priority: 100,
}

const extraActions: DynamicToolbarAction[] = [
    { id: 'copy', label: 'Make copy', icon: <ContentCopyIcon width={20} height={20} />, onClick: noop, priority: 80 },
    { id: 'standard', label: 'Use as standard', onClick: noop, priority: 70 },
    deleteAction,
]

const longExtraActions: DynamicToolbarAction[] = [
    {
        id: 'copy',
        label: 'Make a copy of this event',
        icon: <ContentCopyIcon width={20} height={20} />,
        onClick: noop,
        priority: 80,
    },
    { id: 'standard', label: 'Use as standard template', onClick: noop, priority: 70 },
    { ...deleteAction, label: 'Delete this event series' },
]

/** Figma frames the footer inside a dialog paper, so the stories do too. Without `width` it fills the preview. */
const Paper = ({ width, children }: { width?: number; children: React.ReactNode }) => (
    <div className='ui:overflow-hidden ui:rounded-lg ui:border ui:border-solid ui:border-delta-200 ui:bg-white' style={{ width }}>
        <div className='ui:px-4 ui:py-6 ui:text-delta-700'>Dialogue body</div>
        {children}
    </div>
)

const meta = {
    title: 'Feedback/DialogFooter',
    component: StyledDialogFooter,
    parameters: { layout: 'padded' },
} satisfies Meta<typeof StyledDialogFooter>

export default meta
type Story = StoryObj<typeof meta>

/**
 * The four approved action counts at the 600px desktop width, then the same
 * footer at the 360px mobile width — one static frame per Figma cell.
 */
export const Gallery: Story = {
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-4'>
            {[
                {
                    caption: '1 action — primary only',
                    width: 600,
                    props: { primaryAction: { label: 'Stay logged in', onClick: noop } },
                },
                {
                    caption: '2 actions — Cancel + primary (Create)',
                    width: 600,
                    props: {
                        secondaryAction: { label: 'Cancel', onClick: noop },
                        primaryAction: { label: 'Add new time', onClick: noop },
                    },
                },
                {
                    caption: '3 actions — destructive left + Cancel + primary (Edit)',
                    width: 600,
                    props: {
                        leftActions: [deleteAction],
                        secondaryAction: { label: 'Cancel', onClick: noop },
                        primaryAction: { label: 'Save changes', onClick: noop },
                    },
                },
                {
                    /* Two or more left actions are the Figma `More` state regardless of room. */
                    caption: '3+ actions — always the More menu, even at 600px',
                    width: 600,
                    props: {
                        leftActions: longExtraActions,
                        secondaryAction: { label: 'Cancel', onClick: noop },
                        primaryAction: { label: 'Save changes', onClick: noop },
                    },
                },
                {
                    caption: 'Reset filter — labelled utility left, text-variant reset right',
                    width: 600,
                    props: {
                        leftActions: [
                            {
                                id: 'save-filter',
                                label: 'Save filter',
                                icon: <SaveIcon width={24} height={24} />,
                                onClick: noop,
                            },
                        ],
                        primaryAction: { label: 'Reset filter', onClick: noop, variant: 'text' as const },
                    },
                },
                {
                    /* Figma Mobile: the lone left action is icon-only even though its label would fit (ASMA-8259). */
                    caption: 'Mobile 360 — one action, icon only',
                    width: 360,
                    props: {
                        leftActions: [deleteAction],
                        secondaryAction: { label: 'Cancel', onClick: noop },
                        primaryAction: { label: 'Save changes', onClick: noop },
                    },
                },
                {
                    caption: 'Mobile 360 — three left actions collapse into More',
                    width: 360,
                    props: {
                        leftActions: extraActions,
                        secondaryAction: { label: 'Avbryt', onClick: noop },
                        primaryAction: { label: 'Legg til ny', onClick: noop },
                    },
                },
                {
                    caption: 'Checkbox+Label left variant via leadingSlot',
                    width: 600,
                    props: {
                        leadingSlot: (
                            <StyledFormControlLabel
                                label='Notify participants'
                                /* StyledFormControlLabel does not yet associate its text with the
                                 * input (pre-existing ui-core defect — see docs/a11y-allowlist.md),
                                 * so the accessible name is set explicitly rather than adding this
                                 * new story to that allowlist. */
                                control={<StyledCheckbox dataTest='notify' aria-label='Notify participants' />}
                            />
                        ),
                        secondaryAction: { label: 'Cancel', onClick: noop },
                        primaryAction: { label: 'Save changes', onClick: noop },
                    },
                },
            ].map(({ caption, width, props }) => (
                <div key={caption} className='ui:flex ui:flex-col ui:gap-1'>
                    <span className='ui:text-sm ui:text-delta-700'>{caption}</span>
                    <div className='ui:w-fit ui:border ui:border-dashed ui:border-delta-300'>
                        <div style={{ width }}>
                            <StyledDialogFooter {...props} />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    ),
}

/**
 * Each footer fills the preview: narrow the window or zoom in to see it at small widths. Below 320px
 * (e.g. a 320px window at 200% zoom) the clusters and the buttons wrap instead of leaving the screen.
 */
export const FluidWidth: Story = {
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-4'>
            <Paper>
                <StyledDialogFooter
                    secondaryAction={{ label: 'Avbryt', onClick: noop }}
                    primaryAction={{ label: 'Legg til ny melding', onClick: noop }}
                />
            </Paper>
            <Paper>
                <StyledDialogFooter
                    leftActions={[deleteAction]}
                    secondaryAction={{ label: 'Avbryt', onClick: noop }}
                    primaryAction={{ label: 'Lagre endringer', onClick: noop }}
                />
            </Paper>
            <Paper>
                <StyledDialogFooter
                    leftActions={extraActions}
                    secondaryAction={{ label: 'Avbryt', onClick: noop }}
                    primaryAction={{ label: 'Lagre endringer', onClick: noop }}
                />
            </Paper>
            <Paper>
                <StyledDialogFooter
                    leadingSlot={
                        <StyledFormControlLabel
                            label='Varsle deltakerne'
                            control={<StyledCheckbox dataTest='notify-fluid' aria-label='Varsle deltakerne' />}
                        />
                    }
                    secondaryAction={{ label: 'Avbryt', onClick: noop }}
                    primaryAction={{ label: 'Lagre endringer', onClick: noop }}
                />
            </Paper>
        </div>
    ),
}

/**
 * Live: width still governs ONE thing — a lone left action's label. It is labelled while it
 * fits, then icon-only, then (only if even that will not fit) the More menu. A cluster of two
 * or more never reaches this path; it is the More state by count. Padding also steps down
 * below the 470px compact breakpoint.
 */
export const Reflow: Story = {
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-6'>
            {[600, 470, 420, 360, 320].map((width) => (
                <div key={width} className='ui:flex ui:flex-col ui:gap-1'>
                    <span className='ui:text-sm ui:text-delta-700'>{width}px container</span>
                    <Paper width={width}>
                        <StyledDialogFooter
                            leftActions={[{ ...deleteAction, label: 'Delete this event series' }]}
                            secondaryAction={{ label: 'Cancel', onClick: noop }}
                            primaryAction={{ label: 'Save changes', onClick: noop }}
                        />
                    </Paper>
                </div>
            ))}
        </div>
    ),
}

export const Fixed: Story = {
    render: () => (
        <div
            className='ui:flex ui:flex-col ui:overflow-y-auto ui:rounded-lg ui:border ui:border-solid ui:border-delta-200'
            style={{ width: 600, height: 260 }}
        >
            <div className='ui:shrink-0 ui:px-4 ui:py-6 ui:text-delta-700' style={{ height: 600 }}>
                Scroll — the footer stays pinned, separated by its top border only.
            </div>
            <StyledDialogFooter
                fixed
                rounded={false}
                leftActions={[deleteAction]}
                secondaryAction={{ label: 'Cancel', onClick: noop }}
                primaryAction={{ label: 'Save changes', onClick: noop }}
            />
        </div>
    ),
}

/** Behaviour: overflow actions stay reachable, and the menu opens above the footer. */
export const OverflowMenuOpensUpward: Story = {
    render: () => (
        <div style={{ marginTop: 240 }}>
            <Paper width={360}>
                <StyledDialogFooter
                    leftActions={extraActions}
                    secondaryAction={{ label: 'Cancel', onClick: noop }}
                    primaryAction={{ label: 'Save changes', onClick: noop }}
                />
            </Paper>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        /* At 360px the three left actions cannot fit, so they live behind More. */
        const more = await waitFor(() => canvas.getByRole('button', { name: 'More' }))
        await expect(canvas.queryByRole('button', { name: 'Make copy' })).not.toBeInTheDocument()
        /* The right cluster is never overflowed. */
        await expect(canvas.getByRole('button', { name: 'Save changes' })).toBeVisible()
        await expect(canvas.getByRole('button', { name: 'Cancel' })).toBeVisible()

        await userEvent.click(more)

        const item = await waitFor(() => within(document.body).getByText('Make copy'))
        await expect(item).toBeVisible()
        await expect(within(document.body).getByText('Use as standard')).toBeVisible()
        await expect(within(document.body).getByText('Delete')).toBeVisible()

        /* ASMA-7099: overflow rows are label-only — an action's icon belongs to its inline
         * button, not to its menu row, so the "Make copy" icon is not repeated here. */
        const menuItem = item.closest('[role="menuitem"]')
        await expect(menuItem?.querySelector('svg')).toBeNull()

        /* Opens upward: the menu sits above the trigger, not below it. */
        const menuRect = item.getBoundingClientRect()
        const moreRect = more.getBoundingClientRect()
        expect(menuRect.top).toBeLessThan(moreRect.top)
    },
}

/** A single left action keeps its label while it fits, rather than hiding behind More. */
export const SingleLeftActionStaysInline: Story = {
    render: () => (
        <Paper width={600}>
            <StyledDialogFooter
                leftActions={[deleteAction]}
                secondaryAction={{ label: 'Cancel', onClick: noop }}
                primaryAction={{ label: 'Save changes', onClick: noop }}
            />
        </Paper>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await waitFor(async () => expect(canvas.getByRole('button', { name: 'Delete' })).toBeVisible())
        await expect(canvas.queryByRole('button', { name: 'More' })).not.toBeInTheDocument()
    },
}

/** A disabled primary explains itself on hover, focus and tap — the reason these footers use a tooltip. */
export const DisabledPrimaryExplainsItself: Story = {
    render: () => (
        <Paper width={600}>
            <StyledDialogFooter
                secondaryAction={{ label: 'Cancel', onClick: noop }}
                primaryAction={{ label: 'Save changes', disabled: true, tooltip: 'Locked for editing' }}
            />
        </Paper>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const save = canvas.getByRole('button', { name: 'Save changes' })

        /* aria-disabled, not native: the button stays focusable and receives pointer events,
         * so the reason is reachable by hover, keyboard and screen reader (disabled-states DIS-3). */
        await expect(save).not.toBeDisabled()
        await expect(save).toHaveAttribute('aria-disabled', 'true')
        await expect(save).toHaveAccessibleDescription('Locked for editing')
        await userEvent.hover(save)
        await waitFor(async () => expect(within(document.body).getByRole('tooltip')).toHaveTextContent('Locked for editing'))
        await userEvent.unhover(save)

        /* Keyboard users reach the same reason by focusing the button. */
        save.focus()
        await expect(save).toHaveFocus()
        await waitFor(async () => expect(within(document.body).getByRole('tooltip')).toHaveTextContent('Locked for editing'))
    },
}

/** Loading keeps the label (and therefore the button width) and marks the control busy. */
export const PrimaryLoading: Story = {
    render: () => (
        <Paper width={600}>
            <StyledDialogFooter
                secondaryAction={{ label: 'Cancel', onClick: noop, disabled: true }}
                primaryAction={{ label: 'Save filter', loading: true }}
            />
        </Paper>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const save = canvas.getByRole('button', { name: /Save filter/ })

        /* Busy keeps focus: `aria-disabled`, not native `disabled` (disabled-states DIS-8). */
        await expect(save).not.toBeDisabled()
        await expect(save).toHaveAttribute('aria-disabled', 'true')
        await expect(save).toHaveAttribute('aria-busy', 'true')
        await expect(save).toHaveTextContent('Save filter')
    },
}

/**
 * Regression (crm "Edit person details"): the host form is
 * `flex flex-col items-center justify-center`. In a flex COLUMN, `items-center` aligns the
 * CROSS axis, so a footer with no explicit width shrinks to its buttons and the separator
 * floats mid-dialog instead of spanning it. The footer must span regardless.
 */
export const SpansCentringParent: Story = {
    render: () => (
        <div
            className='ui:flex ui:flex-col ui:items-center ui:justify-center ui:rounded-lg ui:border ui:border-solid ui:border-delta-200 ui:bg-white'
            style={{ width: 600, height: 220 }}
        >
            <div className='ui:flex ui:w-full ui:flex-auto ui:flex-col ui:p-4 ui:text-delta-700'>Dialogue body</div>
            <StyledDialogFooter
                secondaryAction={{ label: 'Cancel', onClick: noop }}
                primaryAction={{ label: 'Save changes', onClick: noop }}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const footer = canvas.getByTestId('styled-dialog-footer')
        const parent = footer.parentElement as HTMLElement

        /* clientWidth is the parent's content box; its getBoundingClientRect would add its own
         * 1px borders, which the footer correctly does not span. */
        await waitFor(async () => expect(footer.getBoundingClientRect().width).toBeCloseTo(parent.clientWidth, 0))
        /* And the primary still sits at the right edge, not centred. */
        const save = canvas.getByRole('button', { name: 'Save changes' })
        expect(parent.getBoundingClientRect().right - save.getBoundingClientRect().right).toBeLessThan(24)
    },
}

/**
 * The Figma `More` state is chosen by action COUNT, not by width. Two actions at a roomy
 * 600px must still collapse into the menu — this is the story that can prove it, because
 * SSR always measures 0px and so cannot tell the two rules apart.
 */
export const TwoActionsAlwaysUseMoreMenu: Story = {
    render: () => (
        <Paper width={600}>
            <StyledDialogFooter
                leftActions={[
                    { id: 'copy', label: 'Make a copy', icon: <ContentCopyIcon width={20} height={20} />, onClick: noop },
                    deleteAction,
                ]}
                secondaryAction={{ label: 'Avbryt', onClick: noop }}
                primaryAction={{ label: 'Legg til ny timeregistrering', onClick: noop }}
            />
        </Paper>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        const more = await waitFor(() => canvas.getByRole('button', { name: 'More' }))
        /* Neither action is its own button, even with 600px of room. */
        await expect(canvas.queryByRole('button', { name: 'Make a copy' })).not.toBeInTheDocument()
        await expect(canvas.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()

        await userEvent.click(more)
        await waitFor(async () => expect(within(document.body).getByText('Make a copy')).toBeVisible())
        await expect(within(document.body).getByText('Delete')).toBeVisible()
    },
}
