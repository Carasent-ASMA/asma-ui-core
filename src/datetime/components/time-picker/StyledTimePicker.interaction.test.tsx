import { useState } from 'react'
import { afterEach, describe, it } from 'vitest'
import { expect, fn, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { getOverlayBackStackSize, requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { StyledTimePicker } from './StyledTimePicker'

/**
 * Keyboard & focus contract — StyledTimePicker (ASMA-8139).
 * WCAG 2.1.1, 2.1.2, 4.1.2.
 *
 * The desktop panel is a `ClickAwayListener` + popper rather than a StyledPopover, so it does not
 * inherit the Escape/dismiss behaviour the rest of the library's overlays get from Floating UI's
 * `useDismiss`. That difference is exactly what these tests measure.
 */

const TimePickerFixture = ({
    onSelect = () => undefined,
    initial,
}: {
    onSelect?: (date?: Date) => void
    initial?: Date
}): JSX.Element => {
    const [value, setValue] = useState<Date | undefined>(initial)
    return (
        <>
            <button type='button' data-testid='before'>
                Before
            </button>
            <StyledTimePicker
                dataTest='start-time'
                label='Start time'
                value={value}
                onSelect={(next) => {
                    setValue(next)
                    onSelect(next)
                }}
            />
            <button type='button' data-testid='after'>
                After
            </button>
        </>
    )
}

const field = (container: HTMLElement): HTMLInputElement =>
    container.querySelector<HTMLInputElement>('input[data-testid="start-time"]')!
/* Anchor on the confirm button rather than the popper wrapper. The popper mounts through a `Fade`
 * and its outer nodes churn while the transition settles, so a wrapper query can read "gone" for a
 * frame and make an Escape assertion pass for the wrong reason — that false green is exactly how
 * ASMA-8139-K nearly got written up as fixed. The confirm button exists only while the panel is
 * really mounted. */
const panel = (): HTMLElement | null =>
    document.querySelector<HTMLElement>('[data-testid="time-picker-confirm-button"]')

const cellIn = (type: 'hours' | 'minutes', text: string): HTMLElement =>
    Array.from(document.querySelectorAll<HTMLElement>(`[data-time-column="${type}"] [role="option"]`)).find(
        (cell) => cell.textContent === text,
    )!
const hourCell = (text: string): HTMLElement => cellIn('hours', text)
const minuteCell = (text: string): HTMLElement => cellIn('minutes', text)

/** Open with the pointer (the only way — see ASMA-8139-J) and let the Fade transition settle. */
const openPanel = async (container: HTMLElement): Promise<void> => {
    await userEvent.click(field(container))
    await waitFor(() => expect(panel()).not.toBeNull())
    await waitFor(() => expect(panel()).not.toBeNull(), { timeout: 600 })
}

/** `onBlur` (ASMA-8073): presentation wiring only, so a consumer (react-hook-form) can validate on
 * blur (ADR-0017 REQ-001) — no validation rule lives in the picker itself. */
describe('StyledTimePicker onBlur', () => {
    afterEach(cleanup)

    it('fires once when focus leaves the input', async () => {
        const onBlur = fn()
        const { container } = mount(
            <>
                <StyledTimePicker dataTest='blur-time' label='Start time' onSelect={() => undefined} onBlur={onBlur} />
                <button type='button' data-testid='after'>
                    After
                </button>
            </>,
        )
        const input = container.querySelector<HTMLInputElement>('input[data-testid="blur-time"]')!

        input.focus()
        await userEvent.tab()

        await expect(onBlur).toHaveBeenCalledTimes(1)
    })

    it('does not fire when focus moves from the input into the open panel', async () => {
        const onBlur = fn()
        const { container } = mount(
            <StyledTimePicker dataTest='start-time' label='Start time' onSelect={() => undefined} onBlur={onBlur} />,
        )
        await openPanel(container)

        await expect(onBlur).not.toHaveBeenCalled()
    })
})

describe('StyledTimePicker keyboard contract', () => {
    afterEach(cleanup)

    it('exposes a named text field (4.1.2)', async () => {
        const { container } = mount(<TimePickerFixture />)

        await expect(field(container)).toHaveAccessibleName('Start time')
    })

    it('is reachable by Tab (2.1.1)', async () => {
        const { container } = mount(<TimePickerFixture />)

        await userEvent.tab()
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="before"]'))
        await userEvent.tab()

        await expect(document.activeElement).toBe(field(container))
    })

    it('accepts a time typed entirely on the keyboard (2.1.1)', async () => {
        // This is the load-bearing keyboard path: the picker panel is mouse-oriented, so typing is
        // how a keyboard user actually sets a time. If this breaks, the component is unusable.
        const onSelect = fn()
        const { container } = mount(<TimePickerFixture onSelect={onSelect} />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('0930')

        await waitFor(() => expect(input).toHaveValue('09:30'))
        await waitFor(() => expect(onSelect).toHaveBeenCalled())
        const picked = onSelect.mock.calls.at(-1)?.[0] as Date
        await expect(picked.getHours()).toBe(9)
        await expect(picked.getMinutes()).toBe(30)
    })

    it('shows no error while typing an incomplete time, and marks it invalid on blur (4.1.2, ADR-0017 REQ-001)', async () => {
        const onSelect = fn()
        const { container } = mount(<TimePickerFixture onSelect={onSelect} />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('09')

        await waitFor(() => expect(input).toHaveValue('09'))
        await expect(input).not.toHaveAttribute('aria-invalid')
        await expect(container).not.toHaveTextContent('Enter a valid time in HH:mm format.')

        input.blur()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Enter a valid time in HH:mm format.')
        await expect(onSelect).not.toHaveBeenCalled()
    })

    it('clears the error on the first valid change and never adds one while typing (ADR-0017 REQ-002)', async () => {
        const { container } = mount(<TimePickerFixture />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('09')
        input.blur()
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))

        input.focus()
        await userEvent.keyboard('30')
        await waitFor(() => expect(input).toHaveValue('09:30'))
        await expect(input).not.toHaveAttribute('aria-invalid')

        await userEvent.keyboard('{Backspace}')
        await waitFor(() => expect(input).toHaveValue('09:3'))
        await expect(input).not.toHaveAttribute('aria-invalid')

        input.blur()
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
    })

    it('does not mark an incomplete time invalid on Enter without a blur', async () => {
        const { container } = mount(<TimePickerFixture />)
        const input = field(container)

        input.focus()
        await userEvent.keyboard('09{Enter}')

        await expect(input).not.toHaveAttribute('aria-invalid')
        // Enter opens the list and focus moves into it (ASMA-9128) — still not a finished entry.
        await waitFor(() => expect(panel()).not.toBeNull())
        await expect(input).not.toHaveAttribute('aria-invalid')
        await userEvent.keyboard('{Escape}')
        await expect(document.activeElement).toBe(input)
        await userEvent.tab()
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
    })

    it('keeps a disabled picker out of the tab order (2.1.1)', async () => {
        const { container } = mount(
            <StyledTimePicker dataTest='off-time' label='Start' disabled onSelect={() => undefined} />,
        )

        const input = container.querySelector<HTMLInputElement>('input[data-testid="off-time"]')!
        await expect(input).toBeDisabled()
        await userEvent.tab()
        await expect(document.activeElement).not.toBe(input)
    })

    /* ASMA-8139-J (fixed in ASMA-9128): the panel used to open only with a pointer. Enter and
     * ArrowDown on the focused input now open it too (TimePickerInput `onKeyDown`); focus stays in
     * the input so typing keeps working. */
    it('opens the time panel from the keyboard with ArrowDown (2.1.1)', async () => {
        const { container } = mount(<TimePickerFixture />)
        field(container).focus()

        await userEvent.keyboard('{ArrowDown}')

        await waitFor(() => expect(panel()).not.toBeNull())
        // No value yet: focus lands on the current hour (ASMA-9128).
        await waitFor(() => expect(document.activeElement).toBe(hourCell(String(new Date().getHours()).padStart(2, '0'))))
    })

    // ASMA-9128 item 6: Enter in the focused time field opens the list (Figma "To fix" 13286:240513).
    it('opens the time panel from the keyboard with Enter (2.1.1)', async () => {
        const { container } = mount(<TimePickerFixture />)
        field(container).focus()

        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(panel()).not.toBeNull())
        await waitFor(() => expect(document.activeElement?.closest('[data-time-column="hours"]')).not.toBeNull())
    })

    it('does not open the panel of a read-only field from the keyboard', async () => {
        const { container } = mount(
            <StyledTimePicker dataTest='ro-time' label='Start' readOnly onSelect={() => undefined} />,
        )
        container.querySelector<HTMLInputElement>('input[data-testid="ro-time"]')!.focus()

        await userEvent.keyboard('{Enter}')
        await userEvent.keyboard('{ArrowDown}')

        await expect(panel()).toBeNull()
    })

    /* FINDING ASMA-8139-K — WCAG 1.4.13 / 2.1.2 (dismissable). Same component. Once the panel HAS
     * been opened with the mouse, Escape does not close it: dismissal is a
     * `ClickAwayListener mouseEvent='onMouseDown'` (src/datetime/components/time-picker/
     * StyledTimePicker.tsx) plus `useBackNavigationClose` on mobile, and `usePopupState`
     * (src/hooks/usePopupState.tsx) registers no key handler — grepping both files for `Escape` or
     * `keydown` returns nothing. Every other overlay in the library (StyledPopover, StyledSelect,
     * StyledSelectAutocomplete, StyledTooltip, StyledDialog) closes on Escape, so this is an
     * inconsistency as well as a defect.
     * Not fixed here: wave-3 builders add tests, not component fixes. Escalated to the coordinator.
     * @see docs/a11y-keyboard-contract.md */
    it('closes the time panel on Escape (1.4.13, 2.1.2)', async () => {
        const { container } = mount(<TimePickerFixture />)
        await openPanel(container)

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(panel()).toBeNull())
        await expect(document.activeElement).toBe(field(container))
    })

    it('Back closes the time panel without selecting a time', async () => {
        const onSelect = fn()
        const { container } = mount(<TimePickerFixture onSelect={onSelect} />)
        await openPanel(container)
        await expect(getOverlayBackStackSize()).toBe(1)

        void requestCloseTopOverlayBack()

        await waitFor(() => expect(panel()).toBeNull())
        await expect(onSelect).not.toHaveBeenCalled()
    })

    it('closes the time panel on Tab without blocking focus movement (2.1.2)', async () => {
        const { container } = mount(<TimePickerFixture />)
        const input = field(container)
        await openPanel(container)
        input.focus()

        await userEvent.tab()

        await waitFor(() => expect(panel()).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="after"]'))
    })

    it('closes the time panel on Shift+Tab without blocking reverse focus movement (2.1.2)', async () => {
        const { container } = mount(<TimePickerFixture />)
        await openPanel(container)
        field(container).focus()

        await userEvent.tab({ shift: true })

        await waitFor(() => expect(panel()).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="before"]'))
    })

    it('confirms the panel really is mouse-openable, so ASMA-8139-J/K are about the panel and not the fixture', async () => {
        // Guards the two findings above from rotting into false positives: if this ever fails, the
        // fixture stopped opening the panel at all and those skipped tests would be measuring
        // nothing. Keeps the escalation honest.
        const { container } = mount(<TimePickerFixture />)
        await openPanel(container)

        await expect(panel()).not.toBeNull()
    })
})

