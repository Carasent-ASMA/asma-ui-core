import { useEffect, useState } from 'react'
import { afterEach, describe, it } from 'vitest'
import { expect, fn, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount, tabbableWithin } from 'src/test-utils/renderInteraction'
import { getOverlayBackStackSize, requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { nb } from 'date-fns/locale'
import { StyledDatePicker } from './StyledDatePicker'
import { useDatePickerValidation } from './hooks/useDatePickerValidation'
import type { IDatePickerSingle } from './types'

/**
 * Keyboard & focus contract — StyledDatePicker (ASMA-8139).
 * WCAG 2.1.1, 2.1.2, 2.4.3, 4.1.2.
 *
 * The typed-entry path is the one that matters most here: the field is driven by an imperative
 * input mask, so keyboard entry is genuinely custom code rather than a plain controlled input, and
 * it is the ONLY way a keyboard user can set a date if the calendar itself is hard to operate.
 */

const DatePickerFixture = ({
    onPick = () => undefined,
    initial,
    required,
}: {
    onPick?: (date?: Date) => void
    initial?: Date
    required?: boolean
}): JSX.Element => {
    const [date, setDate] = useState<Date | undefined>(initial)
    return (
        <>
            <StyledDatePicker
                dataTest='kbd-date'
                mode='single'
                required={required}
                selected={date}
                onSelect={setDate}
                onInputChange={(next) => {
                    setDate(next)
                    onPick(next)
                }}
                label='Date'
            />
            <button type='button' data-testid='after'>
                After
            </button>
        </>
    )
}

const field = (container: HTMLElement): HTMLInputElement =>
    container.querySelector<HTMLInputElement>('input[data-testid="kbd-date"]')!
/* The datetime StyledButton emits `data-test`, not the `data-testid` the rest of ui-core uses, so
 * query the trigger the way a user finds it — by its accessible name. */
const calendarButton = (container: HTMLElement): HTMLButtonElement =>
    container.querySelector<HTMLButtonElement>('button[aria-label="Open calendar"]')!
const calendar = (): HTMLElement | null => document.querySelector<HTMLElement>('.rdp, [role="grid"], table')
// The whole calendar panel: month and year menus, the day grid and the footer buttons.
const picker = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-test="calendar-picker"]')

