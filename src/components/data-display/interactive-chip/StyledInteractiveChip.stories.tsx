import { type ReactNode, useState } from 'react'
import { MarkPressed } from 'src/test-utils/MarkPressed'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { StyledInteractiveChip } from './StyledInteractiveChip'

type StoryArgs = {
    label?: ReactNode
    type?: 'checkbox' | 'radio'
    checked?: boolean
    readOnly?: boolean
    size?: 'small' | 'medium'
    ariaLabel?: string
}

const meta = {
    title: 'DataDisplay/InteractiveChip',
    component: StyledInteractiveChip,
    parameters: {
        layout: 'centered',
    },
    argTypes: {
        label: { control: false },
        type: { control: 'radio', options: ['checkbox', 'radio'] },
        checked: { control: 'boolean' },
        readOnly: { control: 'boolean' },
        size: { control: 'radio', options: ['small', 'medium'] },
        ariaLabel: { control: 'text' },
    },
} satisfies Meta<typeof StyledInteractiveChip>

export default meta

type Story = StoryObj<StoryArgs>

/** Lets the chip's 150 ms pressed ease-out (ASMA-9003) finish, so the a11y check reads its resting colours. */
const settled = (element: Element): Promise<unknown> =>
    Promise.all(element.getAnimations().map((animation) => animation.finished))

const LONG_WRAPPING_LABEL =
    'Show/hide transition: ~300–400 ms slide and fade, matching the recommended duration for a partially persistent header.'

// Mirrors the ASMA-8787 chips-view consumer override: let the label block-wrap at desktop width.
const DESKTOP_WRAP_LABEL_CLASSES = 'ui:block ui:whitespace-normal ui:break-words ui:overflow-visible'
const DESKTOP_WRAP_CHIP_CLASSES = 'ui:h-full ui:min-h-[32px] ui:w-[200px]'

function SingleChipDemo({
    label = 'Chip',
    type = 'checkbox',
    checked = false,
    readOnly = false,
    size = 'small',
    ariaLabel,
}: StoryArgs) {
    const [value, setValue] = useState(checked)

    return (
        <StyledInteractiveChip
            dataTest='interactive-chip'
            label={label}
            type={type}
            checked={value}
            readOnly={readOnly}
            size={size}
            ariaLabel={ariaLabel}
            onClick={readOnly ? undefined : () => setValue((prev) => (type === 'radio' ? true : !prev))}
        />
    )
}

function CheckboxGroupDemo() {
    const items = [
        { id: '1', label: 'Active' },
        { id: '2', label: 'Paused' },
        { id: '3', label: 'Draft' },
    ] as const

    const [selected, setSelected] = useState<Record<string, boolean>>({
        '1': false,
        '2': false,
        '3': false,
    })

    return (
        <div className='ui:flex ui:items-center ui:gap-4'>
            {items.map((item) => (
                <StyledInteractiveChip
                    key={item.id}
                    dataTest={`checkbox-chip-${item.id}`}
                    label={item.label}
                    ariaLabel={item.label}
                    type='checkbox'
                    checked={selected[item.id]}
                    onClick={() =>
                        setSelected((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                        }))
                    }
                />
            ))}
        </div>
    )
}

function RadioGroupDemo() {
    const items = [
        { id: '1', label: 'Active' },
        { id: '2', label: 'Paused' },
        { id: '3', label: 'Draft' },
    ] as const

    const [selected, setSelected] = useState<string | null>(null)

    return (
        <div className='ui:flex ui:items-center ui:gap-4'>
            {items.map((item) => (
                <StyledInteractiveChip
                    key={item.id}
                    dataTest={`radio-chip-${item.id}`}
                    label={item.label}
                    ariaLabel={item.label}
                    type='radio'
                    checked={selected === item.id}
                    onClick={() => setSelected(item.id)}
                />
            ))}
        </div>
    )
}

export const Checkbox_Default: Story = {
    args: {
        label: 'Checkbox Chip',
        type: 'checkbox',
        checked: false,
        ariaLabel: 'Checkbox Chip',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        // The checkbox visual is `decorative`/`aria-hidden` (avoids an axe `nested-interactive`
        // violation — a real, even hidden, `<input>` nested inside this chip's own interactive root
        // still trips the rule) — the chip root itself carries `role="checkbox"` + `aria-checked`,
        // the real (and now sole) a11y signal of the checked state.
        const chip = canvas.getByRole('checkbox', { name: 'Checkbox Chip' })

        await userEvent.click(chip)
        await settled(chip)

        expect(chip).toBeChecked()
    },
}

