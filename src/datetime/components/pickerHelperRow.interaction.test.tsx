import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledInputField } from 'src/components/inputs/input-field/StyledInputField'
import { StyledDatePicker } from './date-picker/StyledDatePicker'
import { StyledTimePicker } from './time-picker/StyledTimePicker'

/**
 * ASMA-8073 (replaces ASMA-8667's one-line rule). A date or time picker helper row may still run to
 * the right into free room, but a message that does not fit wraps onto more lines inside that width;
 * the row grows and pushes content below it down. No ellipsis, nowrap or overflow clipping.
 */

const LONG_ERROR = 'End time must be later than the start time'
const ONE_LINE = 24

const input = (container: HTMLElement, testId: string): HTMLInputElement =>
    container.querySelector<HTMLInputElement>(`input[data-testid="${testId}"]`)!

const helperRow = (container: HTMLElement, testId: string): HTMLElement => {
    const id = input(container, testId).getAttribute('aria-describedby')!.split(' ')[0]!
    return document.getElementById(id)!
}

const messageElement = (row: HTMLElement, text: string): HTMLElement => {
    const matches = [...row.querySelectorAll<HTMLElement>('span')].filter((el) => el.textContent?.trim() === text)
    return matches[matches.length - 1]!
}

const expectReadableWithoutCutoff = async (row: HTMLElement, text: string): Promise<void> => {
    const message = messageElement(row, text)
    const style = getComputedStyle(message)

    await expect(style.textOverflow).not.toBe('ellipsis')
    await expect(style.whiteSpace).not.toBe('nowrap')
    await expect(style.overflowX).not.toBe('hidden')
    await expect(style.overflowY).not.toBe('hidden')
    await expect(message.scrollWidth).toBeLessThanOrEqual(message.clientWidth + 1)
}

const noop = (): void => undefined

describe('date and time picker helper row', () => {
    afterEach(cleanup)

    it('keeps a time error on one line, using the free room to the right of the field, when it fits', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', gap: 16, width: 600 }}>
                <StyledTimePicker dataTest='alone' label='End time' error helperText={LONG_ERROR} onSelect={noop} />
            </div>,
        )
        const row = helperRow(container, 'alone')

        await waitFor(() => expect(row.getBoundingClientRect().width).toBeGreaterThan(128))
        await expect(row.getBoundingClientRect().height).toBeLessThanOrEqual(ONE_LINE)
        await expectReadableWithoutCutoff(row, LONG_ERROR)
    })

    it('stops a time error short of the next field and wraps it onto more lines instead of cutting it off', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', gap: 16, width: 600 }}>
                <StyledTimePicker dataTest='start' label='Start time' error helperText={LONG_ERROR} onSelect={noop} />
                <StyledTimePicker dataTest='end' label='End time' onSelect={noop} />
            </div>,
        )
        const row = helperRow(container, 'start')
        const next = input(container, 'end').getBoundingClientRect()

        await waitFor(() => expect(row.getBoundingClientRect().height).toBeGreaterThan(ONE_LINE))
        await expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(next.left)
        await expectReadableWithoutCutoff(row, LONG_ERROR)
    })

    it('runs a date error under the calendar button on one line when it fits', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', width: 600 }}>
                <StyledDatePicker
                    dataTest='date'
                    mode='single'
                    selected={undefined}
                    label='Start date'
                    error
                    errorText={LONG_ERROR}
                    onSelect={noop}
                />
            </div>,
        )
        const row = helperRow(container, 'date')

        await waitFor(() => expect(row.getBoundingClientRect().width).toBeGreaterThan(200))
        await expect(row.getBoundingClientRect().height).toBeLessThanOrEqual(ONE_LINE)
        await expectReadableWithoutCutoff(row, LONG_ERROR)
    })

    it('wraps a date error when the room to its right is limited by the next field', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', gap: 16, width: 360 }}>
                <StyledDatePicker
                    dataTest='narrow-date'
                    mode='single'
                    selected={undefined}
                    label='Start date'
                    error
                    errorText={LONG_ERROR}
                    onSelect={noop}
                />
                <div style={{ width: 120, height: 80, flexShrink: 0 }} />
            </div>,
        )
        const row = helperRow(container, 'narrow-date')

        await waitFor(() => expect(row.getBoundingClientRect().height).toBeGreaterThan(ONE_LINE))
        await expectReadableWithoutCutoff(row, LONG_ERROR)
    })

    it('reserves the date helper row, so an error does not move the layout', async () => {
        const picker = (error: boolean): JSX.Element => (
            <div style={{ width: 600 }}>
                <StyledDatePicker
                    dataTest='reserved'
                    mode='single'
                    selected={undefined}
                    label='Start date'
                    hideDefaultHelperText
                    reserveHelperText
                    error={error}
                    errorText={error ? 'Required' : undefined}
                    onSelect={noop}
                />
            </div>
        )
        const { container, rerender } = mount(picker(false))
        const before = container.getBoundingClientRect().height

        await expect(helperRow(container, 'reserved')).toBeTruthy()

        rerender(picker(true))

        await waitFor(() => expect(container).toHaveTextContent('Required'))
        await expect(container.getBoundingClientRect().height).toBe(before)
    })

    it('wraps a long plain-field message inside the field and pushes the content below down', async () => {
        const field = (message: string): JSX.Element => (
            <div style={{ width: 160 }}>
                <StyledInputField dataTest='plain' label='Plain' error helperText={message} />
                <button type='button' data-testid='below'>
                    Below
                </button>
            </div>
        )
        const { container, rerender } = mount(field('Required'))
        const row = helperRow(container, 'plain')
        const below = container.querySelector<HTMLElement>('[data-testid="below"]')!
        const before = below.getBoundingClientRect().top

        await expect(row.getBoundingClientRect().width).toBeLessThanOrEqual(160)

        rerender(field(LONG_ERROR))

        await waitFor(() => expect(row.getBoundingClientRect().height).toBeGreaterThan(ONE_LINE))
        await expect(below.getBoundingClientRect().top).toBeGreaterThan(before)
        await expect(below.getBoundingClientRect().top).toBeGreaterThanOrEqual(row.getBoundingClientRect().bottom - 1)
        await expectReadableWithoutCutoff(row, LONG_ERROR)
    })

    it('leaves a plain field measured against its own parent', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', width: 600 }}>
                <div style={{ width: 160 }}>
                    <StyledInputField dataTest='plain' label='Plain' error helperText={LONG_ERROR} />
                </div>
            </div>,
        )
        const row = helperRow(container, 'plain')

        await expect(row.getBoundingClientRect().width).toBeLessThanOrEqual(160)
    })
})
