import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { StyledPhoneField, type StyledPhoneFieldProps } from '../StyledPhoneField'

/**
 * A handful of countries is enough to exercise the picker; the real consumer passes
 * `listPhoneCountries()` from `asma-core-helpers/phone` (245 rows).
 */
const countries = [
    { iso2: 'NO', dialCode: '47', name: 'Norway' },
    { iso2: 'AU', dialCode: '61', name: 'Australia' },
    { iso2: 'AT', dialCode: '43', name: 'Austria' },
    { iso2: 'AZ', dialCode: '994', name: 'Azerbaijan' },
    { iso2: 'AL', dialCode: '355', name: 'Albania' },
    { iso2: 'DZ', dialCode: '213', name: 'Algeria' },
    { iso2: 'SE', dialCode: '46', name: 'Sweden' },
]

/**
 * Stand-in flag: a two-band swatch as a data URI, so the story needs no asset pipeline. Real
 * consumers pass `StyledCountryFlag` with a bundler-resolved URL.
 */
const renderFlag = (iso2: string): JSX.Element => (
    <img
        src={`data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3e%3crect width='24' height='8' fill='%23ba0c2f'/%3e%3crect y='8' width='24' height='8' fill='%23002664'/%3e%3c/svg%3e`}
        alt=''
        aria-hidden='true'
        data-country={iso2.toLowerCase()}
        width={24}
        height={16}
        className='ui:h-4 ui:w-6 ui:shrink-0 ui:rounded-xs'
    />
)

/** Stands in for `formatNationalAsYouType` so the story stays free of phone metadata. */
const groupInPairs = (nationalNumber: string): string => (nationalNumber.match(/\d{1,2}/g) ?? []).join(' ')

const meta: Meta<typeof StyledPhoneField> = {
    title: 'Inputs/Phone Field',
    component: StyledPhoneField,
    // The shared preview runs axe in 'todo' mode (report, never fail). A new interactive control
    // gets the stricter gate from the start: its roles and keyboard contract ship with it.
    parameters: { a11y: { test: 'error' } },
    args: {
        label: 'Phone',
        placeholder: 'Phone number',
        countries,
        selectCountryLabel: 'Select country code',
        searchPlaceholder: 'Search country or code',
        formatNationalNumber: groupInPairs,
    },
}

export default meta
type Story = StoryObj<typeof StyledPhoneField>

const Controlled = (args: StyledPhoneFieldProps): JSX.Element => {
    const [country, setCountry] = useState(args.country)
    const [value, setValue] = useState(args.value)

    return (
        <div className='ui:w-[360px]'>
            <StyledPhoneField
                {...args}
                country={country}
                onCountryChange={setCountry}
                value={value}
                onChange={setValue}
            />
        </div>
    )
}

export const Default: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '' },
    render: (args) => <Controlled {...args} />,
}

export const Filled: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '48012345' },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        // The stored value is bare digits; the field shows it grouped.
        await expect(canvas.getByRole('textbox')).toHaveValue('48 01 23 45')
    },
}

export const Error: Story = {
    args: {
        country: 'NO',
        dataTest: 'phone',
        value: '12345678',
        error: true,
        helperText: 'Enter a valid phone number',
    },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid phone number')
        // Figma reddens the number input only — the country is always valid, so its
        // trigger keeps a neutral border.
        await expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    },
}

/** ASMA-8561: the number box shows the 3px error-500 edge; the country-code box stays neutral (D-007). */
export const ErrorFocused: Story = {
    args: {
        country: 'NO',
        dataTest: 'phone',
        value: '12345678',
        error: true,
        helperText: 'Enter a valid phone number',
    },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const input = within(canvasElement).getByRole('textbox')
        input.focus()

        await expect(input).toHaveFocus()
        await expect(input).toHaveAttribute('aria-invalid', 'true')
    },
}

export const Disabled: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '48012345', disabled: true },
    render: (args) => <Controlled {...args} />,
}

export const ReadOnly: Story = {
    args: {
        country: 'NO',
        dataTest: 'phone',
        value: '48012345',
        readOnly: true,
        readOnlyText: '+47 48 01 23 45',
        // Real consumers pass `phoneTelHref(value)` from `asma-core-helpers/phone`.
        readOnlyHref: 'tel:+4748012345',
    },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await expect(canvas.queryByRole('textbox')).toBeNull()

        // Dialable, not just styled to look like a link.
        const link = canvas.getByRole('link', { name: '+47 48 01 23 45' })
        await expect(link).toHaveAttribute('href', 'tel:+4748012345')
    },
}