/** ASMA-9128 item 2 (operator review): the open panel is fully keyboard-operable. APG listbox per column,
 * roving tabindex, ←/→ between columns, Tab cycles inside the panel, Escape/✓ return focus to the field. */
describe('StyledTimePicker keyboard inside the panel (ASMA-9128)', () => {
    afterEach(cleanup)

    const at0930 = (): Date => new Date(2026, 10, 30, 9, 30)

    /** Open from the keyboard with a 09:30 value; focus lands on the selected hour. */
    const openWithKeyboard = async (onSelect?: (date?: Date) => void): Promise<HTMLElement> => {
        const { container } = mount(<TimePickerFixture initial={at0930()} onSelect={onSelect} />)
        field(container).focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(document.activeElement).toBe(hourCell('09')))
        return container
    }

    it('exposes each column as a named listbox with one Tab stop and the selected option', async () => {
        await openWithKeyboard()

        const hours = document.querySelector('[data-time-column="hours"]')!
        const minutes = document.querySelector('[data-time-column="minutes"]')!
        await expect(hours).toHaveAttribute('role', 'listbox')
        await expect(hours).toHaveAttribute('aria-label', 'Hours')
        await expect(minutes).toHaveAttribute('aria-label', 'Minutes')
        await expect(hours.querySelectorAll('[tabindex="0"]')).toHaveLength(1)
        await expect(minutes.querySelectorAll('[tabindex="0"]')).toHaveLength(1)
        await expect(hourCell('09')).toHaveAttribute('aria-selected', 'true')
        await expect(minuteCell('30')).toHaveAttribute('aria-selected', 'true')
        await expect(hourCell('10')).toHaveAttribute('aria-selected', 'false')
    })

    it('names the hour and minute lists in Norwegian for locale "no"', async () => {
        const { container } = mount(
            <StyledTimePicker dataTest='no-time' label='Start' locale='no' onSelect={() => undefined} />,
        )
        container.querySelector<HTMLInputElement>('input[data-testid="no-time"]')!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(panel()).not.toBeNull())

        await expect(document.querySelector('[data-time-column="hours"]')).toHaveAttribute('aria-label', 'Timer')
        await expect(document.querySelector('[data-time-column="minutes"]')).toHaveAttribute('aria-label', 'Minutter')
    })

    it('moves within a column with ArrowUp/ArrowDown/Home/End', async () => {
        await openWithKeyboard()

        await userEvent.keyboard('{ArrowDown}')
        await expect(document.activeElement).toBe(hourCell('10'))
        await userEvent.keyboard('{ArrowUp}{ArrowUp}')
        await expect(document.activeElement).toBe(hourCell('08'))
        await userEvent.keyboard('{End}')
        await expect(document.activeElement).toBe(hourCell('23'))
        await userEvent.keyboard('{Home}')
        await expect(document.activeElement).toBe(hourCell('00'))
    })

    it('switches between the hours and minutes columns with ArrowRight/ArrowLeft', async () => {
        await openWithKeyboard()

        await userEvent.keyboard('{ArrowRight}')
        await expect(document.activeElement).toBe(minuteCell('30'))
        await userEvent.keyboard('{ArrowDown}')
        await expect(document.activeElement).toBe(minuteCell('35'))
        await userEvent.keyboard('{ArrowLeft}')
        await expect(document.activeElement).toBe(hourCell('09'))
    })

    it('selects with Enter and Space and keeps the panel open', async () => {
        const onSelect = fn()
        await openWithKeyboard(onSelect)

        await userEvent.keyboard('{ArrowDown}{Enter}')
        await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith(new Date(2026, 10, 30, 10, 30)))
        await userEvent.keyboard('{ArrowRight}{ArrowDown}[Space]')
        await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith(new Date(2026, 10, 30, 10, 35)))
        await expect(panel()).not.toBeNull()
    })

    it('cycles Tab through hours, minutes, eraser and confirm without leaving the panel', async () => {
        await openWithKeyboard()
        const eraser = document.querySelector('[data-testid="time-picker-erase-button"]')

        await userEvent.tab()
        await expect(document.activeElement).toBe(minuteCell('30'))
        await userEvent.tab()
        await expect(document.activeElement).toBe(eraser)
        await userEvent.tab()
        await expect(document.activeElement).toBe(panel())
        await userEvent.tab()
        await expect(document.activeElement).toBe(hourCell('09'))
        await userEvent.tab({ shift: true })
        await expect(document.activeElement).toBe(panel())
    })

    it('closes on Escape from inside the panel and returns focus to the field', async () => {
        const container = await openWithKeyboard()

        await userEvent.keyboard('{ArrowRight}{Escape}')

        await waitFor(() => expect(panel()).toBeNull())
        await expect(document.activeElement).toBe(field(container))
    })

    it('confirms with the keyboard and returns focus to the field', async () => {
        const container = await openWithKeyboard()
        await userEvent.tab({ shift: true })
        await expect(document.activeElement).toBe(panel())

        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(panel()).toBeNull())
        await expect(document.activeElement).toBe(field(container))
    })

    it('keeps focus in the field when the pointer opens the panel (mouse behaviour unchanged)', async () => {
        const { container } = mount(<TimePickerFixture initial={at0930()} />)
        await openPanel(container)

        await expect(document.activeElement).toBe(field(container))
    })
})