export const Checkbox_Focused: Story = {
    args: {
        label: 'Checkbox focused',
        type: 'checkbox',
        checked: false,
        ariaLabel: 'Checkbox focused',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('checkbox', { name: 'Checkbox focused' })

        chip.focus()

        await expect(chip).toHaveFocus()
    },
}

/**
 * A disabled chip stays in the Tab order with `aria-disabled` (ASMA disabled-states DIS-3), so keyboard
 * and screen-reader users find it — and the tooltip a caller wraps it in, as `StyledDynamicSelect`
 * does for an option that cannot be chosen. Space, Enter and click leave it unchanged.
 */
export const Checkbox_Disabled: Story = {
    args: {
        label: 'Already in use',
        type: 'checkbox',
        checked: false,
    },
    render: (args) => (
        <StyledInteractiveChip
            dataTest='interactive-chip-disabled'
            label={args.label}
            type={args.type}
            checked={args.checked}
            disabled
            onClick={() => undefined}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('checkbox', { name: 'Already in use' })

        await expect(chip).toHaveAttribute('aria-disabled', 'true')
        await userEvent.tab()
        await expect(chip).toHaveFocus()

        await userEvent.keyboard(' ')
        await userEvent.keyboard('{Enter}')
        chip.click()
        await expect(chip).not.toBeChecked()
    },
}

export const Checkbox_Readonly: Story = {
    args: {
        label: 'Checkbox readonly',
        type: 'checkbox',
        checked: true,
        readOnly: true,
        ariaLabel: 'Checkbox readonly',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('checkbox', { name: 'Checkbox readonly' })
        expect(chip).toBeChecked()
        expect(chip).toHaveAttribute('aria-readonly', 'true')
    },
}

export const Checkbox_WithReactNodeLabel: Story = {
    args: {
        label: (
            <span className='ui:flex ui:items-center ui:gap-2'>
                <span aria-hidden>⭐</span>
                <span>Complex label</span>
            </span>
        ),
        type: 'checkbox',
        checked: false,
        ariaLabel: 'Complex label chip',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('checkbox', { name: 'Complex label chip' })

        await userEvent.click(chip)
        await settled(chip)

        expect(chip).toBeChecked()
    },
}

export const Checkbox_Multiple: Story = {
    render: () => <CheckboxGroupDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.click(canvas.getByRole('checkbox', { name: 'Paused' }))
        await settled(canvas.getByRole('checkbox', { name: 'Paused' }))

        expect(canvas.getByRole('checkbox', { name: 'Paused' })).toBeChecked()
        expect(canvas.getByRole('checkbox', { name: 'Active' })).not.toBeChecked()
    },
}

export const Radio_Default: Story = {
    args: {
        label: 'Default radio',
        type: 'radio',
        checked: false,
        ariaLabel: 'Default radio',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('radio', { name: 'Default radio' })

        await userEvent.click(chip)
        await settled(chip)

        expect(chip).toBeChecked()
    },
}

export const Radio_Focused: Story = {
    args: {
        label: 'Focused radio',
        type: 'radio',
        checked: false,
        ariaLabel: 'Focused radio',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('radio', { name: 'Focused radio' })

        chip.focus()

        await expect(chip).toHaveFocus()
    },
}

export const Radio_Readonly: Story = {
    args: {
        label: 'Radio readonly',
        type: 'radio',
        checked: true,
        readOnly: true,
        ariaLabel: 'Radio readonly',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('radio', { name: 'Radio readonly' })
        expect(chip).toBeChecked()
        // `aria-readonly` is not an allowed attribute on `role="radio"` (ASMA-8143), so the
        // read-only radio chip expresses inertness through `pointer-events-none` only.
        expect(chip).not.toHaveAttribute('aria-readonly')
    },
}

export const Radio_Multiple: Story = {
    render: () => <RadioGroupDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.click(canvas.getByRole('radio', { name: 'Paused' }))
        await settled(canvas.getByRole('radio', { name: 'Paused' }))

        expect(canvas.getByRole('radio', { name: 'Paused' })).toBeChecked()
        expect(canvas.getByRole('radio', { name: 'Active' })).not.toBeChecked()
        expect(canvas.getByRole('radio', { name: 'Draft' })).not.toBeChecked()
    },
}

