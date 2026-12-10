import { Stack } from 'src/components/mui-compat'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ChevronDownIcon, DeleteOutlineIcon, DotsVerticalIcon, FilterIcon, PlusIcon } from 'src/components/icons'
import { expect } from 'storybook/test'
import { MarkPressed } from 'src/test-utils/MarkPressed'
import { StyledButton, type StyledButtonProps } from './StyledButton'

const meta: Meta<typeof StyledButton> = {
    title: 'Inputs/Styled Button',
    component: StyledButton,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Button](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=13431-18852) — radius 4px, default height 40px.',
            },
        },
    },
    argTypes: {
        error: { control: 'boolean' },
        size: {
            control: 'radio',
            options: ['small', 'medium', 'large'],
        },
        variant: {
            control: 'select',
            options: ['contained', 'outlined', 'text', 'textGray', 'textWhite'],
        },
    },
    args: { children: 'Button label' },
}

export default meta
type Story = StoryObj<typeof StyledButton>

export const Default: Story = {
    args: {
        variant: 'contained',
    },
}

export const Variants: Story = {
    render: (args) => (
        <Stack direction='row' spacing={2}>
            <StyledButton {...args} variant='contained'>
                Contained
            </StyledButton>
            <StyledButton {...args} variant='outlined'>
                Outlined
            </StyledButton>
            <StyledButton {...args} variant='text'>
                Text
            </StyledButton>
            <StyledButton {...args} variant='textGray'>
                Text Gray
            </StyledButton>
            <StyledButton {...args} variant='textWhite'>
                Text White
            </StyledButton>
        </Stack>
    ),
}

export const WithIcons: Story = {
    render: (args) => (
        <Stack direction='row' spacing={2} sx={{ alignItems: 'center' }}>
            <StyledButton {...args} variant='contained' startIcon={<FilterIcon width={20} height={20} />}>
                With start
            </StyledButton>

            <StyledButton {...args} variant='contained' endIcon={<ChevronDownIcon width={20} height={20} />}>
                With end
            </StyledButton>

            <StyledButton {...args} variant='contained' startIcon={<FilterIcon width={20} height={20} />}>
                <span style={{ display: 'inline-block', maxWidth: 80 }}>Very long label that should truncate</span>
            </StyledButton>
        </Stack>
    ),
}

export const Sizes: Story = {
    render: (args) => (
        <Stack direction='row' spacing={2} sx={{ alignItems: 'center' }}>
            <StyledButton {...args} size='small'>
                Small
            </StyledButton>
            <StyledButton {...args} size='medium'>
                Medium
            </StyledButton>
            <StyledButton {...args} size='large'>
                Large
            </StyledButton>
        </Stack>
    ),
}

export const Disabled: Story = {
    args: { disabled: true },
    play: async ({ canvas, userEvent }) => {
        const button = canvas.getByRole('button', { name: /button label/i })
        await expect(button).toBeDisabled()

        await userEvent.click(button)
        await expect(button).toBeDisabled()
        await expect(button).not.toHaveFocus()
    },
}

const VARIANT_ROW = ['contained', 'outlined', 'text'] as const

/**
 * Soft-disabled with a reason (disabled-states DIS-1…DIS-5): focusable, `aria-disabled`, the
 * not-allowed cursor and no hover or pressed state; the reason opens on hover, focus and tap.
 */
export const DisabledWithReason: Story = {
    render: (args) => (
        <Stack direction='row' spacing={2}>
            {VARIANT_ROW.map((variant) => (
                <StyledButton
                    {...args}
                    key={variant}
                    dataTest={`reason-${variant}`}
                    variant={variant}
                    disabled
                    disabledReason='Add a recipient first'
                >
                    Send
                </StyledButton>
            ))}
            <StyledButton
                {...args}
                dataTest='reason-icon'
                variant='outlined'
                aria-label='Filter'
                startIcon={<FilterIcon width={24} height={24} />}
                disabled
                disabledReason='No filters for this list'
            >
                {undefined}
            </StyledButton>
        </Stack>
    ),
    play: async ({ canvas }) => {
        const send = canvas.getAllByRole('button', { name: 'Send' })
        for (const button of send) {
            await expect(button).not.toBeDisabled()
            await expect(button).toHaveAttribute('aria-disabled', 'true')
        }
        await expect(canvas.getByRole('button', { name: 'Filter' })).toHaveAccessibleDescription('No filters for this list')
    },
}

