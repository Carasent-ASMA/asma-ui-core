import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { StyledInputField, type StyledInputFieldProps } from '../StyledInputField'
import { StyledChip } from 'src/components/data-display/chip'
import { expect, waitFor } from 'storybook/test'

/**
 * Connects the (controlled) field to React state so every story is *live* — typing, clearing, and
 * the floating-label shrink all react to input. Seeded from `args.value`; the meta `render` keys this
 * on `args.value` so changing the control remounts with a fresh seed (no derived-state effect needed).
 */
const StatefulField = (args: StyledInputFieldProps): JSX.Element => {
    const [value, setValue] = useState<StyledInputFieldProps['value']>(args.value ?? '')
    return (
        <StyledInputField
            {...args}
            value={value}
            onChange={(event) => {
                setValue(event.target.value)
                args.onChange?.(event)
            }}
            onClear={() => {
                setValue('')
                args.onClear?.()
            }}
        />
    )
}

const meta: Meta<typeof StyledInputField> = {
    title: 'Inputs/InputField',
    component: StyledInputField,
    render: (args) => <StatefulField key={String(args.value)} {...args} />,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Input field](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=15561-37391) — standard height 40px, radius 4px.',
            },
        },
    },
    args: {
        label: 'Label',
        value: '',
        dataTest: 'storybook-input',
    },
    argTypes: {
        allowClear: { control: 'boolean' },
        readOnly: { control: 'boolean' },
        disabled: { control: 'boolean' },
        error: { control: 'boolean' },
        size: {
            control: 'radio',
            options: ['small', 'medium'],
        },
        variant: {
            control: 'radio',
            options: ['outlined', 'standard', 'filled'],
        },
    },
}

export default meta
type Story = StoryObj<typeof StyledInputField>

export const Default: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        helperText: 'Helper text',
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')
        const shell = canvas.getByTestId('storybook-input-shell')

        await expect(shell.getBoundingClientRect().height).toBe(40)
        await expect(input.getBoundingClientRect().height).toBe(40)
    },
}

export const Focused: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    play: async ({ canvas }) => {
        const input = canvas.getByLabelText('Label')
        input.focus()

        const shell = canvas.getByTestId('storybook-input-shell')

        await expect(shell.getBoundingClientRect().height).toBe(40)
        await expect(input.getBoundingClientRect().height).toBe(40)
        await expect(input).toHaveFocus()
    },
}

export const Error: Story = {
    args: {
        error: true,
        helperText: 'Required field',
        value: 'Wrong value',
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')
        const shell = canvas.getByTestId('storybook-input-shell')
        const helper = canvas.getByText('Required field').parentElement!

        await expect(shell.getBoundingClientRect().height).toBe(40)
        await expect(input.getBoundingClientRect().height).toBe(40)
        // Figma helper row: 4px below field, 24px total row height (node 15561-37857).
        await expect(getComputedStyle(helper).paddingTop).toBe('4px')
        await expect(helper.getBoundingClientRect().height).toBe(24)
        await expect(helper.getBoundingClientRect().top - shell.getBoundingClientRect().bottom).toBe(0)
        const icon = helper.querySelector('svg')!
        await expect(icon.getBoundingClientRect().top - shell.getBoundingClientRect().bottom).toBe(4)
        await expect(helper).toHaveAttribute('role', 'alert')
        await expect(input).toHaveAttribute('aria-invalid', 'true')
        await expect(input).toHaveAttribute('aria-describedby', helper.id)
    },
}

/** ASMA-8561: error + focused = 1px error-500 border + 2px inset error-500 edge (3px, layout-neutral). */
export const ErrorFocused: Story = {
    args: {
        error: true,
        helperText: 'Required field',
        value: 'Wrong value',
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')
        input.focus()

        const shell = canvas.getByTestId('storybook-input-shell')
        await expect(input).toHaveFocus()
        await expect(shell.getBoundingClientRect().height).toBe(40)
        await expect(input).toHaveAttribute('aria-invalid', 'true')
    },
}

export const ReservedHelperSlot: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        label: 'Email',
        reserveHelperText: true,
    },
    play: async ({ canvas, canvasElement }) => {
        const input = canvas.getByLabelText('Email')
        const describedById = input.getAttribute('aria-describedby')
        await expect(describedById).toBeTruthy()
        const helper = canvasElement.ownerDocument.getElementById(describedById ?? '')
        await expect(helper).toBeTruthy()
        await expect(helper!.getBoundingClientRect().height).toBe(24)
        await expect(helper).toHaveAttribute('role', 'status')
    },
}