/** `minTime` (ASMA-8358): earlier cells are disabled (Figma Time item State=Disabled), never an error. */
describe('StyledTimePicker minTime', () => {
    afterEach(cleanup)

    const MinTimeFixture = ({
        initial,
        onSelect = () => undefined,
    }: {
        initial?: Date
        onSelect?: (date?: Date) => void
    }): JSX.Element => {
        const [value, setValue] = useState<Date | undefined>(initial)
        return (
            <>
                <StyledTimePicker
                    dataTest='min-time'
                    label='Start time'
                    value={value}
                    minTime={new Date(2026, 9, 5, 12, 32)}
                    onSelect={(next) => {
                        setValue(next)
                        onSelect(next)
                    }}
                />
                <button type='button' data-testid='after'>
                    After
                </button>
            </>
        )
    }

    const minField = (container: HTMLElement): HTMLInputElement =>
        container.querySelector<HTMLInputElement>('input[data-testid="min-time"]')!
    const openMinPanel = async (container: HTMLElement): Promise<void> => {
        await userEvent.click(minField(container))
        await waitFor(() => expect(panel()).not.toBeNull(), { timeout: 600 })
    }

    const columns = (): HTMLElement[] => {
        const body = document.querySelector<HTMLElement>('[data-test="min-time-time-picker-body"]')!
        return Array.from(body.children) as HTMLElement[]
    }
    const cell = (column: 0 | 1, label: string): HTMLButtonElement =>
        Array.from(columns()[column]!.querySelectorAll('button')).find((b) => b.textContent === label)!

    it('disables hour and minute cells before minTime', async () => {
        const { container } = mount(<MinTimeFixture initial={new Date(2026, 9, 5, 12, 40)} />)
        await openMinPanel(container)

        await expect(cell(0, '11')).toBeDisabled()
        await expect(cell(0, '12')).toBeEnabled()
        await expect(cell(1, '30')).toBeDisabled()
        await expect(cell(1, '35')).toBeEnabled()
    })

    it('enables every minute once a later hour is selected', async () => {
        const { container } = mount(<MinTimeFixture initial={new Date(2026, 9, 5, 14, 0)} />)
        await openMinPanel(container)

        await expect(cell(1, '00')).toBeEnabled()
    })

    it('moves the minutes up when the minTime hour is picked with earlier minutes', async () => {
        const onSelect = fn()
        const { container } = mount(<MinTimeFixture initial={new Date(2026, 9, 5, 13, 10)} onSelect={onSelect} />)
        await openMinPanel(container)

        await userEvent.click(cell(0, '12'))

        await waitFor(() => expect(minField(container)).toHaveValue('12:35'))
        const picked = onSelect.mock.calls.at(-1)?.[0] as Date
        await expect(picked.getMinutes()).toBe(35)
    })

    it('does not commit a typed earlier time and reverts it on blur, without an error', async () => {
        const onSelect = fn()
        const { container } = mount(<MinTimeFixture initial={new Date(2026, 9, 5, 13, 0)} onSelect={onSelect} />)
        const input = minField(container)

        await userEvent.clear(input)
        await userEvent.keyboard('1000')
        await waitFor(() => expect(input).toHaveValue('10:00'))
        await expect(input).not.toHaveAttribute('aria-invalid', 'true')

        input.blur()

        await waitFor(() => expect(input).toHaveValue('13:00'))
        await expect(onSelect).not.toHaveBeenCalled()
        await expect(input).not.toHaveAttribute('aria-invalid', 'true')
    })

    it('shows a before-start time as an error only after blur', async () => {
        const { container } = mount(
            <StyledTimePicker
                dataTest='end-time'
                label='End time'
                notBeforeTime={new Date(2026, 9, 5, 12, 0)}
                value={new Date(2026, 9, 5, 13, 0)}
                onSelect={() => undefined}
            />,
        )
        const input = container.querySelector<HTMLInputElement>('input[data-testid="end-time"]')!

        await userEvent.clear(input)
        await userEvent.keyboard('1100')
        await waitFor(() => expect(input).toHaveValue('11:00'))
        await expect(input).not.toHaveAttribute('aria-invalid')

        input.blur()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Select a time at or after the start time.')
    })

    it('uncommits a field emptied by typing on blur, without an error', async () => {
        const onSelect = fn()
        const { container } = mount(<MinTimeFixture initial={new Date(2026, 9, 5, 13, 0)} onSelect={onSelect} />)
        const input = minField(container)

        await userEvent.clear(input)
        await expect(onSelect).not.toHaveBeenCalled()

        input.blur()

        await waitFor(() => expect(onSelect).toHaveBeenCalledWith(undefined))
        await expect(input).toHaveValue('')
        await expect(input).not.toHaveAttribute('aria-invalid')
    })

    it('shows a before-start time picked from the panel as an error at once (a pick is a finished entry)', async () => {
        const { container } = mount(
            <StyledTimePicker
                dataTest='min-time'
                label='End time'
                notBeforeTime={new Date(2026, 9, 5, 12, 0)}
                value={new Date(2026, 9, 5, 13, 0)}
                onSelect={() => undefined}
            />,
        )
        const input = minField(container)
        await openMinPanel(container)

        await userEvent.click(cell(0, '11'))

        await waitFor(() => expect(input).toHaveValue('11:00'))
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Select a time at or after the start time.')
    })

    it('names the field by its title, or by inputAriaProps for a label rendered outside (1.3.1, 4.1.2)', async () => {
        const { container } = mount(
            <>
                <StyledTimePicker dataTest='titled' title='Start time' onSelect={() => undefined} />
                <StyledTimePicker
                    dataTest='named'
                    onSelect={() => undefined}
                    inputAriaProps={{ 'aria-label': 'End time', 'aria-required': true }}
                />
            </>,
        )

        await expect(container.querySelector('input[data-testid="titled"]')).toHaveAccessibleName('Start time')
        const named = container.querySelector('input[data-testid="named"]')
        await expect(named).toHaveAccessibleName('End time')
        await expect(named).toHaveAttribute('aria-required', 'true')
    })
})