/** Busy (DIS-8): the spinner sits over the hidden label, so the button keeps its size; `aria-busy`. */
export const Loading: Story = {
    render: (args) => (
        <Stack direction='row' spacing={2}>
            {VARIANT_ROW.map((variant) => (
                <StyledButton {...args} key={variant} dataTest={`loading-${variant}`} variant={variant} loading>
                    Save
                </StyledButton>
            ))}
            <StyledButton
                {...args}
                dataTest='loading-icon'
                variant='outlined'
                aria-label='Refresh'
                startIcon={<FilterIcon width={24} height={24} />}
                loading
            >
                {undefined}
            </StyledButton>
        </Stack>
    ),
    play: async ({ canvas }) => {
        for (const button of canvas.getAllByRole('button', { name: 'Save' })) {
            await expect(button).toHaveAttribute('aria-busy', 'true')
        }
    },
}

/**
 * `aria-disabled="true"` is the focusable disabled state (ASMA disabled-states DIS-3): it looks exactly
 * like native `disabled` but stays in the Tab order, so keyboard users can reach the control and the
 * tooltip that says why. `StyledButton` only styles it — the caller blocks the action, as
 * `StyledDialogFooter` and the toolbar do.
 */
export const AriaDisabled: Story = {
    render: (args) => (
        <div className='ui:flex ui:gap-4'>
            <StyledButton {...args} dataTest='native-disabled' disabled>
                Native disabled
            </StyledButton>
            <StyledButton {...args} dataTest='aria-disabled' aria-disabled='true'>
                Aria disabled
            </StyledButton>
        </div>
    ),
    play: async ({ canvas }) => {
        const native = canvas.getByRole('button', { name: 'Native disabled' })
        const aria = canvas.getByRole('button', { name: 'Aria disabled' })

        await expect(aria).not.toBeDisabled()
        await expect(aria).toHaveAttribute('aria-disabled', 'true')
        aria.focus()
        await expect(aria).toHaveFocus()

        const nativeStyle = window.getComputedStyle(native)
        const ariaStyle = window.getComputedStyle(aria)
        await expect(ariaStyle.cursor).toBe('not-allowed')
        await expect(ariaStyle.color).toBe(nativeStyle.color)
        await expect(ariaStyle.backgroundColor).toBe(nativeStyle.backgroundColor)
    },
}

export const Error: Story = {
    args: { error: true },
    play: async ({ canvas }) => {
        const button = canvas.getByRole('button', { name: /button label/i })
        await expect(button).toBeInTheDocument()

        const computed = window.getComputedStyle(button)
        await expect(computed.backgroundColor).toBe('rgb(225, 7, 0)')
    },
}

export const InteractiveClick: Story = {
    render: (args) => {
        const ClickWrapper: React.FC<typeof args> = (localArgs) => {
            const [count, setCount] = useState(0)
            return (
                <div>
                    <StyledButton {...localArgs} onClick={() => setCount((c) => c + 1)}>
                        Click me
                    </StyledButton>
                    <div data-testid='clicked-count'>clicked: {count}</div>
                </div>
            )
        }
        return <ClickWrapper {...args} />
    },

    play: async ({ canvas, userEvent }) => {
        const button = canvas.getByRole('button', { name: /click me/i })
        const counter = canvas.getByTestId('clicked-count')
        await expect(counter).toHaveTextContent('clicked: 0')

        await userEvent.click(button)
        await expect(counter).toHaveTextContent('clicked: 1')

        await userEvent.click(button)
        await expect(counter).toHaveTextContent('clicked: 2')
    },
}