export const ErrorWithoutMessage: Story = {
    args: {
        error: true,
        label: 'Email',
    },
    play: async ({ canvas, canvasElement }) => {
        const input = canvas.getByLabelText('Email')
        await expect(input).toHaveAttribute('aria-invalid', 'true')
        const describedById = input.getAttribute('aria-describedby')
        await expect(describedById).toBeTruthy()
        const helper = canvasElement.ownerDocument.getElementById(describedById ?? '')
        await expect(helper).toHaveAttribute('role', 'alert')
        await expect(helper).not.toHaveTextContent('Required')
        await expect(helper!.getBoundingClientRect().height).toBe(24)
    },
}

export const ReserveHelperTextFalse: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        label: 'Email',
        reserveHelperText: false,
    },
    play: async ({ canvas }) => {
        const input = canvas.getByLabelText('Email')
        await expect(input).not.toHaveAttribute('aria-describedby')
        await expect(canvas.queryByRole('status')).not.toBeInTheDocument()
        await expect(canvas.queryByRole('alert')).not.toBeInTheDocument()
    },
}

export const HintToErrorSwap: Story = {
    args: {
        label: 'Email',
        helperText: 'name@example.com',
        error: true,
    },
    play: async ({ canvas, canvasElement }) => {
        const input = canvas.getByLabelText('Email')
        const describedById = input.getAttribute('aria-describedby')
        await expect(describedById).toBeTruthy()
        const helper = canvasElement.ownerDocument.getElementById(describedById ?? '')
        await expect(helper).toHaveAttribute('role', 'alert')
        await expect(helper).toHaveTextContent('name@example.com')
        await expect(helper!.getBoundingClientRect().height).toBeGreaterThanOrEqual(24)
    },
}

export const Disabled: Story = {
    args: {
        disabled: true,
        value: 'Disabled value',
    },
    play: async ({ canvas }) => {
        const shell = canvas.getByTestId('storybook-input-shell')
        await expect(shell.getBoundingClientRect().height).toBe(40)
    },
}

export const NoLabel: Story = {
    args: {
        label: undefined,
        placeholder: 'Placeholder only',
    },
    play: async ({ canvas }) => {
        const shell = canvas.getByTestId('storybook-input-shell')
        const input = canvas.getByTestId('storybook-input')
        const outline = shell.querySelector('[aria-hidden]')

        await expect(shell.getBoundingClientRect().height).toBe(40)
        await expect(input.getBoundingClientRect().height).toBe(40)
        if (outline) await expect(outline.getBoundingClientRect().height).toBe(40)
    },
}

export const ReadOnly: Story = {
    args: {
        readOnly: true,
        value: 'Read only value',
    },
}

/** A locked field (disabled-states DIS-9): Figma Input field State=Locked, node 18703:25422. */
export const Locked: Story = {
    args: {
        label: 'Label text',
        value: 'Filled text',
        lockedReason: 'Locked for editing after the end date',
    },
}

export const WithClear: Story = {
    args: {
        allowClear: true,
        value: 'Clear me',
    },
    // Live: clicking clear empties the (state-connected) value, which removes the clear button.
    play: async ({ canvas, userEvent }) => {
        const input = canvas.getByTestId('storybook-input')
        await expect(input).toHaveValue('Clear me')

        const clearButton = canvas.getByTestId('storybook-input-clear')
        await userEvent.click(clearButton)

        await expect(input).toHaveValue('')
        await expect(canvas.queryByTestId('storybook-input-clear')).not.toBeInTheDocument()
    },
}

export const Multiline: Story = {
    args: {
        className: 'ui:w-[600px]',
        multiline: true,
        value: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vivamus fringilla ex elit, in interdum arcu accumsan ut. Praesent quis leo nibh. Integer tempus semper ante at malesuada. Cras pretium vel magna at suscipit. Mauris id nisi gravida diam posuere pulvinar quis pulvinar magna. Curabitur dapibus felis vitae ornare viverra. Fusce faucibus sollicitudin dolor.',
    },
    // Live: the textarea is editable and its value is state-connected.
    play: async ({ canvas, userEvent }) => {
        const textarea = canvas.getByTestId('storybook-input')
        await expect(textarea.tagName).toBe('TEXTAREA')
        await userEvent.type(textarea, ' Edited.')
        await expect((textarea as HTMLTextAreaElement).value.endsWith(' Edited.')).toBe(true)
    },
}

