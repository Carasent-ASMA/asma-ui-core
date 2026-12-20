import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { expect } from 'storybook/test'
import { StyledFormControlLabel } from 'src/components/miscellaneous/StyledFormControlLabel'
import { StyledCheckbox } from './base-ui/StyledCheckbox'

const meta = {
    title: 'Inputs/Checkbox',
    component: StyledCheckbox,
    tags: [],
    argTypes: { size: { control: 'radio', options: ['small', 'medium', 'large'] } },
    args: {},
} satisfies Meta<typeof StyledCheckbox>

export default meta
type Story = StoryObj<typeof StyledCheckbox>

const CheckboxWrapper = ({
    label,
    ...args
}: ComponentProps<typeof StyledCheckbox> & { label: string }) => {
    const [checked, setChecked] = useState(args.checked ?? false)

    return (
        <StyledFormControlLabel
            label={label}
            control={<StyledCheckbox {...args} checked={checked} onChange={(_, val) => setChecked(val)} />}
        />
    )
}

export const Unchecked_Default: Story = {
    args: { checked: false },
    render: (args) => <CheckboxWrapper label='Unchecked' {...args} />,
}

export const Unchecked_Hover: Story = {
    render: (args) => <CheckboxWrapper label='Hover' {...args} />,
    play: async ({ canvas, userEvent }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Hover' })
        await userEvent.hover(checkbox)
    },
}

export const Unchecked_Focused: Story = {
    render: (args) => <CheckboxWrapper label='Focused' {...args} />,
    play: async ({ canvas }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Focused' })
        checkbox.focus()
        await expect(checkbox).toHaveFocus()
    },
}

export const Unchecked_Disabled: Story = {
    args: { disabled: true },
    render: (args) => <CheckboxWrapper label='Disabled' {...args} />,
}

export const Checked_Default: Story = {
    args: { checked: true },
    render: (args) => <CheckboxWrapper label='Checked' {...args} />,
}

export const Checked_Hover: Story = {
    args: { checked: true },
    render: (args) => <CheckboxWrapper label='Hover' {...args} />,
    play: async ({ canvas, userEvent }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Hover' })
        await userEvent.hover(checkbox)
    },
}

export const Checked_Focused: Story = {
    args: { checked: true },
    render: (args) => <CheckboxWrapper label='Focused' {...args} />,
    play: async ({ canvas }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Focused' })
        checkbox.focus()
        await expect(checkbox).toHaveFocus()
    },
}

export const Checked_Disabled: Story = {
    args: { checked: true, disabled: true },
    render: (args) => <CheckboxWrapper label='Disabled' {...args} />,
}

export const Indeterminate_Default: Story = {
    args: { checked: true, indeterminate: true },
    render: (args) => <CheckboxWrapper label='Indeterminate' {...args} />,
}

export const Indeterminate_Hover: Story = {
    args: { checked: true, indeterminate: true },
    render: (args) => <CheckboxWrapper label='Hover' {...args} />,
    play: async ({ canvas, userEvent }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Hover' })
        await userEvent.hover(checkbox)
    },
}

export const Indeterminate_Focused: Story = {
    args: { checked: true, indeterminate: true },
    render: (args) => <CheckboxWrapper label='Focused' {...args} />,
    play: async ({ canvas }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Focused' })
        checkbox.focus()
        await expect(checkbox).toHaveFocus()
    },
}

export const Indeterminate_Disabled: Story = {
    args: { checked: true, disabled: true, indeterminate: true },
    render: (args) => <CheckboxWrapper label='Disabled' {...args} />,
}

/** Disabled with a reason: stays focusable (`aria-disabled`) and explains itself on hover, focus and tap. */
export const Disabled_With_Reason: Story = {
    args: { disabled: true, disabledReason: 'Locked until the form is signed' },
    render: (args) => <CheckboxWrapper label='Locked option' {...args} />,
    play: async ({ canvas }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Locked option' })
        await expect(checkbox).not.toBeDisabled()
        await expect(checkbox).toHaveAttribute('aria-disabled', 'true')
        await expect(checkbox).toHaveAccessibleDescription('Locked until the form is signed')
    },
}