export const Radio_WithReactNodeLabel: Story = {
    args: {
        label: (
            <span className='ui:flex ui:items-center ui:gap-2'>
                <span aria-hidden>●</span>
                <span>Complex radio label</span>
            </span>
        ),
        type: 'radio',
        checked: false,
        ariaLabel: 'Complex radio chip',
    },
    render: (args) => <SingleChipDemo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const chip = canvas.getByRole('radio', { name: 'Complex radio chip' })

        await userEvent.click(chip)
        await settled(chip)

        expect(chip).toBeChecked()
    },
}

/**
 * ASMA-9001. A chip narrower than its label wraps below 320px; the control stays on the first line
 * of the wrapped label instead of drifting to the chip's vertical centre. Captured at 300px by the
 * `--narrow--open` interaction baseline.
 */
export const NarrowWrappedLabels: Story = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 260 }}>
            <StyledInteractiveChip
                dataTest='wrapped-checkbox'
                type='checkbox'
                label={LONG_WRAPPING_LABEL}
                onClick={() => undefined}
            />
            <StyledInteractiveChip
                dataTest='wrapped-radio'
                type='radio'
                label={LONG_WRAPPING_LABEL}
                onClick={() => undefined}
            />
        </div>
    ),
}

/**
 * ASMA-9001. A consumer can force the label to wrap above 320px with `classes.label` and an
 * auto-height chip. The control stays on the first line of the wrapped label; a one-line chip is
 * unaffected.
 */
export const DesktopWrappedLabel: Story = {
    render: () => (
        <div style={{ width: 200 }}>
            <StyledInteractiveChip
                dataTest='desktop-wrapped-checkbox'
                type='checkbox'
                label={LONG_WRAPPING_LABEL}
                className={DESKTOP_WRAP_CHIP_CLASSES}
                classes={{ label: DESKTOP_WRAP_LABEL_CLASSES }}
                onClick={() => undefined}
            />
        </div>
    ),
}

/** Disabled with a reason (disabled-states DIS-1…DIS-4): focusable, `aria-disabled`, reason on hover, focus and tap. */
export const Checkbox_DisabledWithReason: Story = {
    render: () => (
        <StyledInteractiveChip
            dataTest='interactive-chip'
            label='SMS'
            type='checkbox'
            disabled
            disabledReason='Add a mobile number first'
            onClick={() => undefined}
        />
    ),
    play: async ({ canvasElement }) => {
        const chip = within(canvasElement).getByRole('checkbox', { name: 'SMS' })
        await expect(chip).toHaveAttribute('aria-disabled', 'true')
        await expect(chip).toHaveAccessibleDescription('Add a mobile number first')
    },
}

/**
 * ASMA-9003 — Figma *Pressed state* sheet (node 47847-229830), "Quick filter" chips, plus the radio chip:
 * Enabled | Hovered | Pressed. Hover is forced with `pseudo-hover`; Pressed carries the `data-pressed`
 * attribute a real press sets (and hover, as a held mouse does). Pressed = gama-200 fill, gama-700 label and
 * control, the border kept, no ring.
 */
export const PressedStates: Story = {
    // The pressed cells show a momentary state, whose contrast is checked at the accepted momentary level
    // (pattern-pressed-state.md, Accessibility; src/a11y/contrast) — axe holds them to the 4.5:1 rest level.
    parameters: { a11y: { context: { include: ['body'], exclude: ['[data-pressed]'] } } },
    render: () => (
        <div className='ui:grid ui:grid-cols-[repeat(3,max-content)] ui:items-center ui:gap-x-10 ui:gap-y-4 ui:text-sm ui:text-delta-700'>
            {['Enabled', 'Hovered', 'Pressed'].map((heading) => (
                <span key={heading} className='ui:font-semibold'>
                    {heading}
                </span>
            ))}
            {(
                [
                    ['checkbox', false],
                    ['checkbox', true],
                    ['radio', false],
                    ['radio', true],
                ] as const
            ).map(([type, checked]) =>
                (['enabled', 'hovered', 'pressed'] as const).map((state) => {
                    const chip = (
                        <StyledInteractiveChip
                            key={`${type}-${String(checked)}-${state}`}
                            dataTest={`quick-filter-${type}-${checked ? 'on' : 'off'}-${state}`}
                            label='Quick filter'
                            type={type}
                            size='medium'
                            checked={checked}
                            className={state === 'enabled' ? undefined : 'pseudo-hover'}
                            onClick={() => undefined}
                        />
                    )
                    return state === 'pressed' ? (
                        <MarkPressed selector={'[data-chip]'} key={`${type}-${String(checked)}-${state}`}>{chip}</MarkPressed>
                    ) : (
                        chip
                    )
                }),
            )}
        </div>
    ),
}