export const MultilineEmpty: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        className: 'ui:w-[600px]',
        label: 'Notes',
        multiline: true,
        minRows: 3,
    },
    // Live: typing into an empty multiline field works and grows the value.
    play: async ({ canvas, userEvent }) => {
        const textarea = canvas.getByTestId('storybook-input')
        await expect(textarea).toHaveValue('')
        await userEvent.type(textarea, 'Line one{Enter}Line two')
        await expect(textarea).toHaveValue('Line one\nLine two')
    },
}

const LONG_TEXT = Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join('\n')

/** Capped by `maxRows`: grows to the cap, then scrolls instead of clipping. */
export const MultilineMaxRowsScrolls: Story = {
    args: { className: 'ui:w-[320px]', label: 'Notes', multiline: true, maxRows: 4, value: LONG_TEXT },
    play: async ({ canvas }) => {
        const textarea = canvas.getByTestId('storybook-input') as HTMLTextAreaElement
        await waitFor(async () => {
            await expect(getComputedStyle(textarea).overflowY).toBe('auto')
            await expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight)
        })
    },
}

/** Fixed `rows` (the v2 questionnaire editor's shape): same scrolling behaviour. */
export const MultilineFixedRowsScrolls: Story = {
    args: { className: 'ui:w-[320px]', label: 'Notes', multiline: true, rows: 4, value: LONG_TEXT },
    play: async ({ canvas }) => {
        const textarea = canvas.getByTestId('storybook-input') as HTMLTextAreaElement
        await waitFor(async () => {
            await expect(getComputedStyle(textarea).overflowY).toBe('auto')
            await expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight)
        })
    },
}

/** readOnly ignores the row cap and shows the whole value (MLF-2). */
export const MultilineReadOnlyShowsAll: Story = {
    args: { className: 'ui:w-[320px]', label: 'Notes', multiline: true, maxRows: 3, readOnly: true, value: LONG_TEXT },
    play: async ({ canvas }) => {
        const textarea = canvas.getByTestId('storybook-input') as HTMLTextAreaElement
        await waitFor(async () => {
            await expect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight + 1)
            await expect(getComputedStyle(textarea).overflowY).toBe('hidden')
        })
    },
}

/** The lock icon keeps its room at the end of a multiline locked field. */
export const ReadOnlyValue: Story = {
    args: {
        label: 'Label text',
        value: 'Filled text',
        readOnlyReason: 'Change it in Settings',
    },
}

export const ReadOnlyValueMultiline: Story = {
    args: {
        className: 'ui:w-[320px]',
        label: 'Notes',
        multiline: true,
        value: LONG_TEXT,
        readOnlyReason: 'Change it in Settings',
    },
}

export const LockedMultiline: Story = {
    args: {
        className: 'ui:w-[320px]',
        label: 'Notes',
        multiline: true,
        value: LONG_TEXT,
        lockedReason: 'Locked for editing after the end date',
    },
}

export const AriaInvalid: Story = {
    args: {
        error: true,
        label: 'Email',
    },
    play: async ({ canvas }) => {
        const input = canvas.getByLabelText('Email')

        await expect(input).toHaveAttribute('aria-invalid', 'true')
    },
}

export const AriaDescribedBy: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        label: 'Email',
        helperText: 'name@example.com',
    },
    play: async ({ canvas, canvasElement }) => {
        const input = canvas.getByLabelText('Email')

        // The `id` lives on the helper row's wrapper `<div>`; the visible text is in a nested
        // `<span>` (Figma helper-row icon layout) — `getByText('name@example.com')` matches that
        // inner `<span>`, which has no `id`, not the `id`-bearing wrapper. Resolve via the input's
        // own `aria-describedby` instead of assuming which node `getByText` returns.
        const describedById = input.getAttribute('aria-describedby')
        expect(describedById).toBeTruthy()
        const describedByEl = canvasElement.ownerDocument.getElementById(describedById ?? '')
        expect(describedByEl).toHaveTextContent('name@example.com')
    },
}

/**
 * The `<input>` must always carry an `id` — the browser keys autofill / autocomplete-history entries
 * on the field's `name`, falling back to the `id` attribute when there is no name (Chromium
 * `HTMLFormControlElement::NameForAutofill`). Most call sites pass neither, so a missing `id` silently
 * kills the browser's "previously entered value" dropdown, and the floating `<label htmlFor>` dangles.
 */