describe('StyledDatePicker keyboard contract', () => {
    afterEach(cleanup)

    it('exposes a named text field (4.1.2)', async () => {
        const { container } = mount(<DatePickerFixture />)

        await expect(field(container)).toHaveAccessibleName('Date')
        await expect(calendarButton(container)).toHaveAccessibleName('Open calendar')
    })

    it('is reachable by Tab: field first, then the calendar button (2.4.3)', async () => {
        const { container } = mount(<DatePickerFixture />)

        await userEvent.tab()
        await expect(document.activeElement).toBe(field(container))

        await userEvent.tab()
        await expect(document.activeElement).toBe(calendarButton(container))
    })

    it('shows the slash mask and the slash format hint on an empty editable field (ASMA-9129)', async () => {
        const { container } = mount(<DatePickerFixture />)
        const input = field(container)

        await expect(input).toHaveAttribute('placeholder', '  /  /    ')
        await expect(container).toHaveTextContent('DD/MM/YYYY')
    })

    it('shows the Norwegian slash format hint', async () => {
        const { container } = mount(
            <StyledDatePicker dataTest='nb-date' mode='single' label='Dato' locale={nb} onSelect={() => undefined} />,
        )

        await expect(container).toHaveTextContent('DD/MM/ÅÅÅÅ')
    })

    it('normalises a typed dot date to the slash mask and commits it (ASMA-9129)', async () => {
        const onPick = fn()
        const { container } = mount(<DatePickerFixture onPick={onPick} />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('26.02.2026')
        await waitFor(() => expect(input).toHaveValue('26/02/2026'))
        await userEvent.tab()

        await waitFor(() => expect(onPick).toHaveBeenCalled())
        const parsed = onPick.mock.calls.at(-1)?.[0] as Date
        await expect(parsed.getFullYear()).toBe(2026)
        await expect(parsed.getMonth()).toBe(1)
        await expect(parsed.getDate()).toBe(26)
    })

    it('writes a day picked in the calendar in the slash format (ASMA-9129)', async () => {
        const { container } = mount(<DatePickerFixture initial={new Date(2024, 5, 15)} />)
        const input = field(container)

        await expect(input).toHaveValue('15/06/2024')
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(picker()?.contains(document.activeElement)).toBe(true))
        await userEvent.keyboard('{ArrowRight}{Enter}')

        await waitFor(() => expect(input).toHaveValue('16/06/2024'))
    })

    it('parses a fully typed date and commits it on blur (2.1.1)', async () => {
        const onPick = fn()
        const { container } = mount(<DatePickerFixture onPick={onPick} />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('15062024')
        await waitFor(() => expect(input).toHaveValue('15/06/2024'))

        await userEvent.tab()

        // The typed value must survive blur + re-render (the mask writes imperatively, so a
        // desynced React value tracker silently clears it — the ASMA-7773 class of bug).
        await waitFor(() => expect(input).toHaveValue('15/06/2024'))
        await waitFor(() => expect(onPick).toHaveBeenCalled())
        const parsed = onPick.mock.calls.at(-1)?.[0] as Date
        await expect(parsed.getFullYear()).toBe(2024)
        await expect(parsed.getMonth()).toBe(5)
        await expect(parsed.getDate()).toBe(15)
    })

    it('reports an incomplete date as invalid rather than guessing (3.3.1, 4.1.2)', async () => {
        const { container } = mount(<DatePickerFixture />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('1506')
        await userEvent.tab()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
    })

    it('clears back to empty when the typed date is deleted (2.1.1)', async () => {
        const onPick = fn()
        const { container } = mount(<DatePickerFixture onPick={onPick} />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('15062024')
        await waitFor(() => expect(input).toHaveValue('15/06/2024'))
        await userEvent.tab()
        await waitFor(() => expect(onPick).toHaveBeenCalled())

        input.focus()
        await userEvent.keyboard(
            '{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}',
        )
        await userEvent.tab()

        await waitFor(() => expect(onPick).toHaveBeenLastCalledWith(undefined))
    })

    it('reports an emptied required date as empty and keeps showing Required (3.3.1)', async () => {
        const onPick = fn()
        const { container } = mount(<DatePickerFixture onPick={onPick} initial={new Date(2024, 5, 15)} required />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard(
            '{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}',
        )
        await userEvent.tab()

        await waitFor(() => expect(onPick).toHaveBeenLastCalledWith(undefined))
        await expect(input).toHaveAttribute('aria-invalid', 'true')
        await expect(container).toHaveTextContent('Required')
    })

    it('opens the calendar from the calendar button by keyboard (2.1.1)', async () => {
        const { container } = mount(<DatePickerFixture />)
        calendarButton(container).focus()

        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(calendar()).not.toBeNull())
    })

    // ASMA-9128: a host re-render (the calendar app's event dialog re-renders on mousedown) must not remount the
    // month/year dropdowns — a remount replaced the trigger mid-click, so a mouse click never opened the list.
    it('keeps the month and year dropdowns mounted across a parent re-render', async () => {
        const Ticking = (): JSX.Element => {
            const [tick, setTick] = useState(0)
            useEffect(() => {
                const id = setInterval(() => setTick((t) => t + 1), 30)
                return () => clearInterval(id)
            }, [])
            return (
                <div data-tick={tick}>
                    <DatePickerFixture />
                </div>
            )
        }
        const { container } = mount(<Ticking />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(calendar()).not.toBeNull())
        const month = document.querySelector('[data-testid="StyledCalendarPickerSelectMonth"]')

        await new Promise((resolve) => setTimeout(resolve, 200))

        await expect(month?.isConnected).toBe(true)
        await expect(document.querySelector('[data-testid="StyledCalendarPickerSelectMonth"]')).toBe(month)
    })

    // ASMA-9128 item 3: the opening button reads as expanded (and so takes the open look, ASMA-9294).
    it('marks the calendar button as an expanded dialog trigger while the calendar is open (4.1.2)', async () => {
        const { container } = mount(<DatePickerFixture />)
        const button = calendarButton(container)
        await expect(button).toHaveAttribute('aria-haspopup', 'dialog')
        await expect(button).toHaveAttribute('aria-expanded', 'false')
        button.focus()

        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(calendar()).not.toBeNull())
        await expect(button).toHaveAttribute('aria-expanded', 'true')
        await expect(document.querySelector('[role="dialog"][aria-label="Choose date"]')).not.toBeNull()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(calendar()).toBeNull())
        await expect(button).toHaveAttribute('aria-expanded', 'false')
    })

    it('closes the calendar on Escape — no keyboard trap (2.1.2, 1.4.13)', async () => {
        const { container } = mount(<DatePickerFixture />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(calendar()).not.toBeNull())

        await userEvent.keyboard('{Escape}')

        await waitFor(() => expect(calendar()).toBeNull())
        await expect(document.activeElement).toBe(calendarButton(container))
    })

    it('Back closes the calendar without selecting a date', async () => {
        const onPick = fn()
        const { container } = mount(<DatePickerFixture onPick={onPick} />)
        await userEvent.click(calendarButton(container))
        await waitFor(() => expect(calendar()).not.toBeNull())
        await expect(getOverlayBackStackSize()).toBe(1)

        void requestCloseTopOverlayBack()

        await waitFor(() => expect(calendar()).toBeNull())
        await expect(field(container)).toHaveValue('')
        await expect(onPick).not.toHaveBeenCalled()
    })

    it('keeps legacy browser Back closing while the host adapter is absent', async () => {
        const sharedWindow = window.rawWindow ?? window
        const shell = sharedWindow.__ASMA__SHELL__
        sharedWindow.__ASMA__SHELL__ = undefined
        try {
            const { container } = mount(<DatePickerFixture />)
            await userEvent.click(calendarButton(container))
            await waitFor(() => expect(calendar()).not.toBeNull())
            await waitFor(() =>
                expect((sharedWindow.history.state as Record<string, unknown>)['__asmaPickerBack']).toEqual(
                    expect.any(String),
                ),
            )

            sharedWindow.history.back()

            await waitFor(() => expect(calendar()).toBeNull())
        } finally {
            sharedWindow.__ASMA__SHELL__ = shell
        }
    })

    it('moves focus onto the selected day when the calendar opens (2.1.1, 2.4.3)', async () => {
        const { container } = mount(<DatePickerFixture initial={new Date(2024, 5, 15)} />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(picker()?.contains(document.activeElement)).toBe(true))
        await expect(document.activeElement).toHaveTextContent(/^15$/)

        // The arrow keys now move between days without first hunting for the grid.
        await userEvent.keyboard('{ArrowRight}')
        await waitFor(() => expect(document.activeElement).toHaveTextContent(/^16$/))
    })

    it('moves focus onto today when the calendar opens with no date (2.4.3)', async () => {
        const { container } = mount(<DatePickerFixture />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(picker()?.contains(document.activeElement)).toBe(true))
        await expect(document.activeElement).toHaveTextContent(new RegExp(`^${new Date().getDate()}$`))
    })

    it('closes the calendar on Tab past its last control without blocking focus movement (2.1.2)', async () => {
        const { container } = mount(<DatePickerFixture />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(picker()?.contains(document.activeElement)).toBe(true))

        tabbableWithin(picker()!).at(-1)!.focus()
        await userEvent.tab()

        await waitFor(() => expect(calendar()).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="after"]'))
    })

    it('closes the calendar on Shift+Tab before its first control without blocking reverse focus movement (2.1.2)', async () => {
        const { container } = mount(<DatePickerFixture />)
        calendarButton(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(picker()?.contains(document.activeElement)).toBe(true))

        tabbableWithin(picker()!)[0]!.focus()
        await userEvent.tab({ shift: true })

        await waitFor(() => expect(calendar()).toBeNull())
        await expect(document.activeElement).toBe(field(container))
    })

    /**
     * ASMA-8236. Figma node 38285-181679 specifies the trigger as 156 input + 4 gap + 40 button =
     * 200px. Measured rather than asserted against the style attribute: the button's width comes
     * from its padding + borders, so only a real layout box catches it growing past 40.
     */
    it('lays the trigger out to the Figma 200px spec (156 + 4 + 40)', async () => {
        const { container } = mount(<DatePickerFixture />)
        const button = calendarButton(container)
        const inputSegment = button.parentElement!.firstElementChild as HTMLElement

        const segment = inputSegment.getBoundingClientRect()
        const calendar = button.getBoundingClientRect()

        await expect({
            segment: segment.width,
            gap: calendar.left - segment.right,
            button: calendar.width,
            total: calendar.right - segment.left,
        }).toEqual({ segment: 156, gap: 4, button: 40, total: 200 })
    })

    it('takes a read-only picker out of the calendar path but keeps it announced (4.1.2)', async () => {
        const { container } = mount(
            <StyledDatePicker dataTest='ro-date' mode='single' readOnly label='Date' onSelect={() => undefined} />,
        )

        // Read-only keeps the value announced to AT but offers no calendar trigger to focus.
        await expect(container.querySelector('input')).toHaveAttribute('readonly')
        await expect(container.querySelector('button[aria-label="Open calendar"]')).toBeNull()
    })

    it('keeps the editable date in slashes and every read-only date in dots (ASMA-9129)', async () => {
        const date = new Date(2026, 1, 26)
        const { container } = mount(
            <>
                <StyledDatePicker dataTest='editable' mode='single' selected={date} onSelect={() => undefined} />
                <StyledDatePicker dataTest='read-only' mode='single' selected={date} onSelect={() => undefined} readOnly />
                <StyledDatePicker
                    dataTest='read-only-value'
                    mode='single'
                    title='Start date'
                    selected={date}
                    onSelect={() => undefined}
                    readOnlyReason='Set from the plan'
                />
                <StyledDatePicker
                    dataTest='range-read-only'
                    mode='range'
                    selected={{ from: date, to: new Date(2026, 1, 27) }}
                    onSelect={() => undefined}
                    readOnly
                />
            </>,
        )
        const value = (testId: string): string =>
            container.querySelector<HTMLInputElement>(`input[data-testid="${testId}"]`)!.value

        await expect(value('editable')).toBe('26/02/2026')
        await expect(value('read-only')).toBe('26.02.2026')
        await expect(value('read-only-value')).toBe('26.02.2026')
        await expect(value('styled-date-picker-input-range-from')).toBe('26.02.2026')
        await expect(value('styled-date-picker-input-range-to')).toBe('27.02.2026')
    })

    it('names the field by its title, or by inputAriaProps when given (1.3.1, 4.1.2)', async () => {
        const { container } = mount(
            <>
                <StyledDatePicker dataTest='titled' mode='single' selected={undefined} onSelect={() => undefined} title='Start date*' />
                <StyledDatePicker
                    dataTest='named'
                    mode='single'
                    selected={undefined}
                    onSelect={() => undefined}
                    title='End date*'
                    inputAriaProps={{ 'aria-label': 'End date', 'aria-required': true }}
                />
            </>,
        )

        await expect(container.querySelector('input[data-testid="titled"]')).toHaveAccessibleName('Start date*')
        const named = container.querySelector('input[data-testid="named"]')
        await expect(named).toHaveAccessibleName('End date')
        await expect(named).toHaveAttribute('aria-required', 'true')
    })
})

describe('StyledDatePicker messages', () => {
    afterEach(cleanup)

    const MessagesFixture = ({
        messages,
        locale,
        required,
        disabledDays,
        disallowPast,
        disallowFuture,
    }: Pick<
        IDatePickerSingle,
        'messages' | 'locale' | 'required' | 'disabledDays' | 'disallowPast' | 'disallowFuture'
    >): JSX.Element => {
        const [date, setDate] = useState<Date>()
        const [, setRenders] = useState(0)
        return (
            <>
                <StyledDatePicker
                    dataTest='msg-date'
                    mode='single'
                    label='Date'
                    selected={date}
                    onSelect={setDate}
                    onInputChange={setDate}
                    locale={locale}
                    required={required}
                    disabledDays={disabledDays}
                    disallowPast={disallowPast}
                    disallowFuture={disallowFuture}
                    messages={messages && { ...messages }}
                />
                <button type='button' data-testid='rerender' onClick={() => setRenders((n) => n + 1)}>
                    Rerender
                </button>
            </>
        )
    }

    const typeAndLeave = async (container: HTMLElement, digits: string): Promise<HTMLInputElement> => {
        const input = container.querySelector<HTMLInputElement>('input[data-testid="msg-date"]')!
        input.focus()
        await userEvent.keyboard(digits)
        await userEvent.tab()
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        return input
    }

    it('shows the Figma copy by default', async () => {
        const { container } = mount(<MessagesFixture />)

        await typeAndLeave(container, '32012024')

        await expect(container).toHaveTextContent('Enter a valid day.')
    })

    it('asks for the slash format when the typed value is incomplete (ASMA-9129)', async () => {
        const { container } = mount(<MessagesFixture />)

        await typeAndLeave(container, '2602')

        await expect(container).toHaveTextContent('Enter a valid date in DD/MM/YYYY format.')
    })

    it('asks for the slash format in Norwegian with the designer wording', async () => {
        const { container } = mount(<MessagesFixture locale={nb} />)

        await typeAndLeave(container, '2602')

        await expect(container).toHaveTextContent('Oppgi en gyldig dato i formatet DD/MM/ÅÅÅÅ.')
    })

    it('asks for another date in Norwegian when the date is unavailable', async () => {
        const { container } = mount(<MessagesFixture locale={nb} disabledDays={new Date(2024, 5, 15)} />)

        await typeAndLeave(container, '15062024')

        await expect(container).toHaveTextContent('Velg en annen dato.')
    })

    it('asks for today or a later date when past dates are not allowed', async () => {
        const { container } = mount(<MessagesFixture disallowPast />)

        await typeAndLeave(container, '01012000')

        await expect(container).toHaveTextContent('Select today or a future date.')
    })

    it('asks for today or an earlier date when future dates are not allowed', async () => {
        const { container } = mount(<MessagesFixture disallowFuture />)

        await typeAndLeave(container, '01012099')

        await expect(container).toHaveTextContent('Select today or an earlier date.')
    })

    it('keeps the unavailable-date message for a disabled day that is also in the past', async () => {
        const { container } = mount(<MessagesFixture disallowFuture disabledDays={new Date(2000, 0, 1)} />)

        await typeAndLeave(container, '01012000')

        await expect(container).toHaveTextContent('Select another date.')
    })

    const formatOverride = { invalidFormat: { en: 'Use the catalog format.', no: 'Bruk katalogformatet.' } }

    it('shows a per-key override', async () => {
        const { container } = mount(<MessagesFixture messages={formatOverride} />)

        await typeAndLeave(container, '1506')

        await expect(container).toHaveTextContent('Use the catalog format.')
    })

    it('keeps the default for every key that is not overridden', async () => {
        const { container } = mount(<MessagesFixture messages={formatOverride} />)

        await typeAndLeave(container, '32062024')

        await expect(container).toHaveTextContent('Enter a valid day.')
    })

    it('uses the Norwegian override with a Norwegian locale', async () => {
        const messages = { required: { en: 'Fill in the date.', no: 'Fyll inn datoen.' } }
        const { container } = mount(<MessagesFixture messages={messages} locale={nb} required />)
        const input = container.querySelector<HTMLInputElement>('input[data-testid="msg-date"]')!

        input.focus()
        await userEvent.tab()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Fyll inn datoen.')
    })

    it('keeps a typed-date error when the parent re-renders with a new messages object', async () => {
        const { container } = mount(<MessagesFixture messages={{}} />)
        const input = await typeAndLeave(container, '1506')

        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="rerender"]')!)

        await expect(input).toHaveAttribute('aria-invalid', 'true')
        await expect(container).toHaveTextContent('Enter a valid date in DD/MM/YYYY format.')
    })
})