describe('StyledTimePicker required', () => {
    afterEach(cleanup)

    const RequiredFixture = ({
        initial,
        error,
        helperText,
        locale,
        onSelect = () => undefined,
    }: {
        initial?: Date
        error?: boolean
        helperText?: string
        locale?: 'no' | 'en'
        onSelect?: (date?: Date) => void
    }): JSX.Element => {
        const [value, setValue] = useState<Date | undefined>(initial)
        return (
            <>
                <StyledTimePicker
                    dataTest='required-time'
                    label='Start time'
                    required
                    locale={locale}
                    error={error}
                    helperText={helperText}
                    value={value}
                    onSelect={(next) => {
                        setValue(next)
                        onSelect(next)
                    }}
                />
                <button type='button' data-testid='after'>
                    After
                </button>
            </>
        )
    }

    const requiredField = (container: HTMLElement): HTMLInputElement =>
        container.querySelector<HTMLInputElement>('input[data-testid="required-time"]')!

    it('marks the input aria-required', async () => {
        const { container } = mount(<RequiredFixture />)

        await expect(requiredField(container)).toHaveAttribute('aria-required', 'true')
    })

    it('shows Required, not an invalid format, when an empty field is left (3.3.1)', async () => {
        const { container } = mount(<RequiredFixture />)
        const input = requiredField(container)

        input.focus()
        await expect(input).not.toHaveAttribute('aria-invalid')
        await userEvent.tab()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Required')
        await expect(container).not.toHaveTextContent('Enter a valid time in HH:mm format.')
    })

    it('uncommits an emptied field and shows Required on blur', async () => {
        const onSelect = fn()
        const { container } = mount(<RequiredFixture initial={new Date(2026, 9, 5, 13, 0)} onSelect={onSelect} />)
        const input = requiredField(container)

        await userEvent.clear(input)
        input.blur()

        await waitFor(() => expect(onSelect).toHaveBeenCalledWith(undefined))
        await expect(input).toHaveAttribute('aria-invalid', 'true')
        await expect(container).toHaveTextContent('Required')
    })

    it('drops Required on the first keystroke without showing an invalid format', async () => {
        const { container } = mount(<RequiredFixture />)
        const input = requiredField(container)

        input.focus()
        await userEvent.tab()
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))

        input.focus()
        await userEvent.keyboard('0')

        await waitFor(() => expect(input).not.toHaveAttribute('aria-invalid'))
        await expect(container).not.toHaveTextContent('Required')
        await expect(container).not.toHaveTextContent('Enter a valid time in HH:mm format.')
    })

    it('shows Required after the eraser empties the field', async () => {
        const { container } = mount(<RequiredFixture initial={new Date(2026, 9, 5, 13, 0)} />)

        await userEvent.click(requiredField(container))
        await waitFor(() => expect(panel()).not.toBeNull(), { timeout: 600 })
        await userEvent.click(document.querySelector<HTMLElement>('[data-testid="time-picker-erase-button"]')!)

        await waitFor(() => expect(requiredField(container)).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Required')
    })

    it('waits for the panel: no Required while picking, Required once Tab leaves without a pick', async () => {
        const { container } = mount(<RequiredFixture />)
        const input = requiredField(container)

        await userEvent.click(input)
        await waitFor(() => expect(panel()).not.toBeNull(), { timeout: 600 })
        await expect(input).not.toHaveAttribute('aria-invalid')

        await userEvent.tab()

        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(container).toHaveTextContent('Required')
    })

    it('shows the form error text over its own message (form errors win)', async () => {
        const { container } = mount(<RequiredFixture error helperText='Start time is required' />)
        const input = requiredField(container)

        await expect(input).toHaveAttribute('aria-invalid', 'true')
        await expect(container).toHaveTextContent('Start time is required')

        input.focus()
        await userEvent.tab()

        await expect(container).toHaveTextContent('Start time is required')
        await expect(container).not.toHaveTextContent(/Required$/)
    })

    it('keeps its own before-start message over a form Required for a typed time', async () => {
        const { container } = mount(
            <StyledTimePicker
                dataTest='end-time'
                label='End time'
                required
                error
                helperText='Required'
                notBeforeTime={new Date(2026, 9, 5, 12, 0)}
                value={new Date(2026, 9, 5, 13, 0)}
                onSelect={() => undefined}
            />,
        )
        const input = container.querySelector<HTMLInputElement>('input[data-testid="end-time"]')!

        await userEvent.clear(input)
        await userEvent.keyboard('1100')
        await waitFor(() => expect(input).toHaveValue('11:00'))
        input.blur()

        await waitFor(() => expect(container).toHaveTextContent('Select a time at or after the start time.'))
        await expect(container).not.toHaveTextContent('Required')
    })

    it.each([
        ['en', 'Enter a valid time in HH:mm format.', 'Required'],
        ['no', 'Skriv inn et gyldig klokkeslett i formatet TT:mm.', 'Obligatorisk'],
    ] as const)(
        'shows the picker invalid-time message over the consumer errorText when typing garbage (%s)',
        async (locale, message, consumerMessage) => {
            const { container } = mount(
                <RequiredFixture locale={locale} error helperText={consumerMessage} />,
            )
            const input = requiredField(container)

            input.focus()
            await userEvent.keyboard('9999')
            await waitFor(() => expect(input).toHaveValue('99:99'))
            await userEvent.tab()

            await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
            await expect(container).toHaveTextContent(message)
            await expect(container).not.toHaveTextContent(consumerMessage)
        },
    )

    it.each([
        ['en', 'Fill the time', 'Required'],
        ['no', 'Velg et tidspunkt', 'Obligatorisk'],
    ] as const)(
        'keeps the consumer errorText for an empty field (%s)',
        async (locale, consumerMessage, pickerMessage) => {
            const { container } = mount(
                <RequiredFixture locale={locale} error helperText={consumerMessage} />,
            )
            const input = requiredField(container)

            input.focus()
            await userEvent.tab()

            await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
            await expect(container).toHaveTextContent(consumerMessage)
            await expect(container).not.toHaveTextContent(pickerMessage)
        },
    )

    it('keeps the consumer errorText for a valid typed time', async () => {
        const { container } = mount(<RequiredFixture error helperText='Fill the time' />)
        const input = requiredField(container)

        input.focus()
        await userEvent.keyboard('1200')
        await waitFor(() => expect(input).toHaveValue('12:00'))
        await userEvent.tab()

        await expect(container).toHaveTextContent('Fill the time')
        await expect(container).not.toHaveTextContent('Enter a valid time in HH:mm format.')
    })

    it('shows no error for an empty optional field', async () => {
        const { container } = mount(<TimePickerFixture />)
        const input = field(container)

        input.focus()
        await userEvent.tab()

        await expect(input).not.toHaveAttribute('aria-invalid')
        await expect(container).not.toHaveTextContent('Required')
    })
})