export const AutofillKeyAndLabelAssociation: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        label: 'SMS code',
    },
    play: async ({ canvas, canvasElement }) => {
        const input = canvas.getByTestId('storybook-input')
        const generatedId = input.getAttribute('id')

        // No `name`/`id` prop → the generated id is the only autofill key the browser can use.
        await expect(generatedId).toBeTruthy()
        // The visible floating label must resolve to that same control (click-to-focus + a11y).
        const label = canvasElement.ownerDocument.querySelector(`label[for="${generatedId ?? ''}"]`)
        await expect(label).toHaveTextContent('SMS code')
    },
}

/**
 * A plain field says nothing about `autocomplete`, leaving the browser its default behaviour — that is
 * what makes its suggestion dropdown work. Components that own an option list (select-autocomplete,
 * dynamic select, date pickers) opt out by passing `autoComplete='off'` themselves.
 */
export const BrowserDefaultAutofill: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')

        await expect(input).not.toHaveAttribute('autocomplete')
        // The id still lands — it is what `htmlFor` and the browser's autofill key both need.
        await expect(input.getAttribute('id')).toBeTruthy()
    },
}

/**
 * `autoComplete` and `name` are honoured from the `htmlInput` slot, not just as top-level props — that
 * slot is how `StyledSelectAutocomplete` marks its combobox `'off'`, and a bare `autoComplete,` in
 * `sharedProps` used to overwrite it with `undefined`.
 */
export const HtmlInputSlotAutoCompleteWins: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        slotProps: { htmlInput: { autoComplete: 'off', name: 'from_slot' } },
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')

        await expect(input).toHaveAttribute('autocomplete', 'off')
        await expect(input).toHaveAttribute('name', 'from_slot')
    },
}

/** The top-level prop still wins over the slot, so a call site can override a wrapper's choice. */
export const TopLevelAutoCompleteWins: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        autoComplete: 'one-time-code',
        slotProps: { htmlInput: { autoComplete: 'off' } },
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')

        await expect(input).toHaveAttribute('autocomplete', 'one-time-code')
    },
}

/** An explicit `id` reaches the real control (MUI `TextField` parity) — not just the label's `htmlFor`. */
export const ExplicitId: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: {
        id: 'sms-code-field',
        name: 'sms_code',
    },
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('storybook-input')

        await expect(input).toHaveAttribute('id', 'sms-code-field')
        await expect(input).toHaveAttribute('name', 'sms_code')
    },
}

/** Figma _autocomplete chip-in-field pattern (Recipients section). */
export const ChipAdornmentList: Story = {
    args: {
        label: 'Recipients',
        placeholder: 'Search',
        slotProps: {
            input: {
                startAdornment: [
                    <StyledChip
                        key='user'
                        dataTest='chip-adornment-user'
                        avatar={
                            <div className='ui:flex ui:h-6 ui:w-6 ui:items-center ui:justify-center ui:rounded-full ui:bg-[#FF7B2E] ui:text-[10px] ui:font-semibold ui:text-white'>
                                NN
                            </div>
                        }
                        label='First Name Surname'
                        onDelete={() => undefined}
                    />,
                ],
            },
        },
    },
    play: async ({ canvas }) => {
        const wrapper = canvas.getByTestId('storybook-input-adornment-list')
        const style = getComputedStyle(wrapper)
        // Figma filled autocomplete field (node 20475-29954): 16px padding (Icon-left inset + generous
        // vertical room), 8px chip gap. A single 32px chip row → 16 + 32 + 16 = 64px (vs the 40px empty
        // `py 8` state); the field grows from there as chips wrap.
        await expect(style.paddingTop).toBe('16px')
        await expect(style.paddingLeft).toBe('16px')
        await expect(style.gap).toBe('8px')
        await expect(style.minHeight).toBe('40px')
        // Grows to fit the chip row(s): one 32px row with 16px padding = 64px, more as chips wrap.
        await expect(wrapper.getBoundingClientRect().height).toBeGreaterThanOrEqual(64)
    },
}

/** Live: typing updates the state-connected value and floats the label. */
export const LiveTyping: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    args: { label: 'Type here', dataTest: 'storybook-input' },
    play: async ({ canvas, userEvent }) => {
        const input = canvas.getByTestId('storybook-input')
        await expect(input).toHaveValue('')
        await userEvent.type(input, 'Hello')
        await expect(input).toHaveValue('Hello')
    },
}

/**
 * Full Figma variant table (node 15561-37391): rows = State, columns = Filled (off/on).
 * Hovered is forced via `storybook-addon-pseudo-states` (`pseudo-hover`). Focused is React-state-driven
 * and inherently interactive — see the `Focused` story — so it is not part of this static matrix.
 */
