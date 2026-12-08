import type { Meta, StoryObj } from '@storybook/react-vite'
import { StyledSlider, type SliderMark, type StyledSliderProps } from './StyledSlider'
import { expect, fn, userEvent, within } from 'storybook/test'
import { useState } from 'react'

const meta = {
    title: 'Inputs/Styled Slider',
    component: StyledSlider,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Slider](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=21289-39224) — rail delta-100 (4px), track/thumb/active-dots gama-500, scale numbers Body Base SemiBold 16 delta-700.',
            },
        },
    },
    argTypes: {},
    args: {
        className: 'ui:max-w-[600px]',
        size: 'medium',
        max: 10,
        min: 1,
        step: 1,
        marks: [
            {
                value: 1,
                label: '1',
            },
            {
                value: 2,
                label: '2',
            },
            {
                value: 3,
                label: '3',
            },
            {
                value: 4,
                label: '4',
            },
            {
                value: 5,
                label: '5',
            },
            {
                value: 6,
                label: '6',
            },
            {
                value: 7,
                label: '7',
            },
            {
                value: 8,
                label: '8',
            },
            {
                value: 9,
                label: '9',
            },
            {
                value: 10,
                label: '10',
            },
        ],
    },
} satisfies Meta<typeof StyledSlider>

export default meta
type Story = StoryObj<typeof StyledSlider>

type AutocompleteOption = {
    id: number
    label: string
}

const autocompleteOptions: AutocompleteOption[] = Array.from({ length: 11 }, (_, index) => ({
    id: index + 1,
    label: `Option ${index + 1}`,
}))

const tenOptions = autocompleteOptions.slice(0, 10)

export const Default: Story = {
    args: {},
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Default Slider
            <StyledSlider {...args} />
        </label>
    ),
}

export const Disabled: Story = {
    args: { disabled: true },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Disabled Slider
            <StyledSlider {...args} />
        </label>
    ),
}

export const HelperText: Story = {
    args: { helperText: 'Custom helper text here' },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider With Helper Text
            <StyledSlider {...args} />
        </label>
    ),
}

export const Error: Story = {
    args: { error: true, errorText: 'Custom Error text here' },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider With Error Text
            <StyledSlider {...args} />
        </label>
    ),
}

export const Vertical: Story = {
    args: { orientation: 'vertical' },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800 ui:h-[600px]'>
            Vertical Slider
            <StyledSlider {...args} />
        </label>
    ),
}

export const Autocomplete: Story = {
    render: (args) => {
        const [value, setValue] = useState<AutocompleteOption | null>(autocompleteOptions[5]!)

        return (
            <label className='ui:flex ui:max-w-[600px] ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
                Slider with more than 10 options
                <StyledSlider<AutocompleteOption>
                    {...args}
                    dataTest='autocomplete-slider'
                    options={autocompleteOptions}
                    autocompleteValue={value}
                    getOptionLabel={(option) => option.label}
                    isOptionEqualToValue={(option, other) => option.id === other.id}
                    onAutocompleteChange={(event, next, reason, details) => {
                        setValue(next)
                        args.onAutocompleteChange?.(event, next, reason, details)
                    }}
                />
            </label>
        )
    },

    args: {
        onAutocompleteChange: fn(),
    },

    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement)

        const input = canvas.getByRole('combobox')

        await expect(input).toHaveValue('Option 6')

        await userEvent.click(input)

        const option = await within(document.body).findByRole('option', {
            name: 'Option 8',
        })

        await userEvent.click(option)

        await expect(input).toHaveValue('Option 8')

        await expect(args.onAutocompleteChange).toHaveBeenCalledWith(
            expect.anything(),
            autocompleteOptions[7],
            'selectOption',
            expect.objectContaining({
                option: autocompleteOptions[7],
            }),
        )
    },
}

export const AutocompleteBoundary: Story = {
    render: () => (
        <div className='ui:flex ui:max-w-[640px] ui:flex-col ui:gap-12'>
            <div data-testid='ten-options'>
                <div className='ui:flex ui:flex-col ui:gap-4'>
                    <span id='slider-10-options-caption'>10 options - Slider</span>
                    <StyledSlider<number>
                        dataTest='slider-10-options'
                        ariaLabel='10 options - Slider'
                        ariaLabelledBy='slider-10-options-caption'
                        min={1}
                        max={10}
                        step={1}
                        options={tenOptions.map((option) => option.id)}
                        defaultValue={5}
                        marks={labelledMarks(1, 10)}
                    />
                </div>
            </div>

            <div data-testid='eleven-options'>
                <label className='ui:flex ui:flex-col ui:gap-4'>
                    11 options — Autocomplete
                    <StyledSlider<number>
                        dataTest='slider-11-options'
                        min={1}
                        max={11}
                        step={1}
                        options={autocompleteOptions.map((option) => option.id)}
                        autocompleteValue={6}
                        getOptionLabel={(option) => String(option)}
                    />
                </label>
            </div>
        </div>
    ),

    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        const ten = within(canvas.getByTestId('ten-options'))
        const eleven = within(canvas.getByTestId('eleven-options'))

        await expect(ten.getByRole('slider')).toBeInTheDocument()
        await expect(eleven.getByRole('combobox')).toBeInTheDocument()
    },
}

