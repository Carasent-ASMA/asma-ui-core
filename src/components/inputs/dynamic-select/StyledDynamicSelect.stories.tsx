import { useMemo, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { StyledDynamicSelect } from './StyledDynamicSelect'
import { StyledSwitch } from '../switch'
import { StyledButton, StyledFormControlLabel, StyledFormLabel, StyledInputField } from 'asma-ui-core'
import { CalendarIcon } from 'src/components/icons'

type Option = {
    id: string
    name: string
    disabled?: boolean
}

const createOptions = (count: number): Option[] =>
    [
        { id: '1', name: 'Active' },
        { id: '2', name: 'Paused' },
        { id: '3', name: 'Pending review' },
        { id: '4', name: 'Archived', disabled: true },
        { id: '5', name: 'Needs attention' },
        {
            id: '6',
            name: 'Very long option label that should force the chip layout to behave sensibly when space is tight',
        },
        { id: '7', name: 'Draft' },
        { id: '8', name: 'Published' },
        { id: '9', name: 'Hidden', disabled: true },
        { id: '10', name: 'Scheduled' },
        { id: '11', name: 'Deleted' },
        { id: '12', name: 'Rejected' },
    ].slice(0, count)

// >10 options with a mix of enabled/disabled — exercises the type-ahead autocomplete path at a
// realistic scale (the small stories cap at 12, which doesn't surface the per-row render cost).
const createManyOptions = (count: number): Option[] =>
    Array.from({ length: count }, (_, i) => ({
        id: `${i + 1}`,
        name: `Member ${String(i + 1).padStart(2, '0')}`,
        disabled: (i + 1) % 9 === 0,
    }))

const longLabelOptions: Option[] = [
    { id: '1', name: 'Short label' },
    { id: '2', name: 'A much longer label to verify wrapping and truncation behavior in chips' },
    { id: '3', name: 'Disabled option', disabled: true },
    { id: '4', name: 'Another very very long option label to test overflow behavior' },
    { id: '5', name: 'Final option' },
]

const meta: Meta<typeof StyledDynamicSelect> = {
    title: 'Inputs/Styled Dynamic Select',
    component: StyledDynamicSelect,
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component:
                    'Figma: [Chips select / Dynamic select](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=31009-173666) — chip mode ≤5 options.',
            },
        },
    },
    args: {
        multiple: false,
    },
}

export default meta

type StoryArgs = {
    title?: string
    multiple?: boolean
    options?: Option[]
    size?: 'small' | 'medium'
    maxTags?: number
    readOnly?: boolean
    loading?: boolean
    disabled?: boolean
    required?: boolean
    error?: boolean
    helperText?: string
    noOptionsText?: string
}

type Story = StoryObj<StoryArgs>