export const Gallery: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => {
        const cell: React.CSSProperties = { padding: 16, border: '1px solid #bdc4cf', verticalAlign: 'top' }
        const head: React.CSSProperties = {
            ...cell,
            textAlign: 'left',
            fontWeight: 600,
            color: '#49525f',
            whiteSpace: 'nowrap',
            background: '#f0f2f4',
        }

        const ROWS = [
            { label: 'Enabled', props: {} },
            { label: 'Hovered', props: { className: 'pseudo-hover' } },
            { label: 'Error', props: { error: true, helperText: 'Error text' } },
            { label: 'Disabled', props: { disabled: true } },
            { label: 'Read only', props: { readOnly: true } },
        ] as const

        const COLS = [
            { key: 'off', label: 'Filled = off', value: undefined, placeholder: 'Placeholder text' },
            { key: 'on', label: 'Filled = on', value: 'Text value', placeholder: undefined },
        ] as const

        return (
            <div>
                <h3 style={{ marginBottom: 12 }}>Input field — State × Filled</h3>
                <table style={{ borderCollapse: 'collapse' }}>
                    <thead>
                        <tr>
                            <th style={head}>State \ Filled</th>
                            {COLS.map((c) => (
                                <th key={c.key} style={head}>
                                    {c.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {ROWS.map((row) => (
                            <tr key={row.label}>
                                <th scope='row' style={head}>
                                    {row.label}
                                </th>
                                {COLS.map((col) => (
                                    <td key={col.key} style={cell}>
                                        <StyledInputField
                                            label='Label'
                                            dataTest={`gallery-${row.label}-${col.key}`}
                                            placeholder={col.placeholder}
                                            value={col.value}
                                            {...row.props}
                                        />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )
    },
}

const HELPER_AREA_CASES = [
    { title: 'Hint + counter', props: { helperText: 'Visible to the client', maxLength: 100 } },
    { title: 'No hint: counter directly under the input', props: { reserveHelperText: true, helperText: ' ', maxLength: 100 } },
    { title: 'Error + counter', props: { error: true, helperText: 'Enter a title', maxLength: 100 } },
    { title: 'No hint, no error, no counter: one empty line', props: { reserveHelperText: true } },
] as const

/** ASMA-8777: the hint or error and the counter under the input, with no empty line above the counter. */
export const HelperAreaWithCounter: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => (
        <div className='ui:flex ui:w-[400px] ui:flex-col ui:gap-6'>
            {HELPER_AREA_CASES.map(({ title, props }) => (
                <div key={title} className='ui:flex ui:flex-col ui:gap-2'>
                    <span className='ui:text-xs ui:text-delta-600'>{title}</span>
                    <StatefulField label='Title' required dataTest={`helper-area-${title}`} {...props} />
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const counterField = canvasElement.querySelector('[data-testid="helper-area-No hint: counter directly under the input"]')
        await expect(counterField).toHaveAttribute('aria-describedby', expect.stringMatching(/^[^ ]*-counter$/))
        const shell = canvasElement.querySelector('[data-testid="helper-area-No hint: counter directly under the input-shell"]')
        const counter = canvasElement.ownerDocument.getElementById(counterField!.getAttribute('aria-describedby')!)
        await expect(counter!.getBoundingClientRect().top - shell!.getBoundingClientRect().bottom).toBe(0)
    },
}

const RequiredCounterField = (): JSX.Element => {
    const [value, setValue] = useState('')
    const [touched, setTouched] = useState(false)
    const [withHint, setWithHint] = useState(false)
    const error = touched && value.trim() === ''

    return (
        <div className='ui:flex ui:w-[400px] ui:flex-col ui:gap-4'>
            <label className='ui:flex ui:items-center ui:gap-2 ui:text-sm'>
                <input type='checkbox' checked={withHint} onChange={(event) => setWithHint(event.target.checked)} />
                With hint
            </label>
            <StyledInputField
                dataTest='required-counter'
                label='Title'
                required
                reserveHelperText
                maxLength={100}
                value={value}
                error={error}
                helperText={error ? 'Enter a title' : withHint ? 'Visible to the client' : ' '}
                onChange={(event) => setValue(event.target.value)}
                onBlur={() => setTouched(true)}
                onClear={() => setValue('')}
            />
            <StyledInputField dataTest='next-field' label='Next field' />
        </div>
    )
}

/**
 * ASMA-8777: leave *Title* empty (Tab out) to see the error push the counter down; type to resolve it
 * and the counter moves back up under the input, or under the hint when *With hint* is on.
 */
export const CounterMovesWithError: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <RequiredCounterField />,
}