export const AutocompleteStates: Story = {
    render: () => {
        const options = autocompleteOptions.map((option) => option.id)

        return (
            <div className='ui:flex ui:max-w-[600px] ui:flex-col ui:gap-10'>
                <label className='ui:flex ui:flex-col ui:gap-4'>
                    Helper text
                    <StyledSlider<number>
                        dataTest='autocomplete-helper'
                        options={options}
                        autocompleteValue={6}
                        getOptionLabel={(option) => String(option)}
                        helperText='Choose the value that best matches your answer'
                    />
                </label>

                <label className='ui:flex ui:flex-col ui:gap-4'>
                    Error
                    <StyledSlider<number>
                        dataTest='autocomplete-error'
                        options={options}
                        autocompleteValue={6}
                        getOptionLabel={(option) => String(option)}
                        error
                        errorText='Please choose a valid value'
                    />
                </label>

                <label className='ui:flex ui:flex-col ui:gap-4'>
                    Disabled
                    <StyledSlider<number>
                        dataTest='autocomplete-disabled'
                        options={options}
                        autocompleteValue={6}
                        getOptionLabel={(option) => String(option)}
                        disabled
                    />
                </label>
            </div>
        )
    },

    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)

        await expect(canvas.getByText('Choose the value that best matches your answer')).toBeInTheDocument()

        await expect(canvas.getByText('Please choose a valid value')).toBeInTheDocument()

        await expect(canvas.getByRole('combobox', { name: 'Disabled' })).toBeInTheDocument()

        await expect(canvas.getByRole('combobox', { name: 'Disabled' })).toBeDisabled()
    },
}

export const WithLabelsOnly: Story = {
    args: {
        fromLabel: 'Very poor',
        toLabel: 'Excellent',
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider with From/To Labels
            <StyledSlider {...args} />
        </label>
    ),
}

/**
 * Tests the +/- buttons without the From/To labels.
 * Verifies the buttons sit flush with the edges of the component.
 */
export const WithButtonsOnly: Story = {
    args: {
        showButtons: true,
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider with +/- Buttons
            <StyledSlider {...args} />
        </label>
    ),
}

/**
 * Tests both labels and buttons together.
 * The labels should align with the outer edges of the buttons.
 */
export const WithLabelsAndButtons: Story = {
    args: {
        fromLabel: 'Very poor',
        toLabel: 'Excellent',
        showButtons: true,
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider with Labels and Buttons
            <StyledSlider {...args} />
        </label>
    ),
}

/**
 * Tests long text wrapping for the From/To labels (matching the Figma red box example).
 * The labels use `flex-1` and `wrap-break-word` so they wrap instead of overlapping or overflowing.
 * We've constrained the max-width to force the wrap.
 */
export const LongLabels: Story = {
    args: {
        fromLabel: 'Very long, super long, mega long text goes here and wraps nicely',
        toLabel: 'Very long, super long, mega long text goes here and wraps nicely',
        showButtons: true,
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Slider with Long Wrapping Labels
            <StyledSlider {...args} />
        </label>
    ),
}

/**
 * Tests the disabled state with the new layout elements.
 * Buttons and labels should render correctly but be visually disabled.
 */
export const DisabledWithLabelsAndButtons: Story = {
    args: {
        disabled: true,
        fromLabel: 'Poor',
        toLabel: 'Excellent',
        showButtons: true,
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Disabled Slider with Labels and Buttons
            <StyledSlider {...args} />
        </label>
    ),
}

/**
 * Tests that the new layout elements don't break the vertical orientation.
 * (Based on the component code, buttons and labels should be hidden for vertical sliders).
 */
export const VerticalWithLabelsAndButtons: Story = {
    args: {
        orientation: 'vertical',
        fromLabel: 'Low',
        toLabel: 'High',
        showButtons: true,
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800 ui:h-[400px]'>
            Vertical Slider with Labels and Buttons (Should ignore buttons/labels)
            <StyledSlider {...args} />
        </label>
    ),
}