function SelectFrame(props: {
    title: string
    multiple?: boolean
    options: Option[]
    size?: 'small' | 'medium'
    maxTags?: number
    readOnly?: boolean
    loading?: boolean
    disabled?: boolean
    required?: boolean
    error?: boolean
    helperText?: string
    noOptionsText?: string
}) {
    const {
        title,
        multiple = false,
        options,
        size = 'medium',
        maxTags,
        readOnly = false,
        loading = false,
        disabled = false,
        required = false,
        error = false,
        helperText: initialHelperText = 'Required',
        noOptionsText: initialNoOptionsText = 'No options',
    } = props

    const [singleValue, setSingleValue] = useState<Option | null>(null)
    const [multiValue, setMultiValue] = useState<Option[] | null>([])
    const [overrideRenderLabel, setOverrideRenderLabel] = useState(false)
    const [helperText, setHelperText] = useState(initialHelperText)
    const [noOptionsText, setNoOptionsText] = useState(initialNoOptionsText)

    const renderLabel = (option: Option) => (
        <div className='ui:flex ui:flex-col'>
            <span className='ui:font-semibold'>{option.name}</span>
            <span className='ui:text-sm ui:opacity-70'>Description</span>
        </div>
    )

    return (
        <div className='ui:grid ui:min-h-screen ui:gap-6 ui:p-6 ui:lg:grid-cols-[1fr_320px]'>
            <section className='ui:rounded-2xl ui:border ui:border-delta-200 ui:bg-white ui:p-4 ui:shadow-sm'>
                <div className='ui:mb-4'>
                    <h2 className='ui:text-lg ui:font-semibold ui:text-delta-900'>{title}</h2>
                    <p className='ui:text-sm ui:text-delta-600'>
                        {multiple ? 'Multiple selection' : 'Single selection'} · {options.length} options
                    </p>
                </div>

                <div className='ui:max-w-xl'>
                    {multiple ? (
                        <StyledDynamicSelect<Option>
                            dataTest='styled-dynamic-select'
                            multiple
                            options={options}
                            value={multiValue}
                            onChange={setMultiValue}
                            valueKey='id'
                            labelKey='name'
                            title={title}
                            size={size}
                            maxTags={maxTags}
                            readOnly={readOnly}
                            loading={loading}
                            disabled={disabled}
                            required={required}
                            error={error}
                            helperText={helperText}
                            noOptionsText={noOptionsText}
                            getOptionTooltip={(option) => (option.disabled ? 'Disabled' : null)}
                            renderLabel={overrideRenderLabel ? renderLabel : undefined}
                        />
                    ) : (
                        <StyledDynamicSelect<Option>
                            dataTest='styled-dynamic-select'
                            multiple={false}
                            options={options}
                            value={singleValue}
                            onChange={setSingleValue}
                            valueKey='id'
                            labelKey='name'
                            title={title}
                            size={size}
                            maxTags={maxTags}
                            readOnly={readOnly}
                            loading={loading}
                            disabled={disabled}
                            required={required}
                            error={error}
                            helperText={helperText}
                            noOptionsText={noOptionsText}
                            getOptionTooltip={(option) => (option.disabled ? 'Disabled' : null)}
                            renderLabel={overrideRenderLabel ? renderLabel : undefined}
                        />
                    )}
                </div>
            </section>

            <aside className='ui:rounded-2xl ui:border ui:border-delta-200 ui:bg-delta-50 ui:p-4 ui:shadow-sm'>
                <StyledFormLabel title='Extras' className='ui:mb-3 ui:flex ui:items-center' />

                <div className='ui:flex ui:flex-col ui:gap-3'>
                    <StyledFormControlLabel
                        label='Override render label'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='override-render-label-switch'
                                checked={overrideRenderLabel}
                                onChange={() => setOverrideRenderLabel((value) => !value)}
                            />
                        }
                    />

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='Helper text' />
                        <StyledInputField
                            dataTest='helper-text-input'
                            slotProps={{ htmlInput: { 'aria-label': 'Helper text' } }}
                            value={helperText}
                            onChange={(e) => setHelperText(e.target.value)}
                            size='small'
                        />
                    </div>

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='No options text' />
                        <StyledInputField
                            dataTest='no-options-text-input'
                            slotProps={{ htmlInput: { 'aria-label': 'No options text' } }}
                            value={noOptionsText}
                            onChange={(e) => setNoOptionsText(e.target.value)}
                            size='small'
                        />
                    </div>
                </div>
            </aside>
        </div>
    )
}