export const KeyboardActivation: Story = {
    render: (args) => {
        const Wrapper: React.FC<typeof args> = (localArgs) => {
            const [pressed, setPressed] = useState(false)
            return (
                <div>
                    <StyledButton {...localArgs} onClick={() => setPressed(true)}>
                        Activate
                    </StyledButton>
                    <div data-testid='activated'>{pressed ? 'activated' : 'idle'}</div>
                </div>
            )
        }
        return <Wrapper {...args} />
    },
    play: async ({ canvas, userEvent }) => {
        const button = canvas.getByRole('button', { name: /activate/i })
        const activated = canvas.getByTestId('activated')

        button.focus()
        await expect(button).toHaveFocus()
        await userEvent.keyboard('{Enter}')
        await userEvent.keyboard(' ')
        await expect(activated).toHaveTextContent('activated')
    },
}

export const IconOnlyAccessibility: Story = {
    args: {
        children: undefined,
        startIcon: <ChevronDownIcon width={24} height={24} />,
        'aria-label': 'Open menu',
    },
    play: async ({ canvas }) => {
        const btn = canvas.getByRole('button', { name: /open menu/i })
        await expect(btn).toBeInTheDocument()
    },
}

export const FocusVisible: Story = {
    args: { children: 'Focus me' },
    play: async ({ canvas, userEvent }) => {
        const btn = canvas.getByRole('button', { name: /focus me/i })

        await userEvent.tab()
        await expect(btn).toHaveFocus()
    },
}

/**
 * Full Figma variant matrix (node 13431-18852) rendered as a table:
 * rows = Figma **Type** (+ **Danger**), columns = Figma **State**, one table per **Size**.
 * Hovered/Focused are forced with `storybook-addon-pseudo-states` classes (`pseudo-hover` / `pseudo-focus`);
 * Pressed sets `data-pressed` (as a real press does, ASMA-9003); Open sets `aria-expanded` on a menu trigger (ASMA-9294);
 * Disabled uses the native `disabled` attribute. `textWhite` is excluded — it has no Figma counterpart.
 */