// Regression guard: the thumb must land ON the mark/number at min, mid and max. A native range thumb
// centres at T/2 … (width − T/2), so the visual track/marks are inset by half the thumb; if that
// geometry drifts (e.g. wrong track width / input offset) the thumb slides left of the mark — worst
// at max. These controlled positions lock that alignment in VRT.
export const Positions: Story = {
    render: (args) => (
        <div className='ui:flex ui:max-w-[600px] ui:flex-col ui:gap-8'>
            {[1, 5, 10].map((v) => (
                <StyledSlider key={v} {...args} ariaLabel={`Value ${v}`} value={v} />
            ))}
        </div>
    ),
}

// Build an evenly-spaced, labelled marks array (every `stepBy` from `from` to `to`).
const labelledMarks = (from: number, to: number, stepBy = 1): SliderMark[] =>
    Array.from({ length: Math.floor((to - from) / stepBy) + 1 }, (_, i) => {
        const value = Number((from + i * stepBy).toFixed(10))
        return { value, label: `${value}` }
    })

interface MatrixEntry {
    title: string
    props: Partial<StyledSliderProps>
}

// One story, many sliders — each pre-wired to a different min/max/step/marks combo so every behavior
// is visible at once. Tweak any single one live via the Controls panel on the `Default` story.
const PARAM_MATRIX: MatrixEntry[] = [
    {
        title: 'Labelled array · min 1 · max 10 · step 1 (default)',
        props: { min: 1, max: 10, step: 1, marks: labelledMarks(1, 10), defaultValue: 4 },
    },
    {
        title: 'Array marks filtered · min 3 · max 8 · step 1 — marks 1–10 given, out-of-range dropped (no edge pile-up)',
        props: { min: 3, max: 8, step: 1, marks: labelledMarks(1, 10), defaultValue: 5 },
    },
    {
        title: 'Auto marks (marks=true) · min 0 · max 100 · step 25 — dots only',
        props: { min: 0, max: 100, step: 25, marks: true, defaultValue: 50 },
    },
    {
        title: 'Auto marks (marks=true) · min 0 · max 100 · step 10 — dots only',
        props: { min: 0, max: 100, step: 10, marks: true, defaultValue: 30 },
    },
    {
        title: 'Fractional · min 0 · max 1 · step 0.1 · marks=true',
        props: { min: 0, max: 1, step: 0.1, marks: true, defaultValue: 0.4 },
    },
    {
        title: 'Negative range · min -5 · max 5 · step 1 · labelled',
        props: { min: -5, max: 5, step: 1, marks: labelledMarks(-5, 5), defaultValue: 0 },
    },
    {
        title: 'Sparse labels · min 0 · max 100 · step 5',
        props: {
            min: 0,
            max: 100,
            step: 5,
            marks: [
                { value: 0, label: '0' },
                { value: 50, label: '50' },
                { value: 100, label: '100' },
            ],
            defaultValue: 25,
        },
    },
    {
        title: 'Range (two thumbs) · min 0 · max 10 · step 1 · labelled',
        props: { min: 0, max: 10, step: 1, marks: labelledMarks(0, 10), defaultValue: [2, 7] },
    },
]

/**
 * Params matrix — several sliders, one per min/max/step/marks combination, each captioned with its
 * config. Use it to eyeball every marks/step behavior at once (auto-generated dots, out-of-range
 * filtering, fractional steps, negative ranges, sparse labels, range mode). Each slider is
 * independently draggable, so you can also see the fill/thumb react live.
 */
export const ParamsMatrix: Story = {
    render: () => (
        <div className='ui:flex ui:max-w-[640px] ui:flex-col ui:gap-10'>
            {PARAM_MATRIX.map((entry) => (
                <label key={entry.title} className='ui:flex ui:flex-col ui:gap-3 ui:text-sm ui:font-semibold ui:text-delta-800'>
                    {entry.title}
                    <StyledSlider dataTest={`slider-${entry.title}`} {...entry.props} />
                </label>
            ))}
        </div>
    ),
}

/**
 * Tests the range (two-thumb) slider with labels and buttons.
 * The increment button should move the upper thumb, and decrement the lower thumb.
 */
export const RangeWithLabelsAndButtons: Story = {
    args: {
        min: 0,
        max: 10,
        step: 1,
        defaultValue: [2, 7],
        fromLabel: 'Minimum',
        toLabel: 'Maximum',
        showButtons: true,
        marks: labelledMarks(0, 10),
    },
    render: (args) => (
        <label className='ui:flex ui:flex-col ui:gap-4 ui:font-semibold ui:text-base ui:text-delta-800'>
            Range Slider with Labels and Buttons
            <StyledSlider {...args} />
        </label>
    ),
}