function PlaygroundFrame() {
    const [multiple, setMultiple] = useState(false)
    const [readOnly, setReadOnly] = useState(false)
    const [loading, setLoading] = useState(false)
    const [disabled, setDisabled] = useState(false)
    const [required, setRequired] = useState(false)
    const [error, setError] = useState(false)
    const [size, setSize] = useState<'small' | 'medium'>('medium')
    const [overrideRenderLabel, setOverrideRenderLabel] = useState(false)
    const [noOptionsText, setNoOptionsText] = useState('No options')
    const [helperText, setHelperText] = useState<string | undefined>('Required')
    const [maxTags, setMaxTags] = useState<number | undefined>(undefined)
    const [empty, setEmpty] = useState(false)
    const [optionsVersion, setOptionsVersion] = useState(0)
    const [singleValue, setSingleValue] = useState<Option | null>(null)
    const [multiValue, setMultiValue] = useState<Option[] | null>([])
    const selectRef = useRef<HTMLInputElement>(null)

    const options = useMemo(
        () => createOptions(10).map((option) => ({ ...option, id: `${option.id}-${optionsVersion}` })),
        [optionsVersion],
    )

    const renderLabel = (option: Option) => (
        <div className='ui:flex ui:flex-col'>
            <span className='ui:font-semibold'>{option.name}</span>
            <span className='ui:text-sm ui:opacity-70'>Description</span>
        </div>
    )

    return (
        <div className='ui:grid ui:min-h-screen ui:gap-6 ui:p-6 ui:lg:grid-cols-[1fr_320px]'>
            <section className='ui:rounded-2xl ui:border ui:border-delta-200 ui:bg-white ui:p-4 ui:shadow-sm'>
                <div className='ui:mb-4 ui:flex ui:items-center ui:justify-between ui:gap-4'>
                    <div>
                        <h2 className='ui:text-lg ui:font-semibold ui:text-delta-900'>Playground</h2>
                        <p className='ui:text-sm ui:text-delta-600'>
                            {multiple ? 'Multiple selection' : 'Single selection'} · {empty ? 0 : options.length}{' '}
                            options
                        </p>
                    </div>
                    <StyledButton
                        dataTest='focus-select-btn'
                        variant='outlined'
                        size='small'
                        onClick={() => selectRef.current?.focus()}
                    >
                        Focus select
                    </StyledButton>
                </div>

                <div className='ui:max-w-xl'>
                    {multiple ? (
                        <StyledDynamicSelect<Option>
                            ref={selectRef}
                            dataTest='playground-select'
                            multiple
                            options={empty ? [] : options}
                            value={multiValue}
                            onChange={setMultiValue}
                            valueKey='id'
                            labelKey='name'
                            title='Status'
                            size={size}
                            maxTags={maxTags}
                            readOnly={readOnly}
                            loading={loading}
                            disabled={disabled}
                            required={required}
                            error={error}
                            helperText={helperText}
                            noOptionsText={noOptionsText}
                            getOptionTooltip={(option) => (option.disabled ? 'Disabled' : null)}
                            renderLabel={overrideRenderLabel ? renderLabel : undefined}
                        />
                    ) : (
                        <StyledDynamicSelect<Option>
                            ref={selectRef}
                            dataTest='playground-select'
                            multiple={false}
                            options={empty ? [] : options}
                            value={singleValue}
                            onChange={setSingleValue}
                            valueKey='id'
                            labelKey='name'
                            title='Status'
                            size={size}
                            maxTags={maxTags}
                            readOnly={readOnly}
                            loading={loading}
                            disabled={disabled}
                            required={required}
                            error={error}
                            helperText={helperText}
                            noOptionsText={noOptionsText}
                            getOptionTooltip={(option) => (option.disabled ? 'Disabled' : null)}
                            renderLabel={overrideRenderLabel ? renderLabel : undefined}
                        />
                    )}
                </div>
            </section>

            <aside className='ui:rounded-2xl ui:border ui:border-delta-200 ui:bg-delta-50 ui:p-4 ui:shadow-sm'>
                <StyledFormLabel title='Controls' className='ui:mb-3 ui:flex ui:items-center' />

                <div className='ui:flex ui:flex-col ui:gap-3'>
                    <StyledFormControlLabel
                        label='Multiple'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='multiple-switch'
                                checked={multiple}
                                onChange={() => setMultiple((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Read only'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='readonly-switch'
                                checked={readOnly}
                                onChange={() => setReadOnly((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Loading'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='loading-switch'
                                checked={loading}
                                onChange={() => setLoading((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Disabled'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='disabled-switch'
                                checked={disabled}
                                onChange={() => setDisabled((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Required'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='required-switch'
                                checked={required}
                                onChange={() => setRequired((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Error'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='error-switch'
                                checked={error}
                                onChange={() => setError((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Empty options'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='empty-switch'
                                checked={empty}
                                onChange={() => setEmpty((value) => !value)}
                            />
                        }
                    />
                    <StyledFormControlLabel
                        label='Override render label'
                        className='ui:w-fit'
                        control={
                            <StyledSwitch
                                dataTest='override-render-label-switch'
                                checked={overrideRenderLabel}
                                onChange={() => setOverrideRenderLabel((value) => !value)}
                            />
                        }
                    />

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='Size' />
                        <div className='ui:flex ui:flex-wrap ui:gap-2'>
                            <StyledButton
                                dataTest='small-btn'
                                variant={size === 'small' ? 'contained' : 'outlined'}
                                size='small'
                                onClick={() => setSize('small')}
                            >
                                Small
                            </StyledButton>
                            <StyledButton
                                dataTest='medium-btn'
                                variant={size === 'medium' ? 'contained' : 'outlined'}
                                size='small'
                                onClick={() => setSize('medium')}
                            >
                                Medium
                            </StyledButton>
                        </div>
                    </div>

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='Helper text' />
                        <StyledInputField
                            dataTest='helper-text-input'
                            slotProps={{ htmlInput: { 'aria-label': 'Helper text' } }}
                            value={helperText ?? ''}
                            onChange={(e) => setHelperText(e.target.value)}
                            size='small'
                        />
                        <StyledFormControlLabel
                            label='Show helper text'
                            className='ui:w-fit'
                            control={
                                <StyledSwitch
                                    dataTest='helper-text-toggle'
                                    checked={helperText !== undefined}
                                    onChange={() =>
                                        setHelperText((value) => (value === undefined ? 'Required' : undefined))
                                    }
                                />
                            }
                        />
                    </div>

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='No options text' />
                        <StyledInputField
                            dataTest='no-options-text-input'
                            slotProps={{ htmlInput: { 'aria-label': 'No options text' } }}
                            value={noOptionsText}
                            onChange={(e) => setNoOptionsText(e.target.value)}
                            size='small'
                        />
                    </div>

                    <div className='ui:space-y-2'>
                        <StyledFormLabel title='Max tags' />
                        <StyledInputField
                            dataTest='max-tags-input'
                            slotProps={{ htmlInput: { 'aria-label': 'Max tags' } }}
                            type='number'
                            value={maxTags ?? ''}
                            onChange={(e) => setMaxTags(e.target.value === '' ? undefined : Number(e.target.value))}
                            size='small'
                        />
                    </div>

                    <StyledButton
                        dataTest='regenerate-options-btn'
                        variant='text'
                        size='small'
                        onClick={() => setOptionsVersion((v) => v + 1)}
                    >
                        Regenerate options
                    </StyledButton>

                    {multiple ? (
                        <StyledButton
                            dataTest='clear-multi-value-btn'
                            variant='text'
                            size='small'
                            onClick={() => setMultiValue([])}
                        >
                            Clear multi value
                        </StyledButton>
                    ) : (
                        <StyledButton
                            dataTest='clear-single-value-btn'
                            variant='text'
                            size='small'
                            onClick={() => setSingleValue(null)}
                        >
                            Clear single value
                        </StyledButton>
                    )}
                </div>
            </aside>
        </div>
    )
}

const getAutocomplete = (canvasElement: HTMLElement) => {
    const canvas = within(canvasElement.ownerDocument.body)
    const input = canvas.getByRole('combobox')

    return { canvas, input }
}

export const SingleSelectChipGroup: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <SelectFrame title='Status' options={createOptions(5)} />,
    play: async ({ canvas }) => {
        // Single-select renders radio chips (`DynamicInteractiveChipGroup` type={multiple?
        // 'checkbox':'radio'}) — the chip root itself carries `role="radio"`/`aria-checked` (its inner
        // radio visual is `decorative`/`aria-hidden`, avoiding an axe `nested-interactive` violation).
        const chip = canvas.getByRole('radio', { name: 'Paused' })

        await userEvent.click(chip)

        await expect(chip).toBeChecked()
    },
}

export const MultipleSelectChipGroup: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <SelectFrame title='Assignees' multiple options={createOptions(5)} />,
    play: async ({ canvas }) => {
        // Multi-select renders checkbox chips — same role="checkbox" pattern as SingleSelectChipGroup's radio.
        const activeChip = canvas.getByRole('checkbox', { name: 'Active' })
        const pausedChip = canvas.getByRole('checkbox', { name: 'Paused' })

        await userEvent.click(activeChip)
        await userEvent.click(pausedChip)

        await expect(activeChip).toBeChecked()
        await expect(pausedChip).toBeChecked()
    },
}

export const SingleSelectAutocomplete: Story = {
    render: () => <SelectFrame title='Status' options={createOptions(12)} />,
    play: async ({ canvasElement }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.click(input)
        await userEvent.type(input, 'Published')

        const option = await canvas.findByRole('option', { name: 'Published' })
        await userEvent.click(option)

        await expect(input).toHaveValue('Published')
    },
}

export const MultipleSelectAutocomplete: Story = {
    render: () => <SelectFrame title='Assignees' multiple options={createOptions(12)} maxTags={3} />,
    play: async ({ canvasElement }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.click(input)
        await userEvent.type(input, 'Active')
        await userEvent.click(await canvas.findByRole('option', { name: 'Active' }))

        await userEvent.click(input)
        await userEvent.clear(input)
        await userEvent.type(input, 'Paused')
        await userEvent.click(await canvas.findByRole('option', { name: 'Paused' }))

        // Selected-value tag chips are delete-only `StyledChip`s (no `onClick`/`clickable`), so the
        // chip itself carries no role — only its delete control does, named "Remove <label>" (see
        // StyledChip's `interactive` rule: a delete-only chip is a plain container, MUI parity).
        await expect(canvas.getByRole('button', { name: 'Remove Active' })).toBeInTheDocument()
        await expect(canvas.getByRole('button', { name: 'Remove Paused' })).toBeInTheDocument()
    },
}

export const LargeMultipleSelectAutocomplete: Story = {
    render: () => <SelectFrame title='Assignees' multiple options={createManyOptions(60)} maxTags={5} />,
    play: async ({ canvasElement }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.click(input)
        // Multi-select keeps the dropdown open on select. Toggle a few rows and confirm each row's
        // selected state (which drives its checkbox) updates reactively — the symptom users hit at
        // scale was a laggy, seemingly "static" checkbox. `aria-selected` is the row's reactive signal
        // (the checkbox itself is decorative and has no accessible name in this path).
        await userEvent.click(await canvas.findByRole('option', { name: 'Member 01' }))
        await expect(await canvas.findByRole('option', { name: 'Member 01', selected: true })).toBeInTheDocument()

        await userEvent.click(await canvas.findByRole('option', { name: 'Member 02' }))
        await expect(await canvas.findByRole('option', { name: 'Member 02', selected: true })).toBeInTheDocument()

        // Toggling back off is reactive too.
        await userEvent.click(await canvas.findByRole('option', { name: 'Member 01' }))
        await expect(await canvas.findByRole('option', { name: 'Member 01', selected: false })).toBeInTheDocument()
    },
}

/**
 * Primitive (string) options in the autocomplete path (>5). Guards that selection equality works for
 * primitives — `isOptionEqualToValue` used to short-circuit `false` for string values, so nothing read
 * as selected and re-selecting duplicated (the TiltakFilter regression: `options` is a `string[]`).
 */
export const MultiplePrimitiveOptions: Story = {
    render: () => {
        const CITIES = ['Oslo', 'Bergen', 'Trondheim', 'Stavanger', 'Tromsø', 'Drammen', 'Kristiansand']
        const [val, setVal] = useState<string[] | null>([])
        return (
            <div className='ui:max-w-xl ui:p-6'>
                <StyledDynamicSelect<string>
                    dataTest='primitive-select'
                    multiple
                    title='Cities'
                    options={CITIES}
                    value={val}
                    onChange={setVal}
                />
            </div>
        )
    },
    play: async ({ canvasElement }) => {
        const { canvas, input } = getAutocomplete(canvasElement)
        await userEvent.click(input)
        await userEvent.click(await canvas.findByRole('option', { name: 'Bergen' }))
        // The clicked primitive option must now read as selected (was always false → never reflected).
        await expect(await canvas.findByRole('option', { name: 'Bergen', selected: true })).toBeInTheDocument()
        await userEvent.click(await canvas.findByRole('option', { name: 'Oslo' }))
        await expect(await canvas.findByRole('option', { name: 'Oslo', selected: true })).toBeInTheDocument()
        // Bergen stays selected (not duplicated/cleared).
        await expect(await canvas.findByRole('option', { name: 'Bergen', selected: true })).toBeInTheDocument()
    },
}

/**
 * **Read-only multiple select reserves no helper row** (ASMA-8853).
 *
 * The chips are the last thing in the block. The helper slot used to render here with nothing in it —
 * `min-h-[24px]` plus `pt-1`, about 28px of dead space — because `DynamicInteractiveChipGroup` never
 * passed `readOnly` to `useHelperSlot`, so the hook's own read-only rule could not fire. A panel
 * stacking several read-only multi-selects (a saved filter, say) accumulated the gap visibly.
 *
 * The field is followed by a marker so the VRT baseline shows the gap, not just the chips: anything
 * that re-reserves the row pushes the marker down and the snapshot moves. No story covered this
 * combination before, which is why the regression reached an app unseen.
 */
export const ReadOnlyMultipleReservesNoHelperRow: Story = {
    render: () => (
        <div className='ui:flex ui:w-[420px] ui:flex-col'>
            <StyledDynamicSelect<Option>
                dataTest='ro-multi'
                title='Pathway category'
                options={MODE_OPTIONS}
                value={[MODE_OPTIONS[0]!, MODE_OPTIONS[1]!]}
                onChange={() => undefined}
                labelKey='name'
                valueKey='id'
                multiple
                readOnly
            />
            <div data-testid='next-field' className='ui:bg-delta-100 ui:text-sm/5 ui:text-delta-700'>
                Next field starts here
            </div>
        </div>
    ),
}

/**
 * Read-only single select with an autocomplete-sized list (>5 options) must never be openable. Since
 * read-only single selects render as plain text (no input at all), that holds by construction: there is
 * no textbox to click and no listbox to open — just the title and `-` for the empty value. Name kept so
 * the story id (and its VRT baseline) stay stable.
 */
export const ReadOnlyAutocompleteDoesNotOpen: Story = {
    render: () => <SelectFrame title='Status' options={createOptions(12)} readOnly />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        // Scoped to the select itself: the story frame has its own text inputs for the controls.
        const select = canvasElement.querySelector<HTMLElement>('[data-testid$="-read-only"]')!
        const inSelect = within(select)

        await expect(inSelect.queryByRole('combobox')).not.toBeInTheDocument()
        await expect(inSelect.queryByRole('textbox')).not.toBeInTheDocument()

        const value = select.querySelector<HTMLElement>('[data-testid$="-read-only-value"]')!
        await expect(value).toHaveTextContent('—Not provided')

        await userEvent.click(value)
        await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()
    },
}

export const LongLabelsAndDisabledOptions: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <SelectFrame title='Plans' options={longLabelOptions} />,
}

/**
 * A long title and long labels in the searchable mode. On a phone the full-screen picker wraps both
 * in full — title and rows grow, nothing is cut off (ASMA-8468 REQ-003, REQ-018).
 */
export const LongTitleAndLabels: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => (
        <SelectFrame
            title='Preferred follow-up plan after the rehabilitation stay, including self-reporting at home'
            multiple
            options={[...longLabelOptions, ...createOptions(12).slice(5)]}
        />
    ),
}

/**
 * Chip path (≤5 options): an option that cannot be chosen stays in the Tab order as an `aria-disabled`
 * chip, and its `getOptionTooltip` reason opens on keyboard focus as well as hover (ASMA
 * disabled-states DIS-2, DIS-3). Choosing it does nothing.
 */
export const DisabledOptionChipGroup: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <SelectFrame title='Status' options={createOptions(5)} />,
    play: async ({ canvas }) => {
        const archived = canvas.getByRole('radio', { name: 'Archived' })
        await expect(archived).toHaveAttribute('aria-disabled', 'true')

        archived.focus()
        await expect(archived).toHaveFocus()
        await expect(await within(document.body).findByRole('tooltip')).toHaveTextContent('Disabled')
        await expect(archived).toHaveAccessibleDescription('Disabled')

        await userEvent.keyboard(' ')
        await expect(archived).not.toBeChecked()
    },
}

/**
 * Autocomplete path (6+ options): the arrow keys land on an option that cannot be chosen, its reason
 * opens as a tooltip and is the option's accessible description, and Enter leaves the value unchanged
 * (WAI-ARIA APG listbox; ASMA disabled-states DIS-2, DIS-3).
 */
export const DisabledOptionAutocomplete: Story = {
    render: () => <SelectFrame title='Status' options={createOptions(12)} />,
    play: async ({ canvasElement }) => {
        const { canvas, input } = getAutocomplete(canvasElement)
        const active = (): HTMLElement | null =>
            canvasElement.ownerDocument.getElementById(input.getAttribute('aria-activedescendant') ?? '')

        input.focus()
        await userEvent.keyboard('{ArrowDown}')
        await canvas.findByRole('listbox')
        await expect(active()).toHaveTextContent('Active')

        // Paused, Pending review, then Archived — the disabled one is not skipped.
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
        await expect(active()).toHaveTextContent('Archived')
        await expect(active()).toHaveAttribute('aria-disabled', 'true')
        await expect(active()).toHaveAccessibleDescription('Disabled')
        await expect(await canvas.findByRole('tooltip')).toHaveTextContent('Disabled')

        await userEvent.keyboard('{Enter}')
        await expect(input).toHaveValue('')
    },
}

export const FocusDemo: Story = {
    render: () => {
        const ref = useRef<HTMLInputElement>(null)
        const [value, setValue] = useState<Option | null>(null)
        const options = useMemo(() => createOptions(8), [])

        return (
            <div className='ui:p-6'>
                <div className='ui:mb-4'>
                    <StyledButton
                        dataTest='focus-select-btn'
                        variant='outlined'
                        size='small'
                        onClick={() => ref.current?.focus()}
                    >
                        Focus select
                    </StyledButton>
                </div>
                <div className='ui:max-w-xl'>
                    <StyledDynamicSelect<Option>
                        ref={ref}
                        dataTest='focus-demo'
                        title='Focus demo'
                        options={options}
                        value={value}
                        onChange={setValue}
                        multiple={false}
                        valueKey='id'
                        labelKey='name'
                    />
                </div>
            </div>
        )
    },
    play: async ({ canvas }) => {
        // const canvas = within(canvasElement)
        const button = canvas.getByTestId('focus-select-btn')
        await userEvent.click(button)
        await expect(canvas.getByRole('combobox')).toHaveFocus()
        // Let the button's 150 ms release ease finish, so axe reads its resting colours (ASMA-9003).
        await Promise.all(button.getAnimations().map((animation) => animation.finished))
    },
}

const MODE_OPTIONS: Option[] = [
    { id: 'after', name: 'After' },
    { id: 'before', name: 'Before' },
    { id: 'same-day', name: 'Same day as' },
]

/** A title node: an icon, the label and a required marker — what a plain `string` title cannot carry. */
const referenceEventTitle = (required: boolean) => (
    <span className='ui:flex ui:items-center ui:gap-1'>
        <CalendarIcon width={16} height={16} className='ui:shrink-0 ui:text-gama-600' />
        {`Reference event${required ? '*' : ''}`}
    </span>
)

const TitleCell = ({ caption, children }: { caption: string; children: React.ReactNode }) => (
    <div className='ui:flex ui:min-w-0 ui:flex-col ui:gap-y-3 ui:rounded-lg ui:border ui:border-delta-200 ui:p-4'>
        <span className='ui:text-xs ui:uppercase ui:tracking-wide ui:text-delta-700'>{caption}</span>
        {children}
    </div>
)

const TitleOptionsFrame = () => {
    const [mode, setMode] = useState<Option | null>(MODE_OPTIONS[2]!)
    const [status, setStatus] = useState<Option | null>(createOptions(12)[0]!)
    const props = {
        multiple: false as const,
        valueKey: 'id' as const,
        labelKey: 'name' as const,
        size: 'small' as const,
    }

    return (
        <div className='ui:grid ui:max-w-[960px] ui:grid-cols-1 ui:gap-4 ui:p-6 ui:md:grid-cols-3'>
            <TitleCell caption='title: string (unchanged)'>
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-string-chips'
                    title='Send module'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={setMode}
                />
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-string-autocomplete'
                    title='Status'
                    options={createOptions(12)}
                    value={status}
                    onChange={setStatus}
                />
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-string-read-only'
                    title='Send module'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={setMode}
                    readOnly
                />
            </TitleCell>

            <TitleCell caption="titleSize='lg' (section title 18/28)">
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-lg-chips'
                    title='Send module*'
                    titleSize='lg'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={setMode}
                />
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-lg-read-only'
                    title='Send module'
                    titleSize='lg'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={setMode}
                    readOnly
                />
            </TitleCell>

            <TitleCell caption='title: ReactNode (icon + required marker)'>
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-node-autocomplete'
                    title={referenceEventTitle(true)}
                    options={createOptions(12)}
                    value={status}
                    onChange={setStatus}
                />
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-node-read-only'
                    title={referenceEventTitle(false)}
                    options={createOptions(12)}
                    value={status}
                    onChange={setStatus}
                    readOnly
                />
            </TitleCell>

            <TitleCell caption='read-only: stacked StyledFormLabel (before)'>
                <div className='ui:flex ui:flex-col ui:gap-1'>
                    <StyledFormLabel title='If the time has passed' />
                    <StyledDynamicSelect<Option>
                        {...props}
                        dataTest='title-stacked-read-only'
                        options={MODE_OPTIONS}
                        value={mode}
                        onChange={setMode}
                        readOnly
                    />
                </div>
            </TitleCell>

            <TitleCell caption='read-only: own title (after)'>
                <StyledDynamicSelect<Option>
                    {...props}
                    dataTest='title-own-read-only'
                    title='If the time has passed'
                    options={MODE_OPTIONS}
                    value={mode}
                    onChange={setMode}
                    readOnly
                />
            </TitleCell>
        </div>
    )
}

/**
 * `title` takes a node (an icon, a required marker) as well as a string, and `titleSize` picks Body Base
 * 16/24 (default) or Section title 18/28. Every variant — chips, autocomplete, read-only text — draws the
 * title the same way, and a string title renders exactly as before.
 *
 * The last two cells compare the read-only case: a separate `StyledFormLabel` stacked on the select adds
 * its input-title bottom padding on top of the consumer's gap; passing `title` lets the select own the
 * tighter title-to-text gap instead.
 */
export const TitleSizesAndNodeTitles: Story = {
    render: () => <TitleOptionsFrame />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        // A node title keeps its markup — the icon renders inside the title.
        const nodeReadOnly = canvas.getByTestId('title-node-read-only-read-only')
        await expect(nodeReadOnly.querySelector('svg')).not.toBeNull()
        await expect(nodeReadOnly).toHaveTextContent('Reference event')

        // `lg` switches the type ramp; the default stays Body Base.
        await expect(within(canvas.getByTestId('title-lg-read-only-read-only')).getByText('Send module')).toHaveClass(
            'ui:text-lg/7',
        )
        await expect(
            within(canvas.getByTestId('title-string-read-only-read-only')).getByText('Send module'),
        ).toHaveClass('ui:text-base')
    },
}

export const Playground: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <PlaygroundFrame />,
}