/** Without an href the number is plain text — the library never invents a `tel:` URI itself. */
export const ReadOnlyWithoutHref: Story = {
    args: {
        country: 'NO',
        dataTest: 'phone',
        value: '48012345',
        readOnly: true,
        readOnlyText: '+47 48 01 23 45',
    },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await expect(canvas.queryByRole('link')).toBeNull()
        await expect(canvas.getByText('+47 48 01 23 45')).toBeVisible()
    },
}

/** The Figma "Menu" variant — the picker open on desktop. */
export const CountryPickerOpen: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '' },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('combobox', { expanded: false }))

        // The popover is portalled, so query the document rather than the canvas.
        const listbox = await waitFor(() => within(document.body).getByRole('listbox'))
        await expect(within(listbox).getAllByRole('option').length).toBe(countries.length)
        await expect(within(listbox).getByRole('option', { selected: true })).toHaveTextContent('Norway')

        // Figma's desktop menu (node 8565:284950) holds rows only — typing happens in the trigger,
        // which is therefore the combobox. A search box inside the popover would be the old shape.
        const combobox = within(document.body).getByRole('combobox')
        await expect(canvas.getByTestId('phone-country-shell')).toContainElement(combobox)
        await expect(within(listbox).queryByRole('combobox')).toBeNull()
    },
}

export const SearchByNameOrCode: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '' },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('combobox', { expanded: false }))

        const body = within(document.body)
        const search = await waitFor(() => body.getByRole('combobox'))

        await userEvent.type(search, 'aust')
        await waitFor(async () => {
            await expect(body.getAllByRole('option')).toHaveLength(2)
        })

        await userEvent.clear(search)
        // Searching by dial code narrows the same list — "994" is Azerbaijan.
        await userEvent.type(search, '994')
        await waitFor(async () => {
            await expect(body.getAllByRole('option')).toHaveLength(1)
        })
        await expect(body.getByRole('option')).toHaveTextContent('Azerbaijan')
    },
}

export const KeyboardSelection: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '' },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const trigger = canvas.getByRole('combobox', { expanded: false })
        await userEvent.click(trigger)

        const body = within(document.body)
        await waitFor(() => body.getByRole('listbox'))

        await userEvent.keyboard('{ArrowDown}{Enter}')

        // Arrowing one row down from Norway lands on Australia and closes the picker.
        await waitFor(async () => {
            await expect(canvas.getByRole('combobox', { expanded: false })).toHaveTextContent('+61')
        })
    },
}

/**
 * Regression guard: the outline is absolutely positioned and carries the consumer's surface class,
 * so on a tinted panel — where that class paints `bg-white` — anything left at the default stacking
 * level vanishes behind it. The flag did exactly that, and only in this configuration, which is why
 * none of the stories above caught it.
 */
export const OnTintedPanelWithFlag: Story = {
    args: {
        country: 'NO',
        dataTest: 'phone',
        value: '48103252',
        size: 'small',
        fieldClassName: 'ui:bg-white',
        renderFlag,
    },
    render: (args) => (
        <div className='ui:rounded ui:bg-[#E8F6F6] ui:p-4'>
            <Controlled {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        // The flag sits in the trigger shell beside the calling-code control, not inside it.
        const shell = canvas.getByTestId('phone-country-shell')
        const flag = shell.querySelector('img[data-country="no"]')

        await expect(flag).not.toBeNull()
        // Painted above the outline overlay, not behind it.
        await expect(shell.querySelector('.ui\\:z-1')).toContainElement(flag as HTMLElement)
    },
}

/**
 * Regression guard: the flag and the chevron are the obvious places to aim for, so the whole
 * closed trigger has to open the picker — not just the calling-code slot. Making the code slot the
 * only button left the other two dead, and every story above still passed.
 */
export const OpensFromAnywhereOnTheTrigger: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '', renderFlag },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const body = within(document.body)
        const shell = canvas.getByTestId('phone-country-shell')

        for (const target of ['img[data-country]', 'svg']) {
            const el = shell.querySelector(target)
            await expect(el).not.toBeNull()

            await userEvent.click(el as Element)
            await waitFor(() => body.getByRole('listbox'))

            // Close again so the next target starts from the same state.
            await userEvent.keyboard('{Escape}')
            await waitFor(async () => {
                await expect(body.queryByRole('listbox')).toBeNull()
            })
        }
    },
}

/**
 * Regression guard: `StyledPopover` deliberately ignores presses inside its anchor, and the anchor
 * is the whole trigger — so without a toggle of its own the chevron could open the picker but never
 * close it. Also pins focus coming back, since the shell that anchors the popover is a plain div.
 */