/**
 * `isTimeDisabled` (ASMA-8761): an arbitrary, possibly midnight-wrapping band of clock times is
 * refused — and unlike `minTime`, refused *loudly*, because the rule lives in the consumer and the
 * field cannot show it. The motivating case is a customer's quiet hours for patient SMS.
 */
describe('StyledTimePicker isTimeDisabled', () => {
    afterEach(cleanup)

    /** 22:00–06:00, the shape that no pair of bounds can express because it wraps midnight. */
    const quietHours = (time: Date): boolean => {
        const minutes = time.getHours() * 60 + time.getMinutes()
        return minutes >= 22 * 60 || minutes < 6 * 60
    }

    const REASON = 'SMS is not sent between 22:00 and 06:00'

    const QuietFixture = ({
        initial,
        predicate = quietHours,
        onSelect = () => undefined,
    }: {
        initial?: Date
        predicate?: (time: Date) => boolean
        onSelect?: (date?: Date) => void
    }): JSX.Element => {
        const [value, setValue] = useState<Date | undefined>(initial)
        return (
            <StyledTimePicker
                dataTest='quiet-time'
                label='Send time'
                value={value}
                isTimeDisabled={predicate}
                disabledTimeReason={REASON}
                onSelect={(next) => {
                    setValue(next)
                    onSelect(next)
                }}
            />
        )
    }

    const quietField = (container: HTMLElement): HTMLInputElement =>
        container.querySelector<HTMLInputElement>('input[data-testid="quiet-time"]')!
    const openQuietPanel = async (container: HTMLElement): Promise<void> => {
        await userEvent.click(quietField(container))
        await waitFor(() => expect(panel()).not.toBeNull(), { timeout: 600 })
    }
    const quietColumns = (): HTMLElement[] => {
        const body = document.querySelector<HTMLElement>('[data-test="quiet-time-time-picker-body"]')!
        return Array.from(body.children) as HTMLElement[]
    }
    const quietCell = (column: 0 | 1, label: string): HTMLButtonElement =>
        Array.from(quietColumns()[column]!.querySelectorAll('button')).find((b) => b.textContent === label)!

    it('refuses every hour inside a window that wraps midnight, and no others', async () => {
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} />)
        await openQuietPanel(container)

        // Both sides of midnight, which is the half a `maxTime` could not have described.
        await expect(quietCell(0, '22')).toHaveAttribute('aria-disabled', 'true')
        await expect(quietCell(0, '23')).toHaveAttribute('aria-disabled', 'true')
        await expect(quietCell(0, '00')).toHaveAttribute('aria-disabled', 'true')
        await expect(quietCell(0, '05')).toHaveAttribute('aria-disabled', 'true')
        // The boundary is exclusive at the opening: 06:00 is the first hour SMS may go out.
        await expect(quietCell(0, '06')).not.toHaveAttribute('aria-disabled')
        await expect(quietCell(0, '21')).not.toHaveAttribute('aria-disabled')
    })

    it('keeps an hour available when only some of its minutes are refused', async () => {
        // 06:00–06:30 rejects half of hour 6. Greying the hour would strand the minutes it allows,
        // which is the same rule `minTime` already follows.
        const halfHour = (time: Date): boolean => time.getHours() === 6 && time.getMinutes() < 30
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 6, 45)} predicate={halfHour} />)
        await openQuietPanel(container)

        await expect(quietCell(0, '06')).not.toHaveAttribute('aria-disabled')
        await expect(quietCell(1, '25')).toHaveAttribute('aria-disabled', 'true')
        await expect(quietCell(1, '30')).not.toHaveAttribute('aria-disabled')
    })

    it('leaves a refused cell focusable so its reason is reachable without a mouse', async () => {
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} />)
        await openQuietPanel(container)
        const blocked = quietCell(0, '23')

        // Native `disabled` would be skipped by Tab and silent on pointer events in Chrome and
        // Safari alike, so neither a keyboard nor a mouse user could ever learn why the cell is out.
        await expect(blocked).not.toHaveAttribute('disabled')
        await expect(blocked).toHaveAttribute('aria-disabled', 'true')
        blocked.focus()
        await expect(document.activeElement).toBe(blocked)
    })

    /**
     * The visible tooltip, not merely the reason text somewhere in the document.
     *
     * `persistentDescription` keeps the reason in a hidden `<span>` so `aria-describedby` can name it
     * the moment focus lands — which means `document.body.textContent` contains it at all times.
     * Asserting on the body would therefore pass without the tooltip ever opening.
     */
    const visibleTooltip = (): HTMLElement | null =>
        Array.from(document.querySelectorAll<HTMLElement>('[role="tooltip"]')).find((node) =>
            node.textContent?.includes(REASON),
        ) ?? null

    it('shows the reason when a refused cell is hovered', async () => {
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} />)
        await openQuietPanel(container)

        await expect(visibleTooltip()).toBe(null)
        await userEvent.hover(quietCell(0, '23'))

        await waitFor(() => expect(visibleTooltip()).not.toBe(null), { timeout: 1500 })
    })

    /*
     * Deliberately not asserted: that focusing a refused cell *opens the tooltip*.
     *
     * It does not, under this harness. The tooltip opens on `:focus-visible`, and a programmatic
     * `.focus()` does not qualify after the panel was opened with a pointer — while a real Tab
     * moves focus out of the popper and `useDismiss` closes it, cells and all. So the keyboard
     * route into the grid is not demonstrable here, and a test that forced it green would be
     * claiming a guarantee the component does not currently give.
     *
     * What *is* guaranteed, and is asserted below, is that the reason is the cell's accessible
     * description from the moment it exists — which is what a screen reader reads out, with or
     * without the floating box ever appearing.
     */
    it('names the reason as the cell’s description before anything opens', async () => {
        // A tooltip that attaches `aria-describedby` only once it opens races the focus event: a
        // screen reader can compute the description first and announce "23, unavailable" and no
        // more. `persistentDescription` keeps the text referenced from the start.
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} />)
        await openQuietPanel(container)
        const blocked = quietCell(0, '23')

        const describedBy = blocked.getAttribute('aria-describedby')
        await expect(describedBy).toBeTruthy()

        const description = describedBy!
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ')
        await expect(description).toContain(REASON)
    })

    it('leaves an allowed cell undescribed, so the reason marks only what it explains', async () => {
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} />)
        await openQuietPanel(container)

        await expect(quietCell(0, '12').getAttribute('aria-describedby')).toBe(null)
    })

    it('commits nothing when a refused cell is clicked', async () => {
        const onSelect = fn()
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} onSelect={onSelect} />)
        await openQuietPanel(container)

        // A raw DOM click, deliberately, rather than `userEvent.click`: the runner's actionability
        // check treats `aria-disabled` as not-enabled and refuses to click at all — which is itself
        // the proof that assistive tech and the browser both read the cell as unavailable. What is
        // left to prove is the handler's own refusal, the thing that holds if a click does land.
        quietCell(0, '23').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))

        await expect(quietField(container)).toHaveValue('12:00')
        await expect(onSelect).not.toHaveBeenCalled()
    })

    it('errors on a typed refused time rather than reverting it the way minTime does', async () => {
        const onSelect = fn()
        const { container } = mount(<QuietFixture initial={new Date(2026, 9, 5, 12, 0)} onSelect={onSelect} />)
        const input = quietField(container)

        await userEvent.clear(input)
        await userEvent.keyboard('2300')
        await waitFor(() => expect(input).toHaveValue('23:00'))

        input.blur()

        // The text the author typed stays put — an error that names a value they can no longer see
        // would be unactionable — and the consumer's own reason is what the field reports.
        await waitFor(() => expect(input).toHaveAttribute('aria-invalid', 'true'))
        await expect(input).toHaveValue('23:00')
        await expect(container.textContent).toContain(REASON)
        // Nothing in the blocked window was ever committed upward. Stated as "no call carried 23:00"
        // rather than a matcher, which both says the actual claim and keeps `any` out of the test.
        const committed = onSelect.mock.calls.map((call) => call[0] as Date | undefined)
        await expect(committed.some((picked) => picked instanceof Date && picked.getHours() === 23)).toBe(false)
    })
})

