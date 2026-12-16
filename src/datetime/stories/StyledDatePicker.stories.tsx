import React, { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { RangePickerExample } from './components/RangePickerCompactExample'
import { SinglePickerExample } from './components/SinglePickerExample'
import { NestedRangePickerExample } from './components/NestedRangePickerExample.1'
import { DatePickerContainer } from './components/DatePickerContainer'
import { StyledDatePicker } from 'src/datetime/components/date-picker'

const meta = {
    title: 'Datetime/DatePicker',
    component: StyledDatePicker,
    tags: [],
    argTypes: {},
    args: {},
} satisfies Meta<typeof StyledDatePicker>

export default meta

export const DatePicker = () => {
    return (
        <div className='ui:flex ui:flex-col ui:gap-5'>
            <DatePickerContainer title={'Default Picker'} node={<SinglePickerExample />} />
            <DatePickerContainer title={'Range Picker Compact'} node={<RangePickerExample />} />
            <DatePickerContainer title={'Nested Range Picker'} node={<NestedRangePickerExample />} />
        </div>
    )
}

const KeyboardEntryExample = (): JSX.Element => {
    const [date, setDate] = useState<Date>()
    return (
        <StyledDatePicker
            dataTest='kbd-date'
            mode='single'
            selected={date}
            onSelect={setDate}
            onInputChange={setDate}
            label='Date'
            dateFormat='dd/MM/yyyy'
        />
    )
}

/**
 * Regression guard: typing a full date by keyboard must commit and survive re-render/blur. The mask
 * writes the input imperatively; if it desyncs React's value tracker, `onChange` never fires and the
 * typed date is lost on the next re-render (was cleared to '' on blur). See helpers/inputMask.ts.
 */
// axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
DatePicker.parameters = { a11y: { test: 'todo' } }

export const KeyboardEntry: StoryObj<typeof StyledDatePicker> = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <KeyboardEntryExample />,
    play: async ({ canvas, userEvent }) => {
        const input = canvas.getByTestId('kbd-date')
        await userEvent.click(input)
        await userEvent.type(input, '15062024')
        await expect(input).toHaveValue('15/06/2024')
        // Blur — the typed date must persist (not clear).
        await userEvent.tab()
        await expect(input).toHaveValue('15/06/2024')
    },
}

const ErrorExample = (): JSX.Element => {
    const [date, setDate] = useState<Date>()
    return (
        <StyledDatePicker
            dataTest='error-date'
            mode='single'
            selected={date}
            onSelect={setDate}
            onInputChange={setDate}
            label='Date'
            dateFormat='dd/MM/yyyy'
            error
            errorText='Required'
        />
    )
}

export const Error: StoryObj<typeof StyledDatePicker> = {
    render: () => <ErrorExample />,
}

/** ASMA-8561: error + focused = 1px error-500 border + 2px inset error-500 edge (3px, layout-neutral). */
export const ErrorFocused: StoryObj<typeof StyledDatePicker> = {
    render: () => <ErrorExample />,
    play: async ({ canvas }) => {
        const input = canvas.getByTestId('error-date')
        input.focus()

        await expect(input).toHaveFocus()
        await expect(input).toHaveAttribute('aria-invalid', 'true')
    },
}

const MonthSelectOpenExample = (): JSX.Element => (
    <StyledDatePicker
        dataTest='month-select-open'
        mode='single'
        selected={new Date(2026, 0, 15)}
        onSelect={() => undefined}
        onInputChange={() => undefined}
        label='Date'
        dateFormat='dd/MM/yyyy'
    />
)

/**
 * Date-picker header month select while its list is open (ASMA-9294 U7): the light-button open
 * look (hover fill + 1px open border from the textGray open tokens) and the chevron turned up.
 */
export const MonthSelectOpen: StoryObj<typeof StyledDatePicker> = {
    // Open-state label contrast is the accepted momentary allowance (pattern-open-state.md OPEN-4).
    parameters: { a11y: { context: { include: ['body'], exclude: ['[aria-expanded="true"]'] } } },
    render: () => <MonthSelectOpenExample />,
    play: async ({ canvasElement, userEvent }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('button', { name: 'Open calendar' }))
        const body = within(canvasElement.ownerDocument.body)
        const month = await body.findByTestId('StyledCalendarPickerSelectMonth')
        await userEvent.click(month)
        await waitFor(() => expect(body.queryByRole('listbox')).not.toBeNull())
        await expect(month).toHaveAttribute('aria-expanded', 'true')
    },
}