describe('StyledDatePicker consumer errorText precedence', () => {
    afterEach(cleanup)

    const PrecedenceFixture = ({
        locale,
        error,
        errorText,
        required = true,
    }: {
        locale?: typeof nb
        error?: boolean
        errorText?: string
        required?: boolean
    }): JSX.Element => {
        const [date, setDate] = useState<Date>()
        return (
            <StyledDatePicker
                dataTest='precedence-date'
                mode='single'
                label='Date'
                selected={date}
                onSelect={setDate}
                onInputChange={setDate}
                locale={locale}
                required={required}
                error={error}
                errorText={errorText}
            />
        )
    }

    const precedenceField = (container: HTMLElement): HTMLInputElement =>
        container.querySelector<HTMLInputElement>('input[data-testid="precedence-date"]')!

    const typeAndLeave = async (container: HTMLElement, digits: string): Promise<HTMLInputElement> => {
        const field = precedenceField(container)
        field.focus()
        await userEvent.keyboard(digits)
        await userEvent.tab()
        await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
        return field
    }

    it.each([
        ['2602', 'Enter a valid date in DD/MM/YYYY format.'],
        ['99102024', 'Enter a valid day.'],
        ['15992024', 'Enter a valid month.'],
        ['15101899', 'Enter a year between 1900 and 2100.'],
        ['31042024', 'Enter a valid date.'],
    ])('shows the picker message for typed "%s" over the consumer errorText', async (digits, message) => {
        const { container } = mount(<PrecedenceFixture error errorText='Required' />)

        await typeAndLeave(container, digits)

        await expect(container).toHaveTextContent(message)
        await expect(container).not.toHaveTextContent('Required')
    })

    it('shows the picker Norwegian format message over the consumer errorText', async () => {
        const { container } = mount(<PrecedenceFixture locale={nb} error errorText='Obligatorisk' />)

        await typeAndLeave(container, '2602')

        await expect(container).toHaveTextContent('Oppgi en gyldig dato i formatet DD/MM/ÅÅÅÅ.')
        await expect(container).not.toHaveTextContent('Obligatorisk')
    })

    it('shows the picker Norwegian day message over the consumer errorText', async () => {
        const { container } = mount(<PrecedenceFixture locale={nb} error errorText='Obligatorisk' />)

        await typeAndLeave(container, '99102024')

        await expect(container).toHaveTextContent('Skriv inn en gyldig dag.')
        await expect(container).not.toHaveTextContent('Obligatorisk')
    })

    it('keeps the consumer errorText for an empty field in English', async () => {
        const { container } = mount(<PrecedenceFixture error errorText='Fill the date' />)
        const field = precedenceField(container)

        await expect(container).toHaveTextContent('Fill the date')
        field.focus()
        await userEvent.tab()

        await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Fill the date')
        await expect(container).not.toHaveTextContent('Required')
    })

    it('keeps the consumer errorText for an empty field in Norwegian', async () => {
        const { container } = mount(<PrecedenceFixture locale={nb} error errorText='Velg en dato' />)
        const field = precedenceField(container)

        field.focus()
        await userEvent.tab()

        await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Velg en dato')
        await expect(container).not.toHaveTextContent('Obligatorisk')
    })

    it('shows no picker validation message for a valid typed date', async () => {
        const { container } = mount(<PrecedenceFixture error={false} />)
        const field = precedenceField(container)

        field.focus()
        await userEvent.keyboard('15062024')
        await waitFor(() => expect(field).toHaveValue('15/06/2024'))
        await userEvent.tab()

        await expect(field).not.toHaveAttribute('aria-invalid')
        await expect(container).not.toHaveTextContent('Enter a valid')
        await expect(container).not.toHaveTextContent('Required')
    })

    it('keeps the consumer errorText for a valid typed date', async () => {
        const { container } = mount(<PrecedenceFixture error errorText='Fill the date' />)
        const field = precedenceField(container)

        field.focus()
        await userEvent.keyboard('15062024')
        await waitFor(() => expect(field).toHaveValue('15/06/2024'))
        await userEvent.tab()

        await expect(container).toHaveTextContent('Fill the date')
        await expect(container).not.toHaveTextContent('Enter a valid')
    })

    it('applies the precedence independently to each range input', async () => {
        const { container } = mount(
            <StyledDatePicker
                dataTest='range-precedence'
                mode='range'
                errorFrom
                errorTo
                errorTextFrom='Required from'
                errorTextTo='Required to'
                selected={undefined}
                onSelect={() => undefined}
                onInputChange={() => undefined}
            />,
        )
        const alerts = (): (string | null)[] =>
            [...container.querySelectorAll('[role="alert"]')].map((el) => el.textContent?.trim() ?? null)

        await expect(alerts()).toEqual(['Required from', 'Required to'])

        const from = container.querySelector<HTMLInputElement>('input[data-testid="styled-date-picker-input-range-from"]')!
        from.focus()
        await userEvent.keyboard('99102024')
        await userEvent.tab()
        await waitFor(() => expect(from).toHaveAttribute('aria-invalid', 'true'))
        await waitFor(() => expect(alerts()).toEqual(['Enter a valid day.', 'Required to']))

        const to = container.querySelector<HTMLInputElement>('input[data-testid="styled-date-picker-input-range-to"]')!
        to.focus()
        await userEvent.keyboard('31042024')
        await userEvent.tab()
        await waitFor(() => expect(to).toHaveAttribute('aria-invalid', 'true'))
        await waitFor(() => expect(alerts()).toEqual(['Enter a valid day.', 'Enter a valid date.']))
    })
})

describe('date picker format validation', () => {
    afterEach(cleanup)

    const ValidationProbe = ({ value, onResult }: { value: string; onResult: (invalid: boolean) => void }): JSX.Element => {
        const { handleValidation } = useDatePickerValidation()
        return (
            <button type='button' onClick={() => onResult(handleValidation({ value }))}>
                Validate
            </button>
        )
    }

    it('keeps accepting a dot-separated date when validated directly (ASMA-9129)', async () => {
        let invalid: boolean | undefined
        const { container } = mount(<ValidationProbe value='26.02.2026' onResult={(result) => (invalid = result)} />)

        await userEvent.click(container.querySelector('button')!)

        await expect(invalid).toBe(false)
    })
})