export const ChevronClosesAndReturnsFocus: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '', renderFlag },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const body = within(document.body)

        await userEvent.click(canvas.getByTestId('phone-country'))
        await waitFor(() => body.getByRole('listbox'))

        await userEvent.click(canvas.getByTestId('phone-country-collapse'))
        await waitFor(async () => {
            await expect(body.queryByRole('listbox')).toBeNull()
        })

        await expect(canvas.getByTestId('phone-country')).toHaveFocus()
    },
}

/** The number input grows with its container but never past 200 px. */
export const NumberInputWidthIsCapped: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '48012345', renderFlag },
    // Rendered directly rather than through `Controlled`, whose 360 px box would leave the row no
    // room to stretch — the guard would then hold for the wrong reason. Inline width because an
    // arbitrary Tailwind value used only in a story is not guaranteed to be generated.
    render: (args) => (
        <div style={{ width: 900 }}>
            <StyledPhoneField {...args} onCountryChange={() => undefined} onChange={() => undefined} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        // Cap lives on the StyledInputField root (`max-w-[200px]`). The old `.inline-flex` lookup
        // broke when fullWidth fields switched to `display: flex` (inline style, not a class).
        const root = canvas.getByTestId('phone-number-shell').parentElement?.parentElement as HTMLElement
        const row = root.parentElement as HTMLElement

        // Assert the room exists FIRST — otherwise a narrow row would satisfy the cap for the
        // wrong reason and the guard would prove nothing.
        await expect(row.getBoundingClientRect().width).toBeGreaterThan(400)
        await expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(200)
    },
}

/**
 * The mobile sheet's search box clears through its own cross.
 *
 * The first mobile-branch story, and the gap it closes is why the cross shipped dead: every
 * other picker story runs at desktop width, where the trigger is the combobox and no
 * `StyledSearchField` is rendered at all.
 *
 * The defect it guards is silent by construction. `StyledSearchField` supplies its clear
 * adornment through `slotProps`, and this picker passes `slotProps` of its own for the combobox
 * ARIA; the rest-props spread used to replace that object wholesale, taking the wired cross, the
 * search icon and the input padding with it. What stayed visible was `StyledInputField`'s own
 * `allowClear` button, calling an `onClear` the search field keeps for itself and never forwards.
 * A cross was on screen throughout — it just did nothing.
 */
export const MobileSearchClears: Story = {
    args: { country: 'NO', dataTest: 'phone', value: '' },
    globals: { viewport: { value: 'mobile1', isRotated: false } },
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('combobox', { expanded: false }))

        // Assert the branch FIRST, and assert it on the sheet itself: below 744 px the picker is
        // a dialog holding a search box, above it a popover anchored to the trigger. Without this
        // the story would pass on the desktop branch and prove nothing about the sheet.
        const body = within(document.body)
        const dialog = await waitFor(() => body.getByRole('dialog'))
        const search = within(dialog).getByRole('combobox')

        // Let the sheet settle before typing. `StyledDialog` parks focus on its shell when it opens
        // and again a frame later, and the sheet moves focus to its shell when the viewport grows
        // (`useReleaseFieldOnKeyboardDismiss`), which the switch to the phone viewport can trigger.
        // On CI no key reached the search once (every row stayed: "expected 7 to be less than 7"),
        // most likely because one of these landed between the click and the keys; it has not
        // reproduced locally. Frame callbacks run in order, so once this one has run the dialog's has.
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        await userEvent.click(search)
        await userEvent.keyboard('22')
        // Says where the keys went if they miss again, instead of failing on the row count.
        const focusState = (): string => {
            const active = document.activeElement
            const viewport = window.visualViewport
            return `focus on <${active?.tagName.toLowerCase() ?? 'none'} data-testid="${active?.getAttribute('data-testid') ?? ''}">, inner ${window.innerWidth}x${window.innerHeight}, visual viewport height ${viewport?.height ?? 'n/a'}`
        }
        // A plain value check: jest-dom's `toHaveValue` drops the message.
        await expect((search as HTMLInputElement).value, focusState()).toBe('22')
        await waitFor(async () => {
            await expect(within(dialog).queryAllByRole('option').length).toBeLessThan(countries.length)
        })

        // Exactly one cross, and it is the search field's own wired adornment. The input's
        // `allowClear` button would be `phone-country-search-clear` and is what used to be here.
        await expect(within(dialog).queryByTestId('phone-country-search-clear')).toBeNull()
        await userEvent.click(within(dialog).getByTestId('styled-search-clear-icon'))

        await waitFor(async () => {
            await expect(search).toHaveValue('')
            await expect(within(dialog).getAllByRole('option')).toHaveLength(countries.length)
        })
    },
}