export const Gallery: Story = {
    // Pressed and open cells: momentary 3.83:1 (theme contrast gate, docs/a11y-contrast.md), not axe's 4.5:1.
    parameters: { a11y: { context: { include: ['body'], exclude: ['[data-pressed]', '[aria-expanded="true"]'] } } },
    render: () => {
        // Figma "State" property -> how we force it statically
        const STATES = [
            { key: 'enabled', label: 'Enabled', className: '', disabled: false },
            { key: 'hovered', label: 'Hovered', className: 'pseudo-hover', disabled: false },
            { key: 'pressed', label: 'Pressed', className: '', disabled: false },
            { key: 'open', label: 'Open', className: '', disabled: false },
            { key: 'focused', label: 'Focused', className: 'pseudo-focus', disabled: false },
            { key: 'disabled', label: 'Disabled', className: '', disabled: true },
        ] as const

        // Figma "Type" (+ "Danger") -> React variant/error. Quaternary has no Danger variant (matches error:never).
        const ROWS = [
            { figma: 'Primary (Contained)', variant: 'contained', danger: false },
            { figma: 'Secondary (Outlined)', variant: 'outlined', danger: false },
            { figma: 'Tertiary', variant: 'text', danger: false },
            { figma: 'Quaternary', variant: 'textGray', danger: false },
            { figma: 'Primary · Danger', variant: 'contained', danger: true },
            { figma: 'Secondary · Danger', variant: 'outlined', danger: true },
            { figma: 'Tertiary · Danger', variant: 'text', danger: true },
        ] as const

        const SIZES = [
            { size: 'medium', label: 'Medium — h40 / text 16' },
            { size: 'small', label: 'Small — h32 / text 14' },
        ] as const

        const cellStyle: React.CSSProperties = { padding: 12, border: '1px solid #bdc4cf', verticalAlign: 'middle' }
        const headStyle: React.CSSProperties = { ...cellStyle, textAlign: 'left', fontWeight: 600, color: '#49525f', whiteSpace: 'nowrap', background: '#f0f2f4' }

        return (
            <Stack spacing={5}>
                {SIZES.map(({ size, label }) => (
                    <div key={size}>
                        <h3 style={{ marginBottom: 12 }}>{label}</h3>
                        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                            <thead>
                                <tr>
                                    <th style={headStyle}>Type \ State</th>
                                    {STATES.map((s) => (
                                        <th key={s.key} style={headStyle}>
                                            {s.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {ROWS.map((row) => (
                                    <tr key={row.figma}>
                                        <th scope='row' style={headStyle}>
                                            {row.figma}
                                        </th>
                                        {STATES.map((s) => {
                                            const props = {
                                                size,
                                                variant: row.variant,
                                                disabled: s.disabled,
                                                className: s.className,
                                                dataTest: `gallery-${size}-${row.variant}-${row.danger ? 'danger' : 'off'}-${s.key}`,
                                                children: 'Button',
                                                ...(row.danger ? { error: true } : {}),
                                                ...(s.key === 'open' ? { 'aria-haspopup': 'menu', 'aria-expanded': true } : {}),
                                            } as StyledButtonProps
                                            return (
                                                <td key={s.key} style={cellStyle}>
                                                    {s.key === 'pressed' ? (
                                                        <MarkPressed selector='button'>
                                                            <StyledButton {...props} />
                                                        </MarkPressed>
                                                    ) : (
                                                        <StyledButton {...props} />
                                                    )}
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </Stack>
        )
    },
}

/**
 * Figma "Open state" (48656:231495, ASMA-9294): Enabled, Hovered, Pressed and Open for each button type, as Figma lays
 * them out. Open is a menu trigger with `aria-expanded="true"`: the hovered look, a 1px border on the light buttons, and
 * a chevron turned up.
 * @see asma-modules/_docs/ux/patterns/pattern-open-state.md
 */
export const OpenState: Story = {
    parameters: { a11y: { context: { include: ['body'], exclude: ['[data-pressed]', '[aria-expanded="true"]'] } } },
    render: () => {
        const STATES = [
            { key: 'enabled', label: 'Enabled' },
            { key: 'hovered', label: 'Hovered' },
            { key: 'pressed', label: 'Pressed' },
            { key: 'open', label: 'Open' },
        ] as const
        const ROWS: { key: string; props: Partial<StyledButtonProps> }[] = [
            {
                key: 'contained',
                props: { variant: 'contained', children: 'Do something', endIcon: <ChevronDownIcon width={24} height={24} /> },
            },
            { key: 'outlined', props: { variant: 'outlined', children: 'Filter', startIcon: <FilterIcon width={24} height={24} /> } },
            { key: 'text', props: { variant: 'text', children: 'Add something', startIcon: <PlusIcon width={24} height={24} /> } },
            {
                key: 'textGray',
                props: { variant: 'textGray', 'aria-label': 'More', startIcon: <DotsVerticalIcon width={24} height={24} /> },
            },
            {
                key: 'contained-danger',
                props: { variant: 'contained', error: true, 'aria-label': 'Delete', startIcon: <DeleteOutlineIcon width={24} height={24} /> },
            },
            {
                key: 'outlined-danger',
                props: { variant: 'outlined', error: true, 'aria-label': 'Delete', startIcon: <DeleteOutlineIcon width={24} height={24} /> },
            },
            {
                key: 'text-danger',
                props: { variant: 'text', error: true, 'aria-label': 'Delete', startIcon: <DeleteOutlineIcon width={24} height={24} /> },
            },
        ]
        return (
            <div style={{ display: 'flex', gap: 48 }}>
                {STATES.map((state) => (
                    <div key={state.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 17 }}>
                        <strong style={{ color: '#49525f' }}>{state.label}</strong>
                        {ROWS.map((row) => {
                            const props = {
                                ...row.props,
                                dataTest: `open-state-${row.key}-${state.key}`,
                                'aria-haspopup': 'menu',
                                'aria-expanded': state.key === 'open',
                                className: state.key === 'hovered' ? 'pseudo-hover' : undefined,
                            } as StyledButtonProps
                            return state.key === 'pressed' ? (
                                <MarkPressed key={row.key} selector='button'>
                                    <StyledButton {...props} />
                                </MarkPressed>
                            ) : (
                                <StyledButton key={row.key} {...props} />
                            )
                        })}
                    </div>
                ))}
            </div>
        )
    },
}