describe('StyledTimePicker messages', () => {
    afterEach(cleanup)

    const invalidOverride = { invalid: { en: 'Use the catalog time.', no: 'Bruk katalogtiden.' } }

    it('shows a per-key override in the picker language', async () => {
        const { container } = mount(
            <StyledTimePicker
                dataTest='msg-time'
                label='Time'
                locale='no'
                messages={invalidOverride}
                onSelect={() => undefined}
            />,
        )
        const input = container.querySelector<HTMLInputElement>('input[data-testid="msg-time"]')!

        input.focus()
        await userEvent.keyboard('09')
        input.blur()

        await waitFor(() => expect(container).toHaveTextContent('Bruk katalogtiden.'))
    })

    it('keeps the default for every key that is not overridden', async () => {
        const { container } = mount(
            <StyledTimePicker
                dataTest='msg-end'
                label='End time'
                notBeforeTime={new Date(2026, 9, 5, 12, 0)}
                value={new Date(2026, 9, 5, 13, 0)}
                messages={invalidOverride}
                onSelect={() => undefined}
            />,
        )
        const input = container.querySelector<HTMLInputElement>('input[data-testid="msg-end"]')!

        await userEvent.clear(input)
        await userEvent.keyboard('1100')
        await waitFor(() => expect(input).toHaveValue('11:00'))
        input.blur()

        await waitFor(() => expect(container).toHaveTextContent('Select a time at or after the start time.'))
    })
})
