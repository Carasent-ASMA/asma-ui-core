import { useState, type KeyboardEvent } from 'react'
import { getHours, getMinutes, set } from 'date-fns'
import clsx from 'clsx'
import type { StyledTimePickerProps } from '../types'
import styles from '../StyledTimePicker.module.scss'
import { clampToMinTime, isHourDisabled, isMinuteDisabled } from '../helpers/minTime'
import { isHourRejected, isMinuteRejected } from '../helpers/disabledTime'
import { StyledTooltip } from 'src/components/data-display/tooltip'
import { pressedStateHandlers } from 'src/helpers/pressedState'
export type TimePickerColumnProps = Omit<
    StyledTimePickerProps,
    'placeholder' | 'disabled' | 'inputClassName' | 'dataTest'
> & {
    type: 'hours' | 'minutes'
}

export const TimePickerColumn: React.FC<TimePickerColumnProps> = ({
    type,
    value,
    onSelect,
    minTime,
    isTimeDisabled,
    disabledTimeReason,
    locale,
}) => {
    const now = new Date()
    const isHours = type === 'hours'
    // A minute click keeps the hour of `value ?? new Date()` (see onClick), so that hour gates the minutes.
    const hourForMinutes = getHours(value ?? now)
    // Cells are probed on the day the picker is showing, so a predicate that reads the date sees a
    // coherent instant rather than today's.
    const reference = value ?? now
    // 12 to show minutes as 05,10,15,20
    const size = isHours ? 24 : 12
    const currentTime = isHours ? now.getHours() : now.getMinutes()
    const selectedTime = value ? (isHours ? getHours(value) : getMinutes(value)) : undefined

    const cells = new Array(size).fill(null).map((_, _index) => {
        //  _index * 5 for minutes column
        const idx = isHours ? _index : _index * 5
        const isBeforeMin = isHours ? isHourDisabled(idx, minTime) : isMinuteDisabled(hourForMinutes, idx, minTime)
        const isRejected = isHours
            ? isHourRejected(idx, reference, isTimeDisabled)
            : isMinuteRejected(hourForMinutes, idx, reference, isTimeDisabled)
        return { idx, isBeforeMin, isRejected }
    })

    // ASMA-9128: roving tabindex — the column is one Tab stop. It lands on the cell last focused, else the
    // selected time, else "now", else the first available cell; the arrow keys move between the cells.
    const [focusedIdx, setFocusedIdx] = useState<number>()
    // Natively disabled cells (see `isDisabled` below) cannot take focus; inert ones with a reason can.
    const canFocus = (cell: (typeof cells)[number]): boolean =>
        !cell.isBeforeMin && (!cell.isRejected || !!disabledTimeReason)
    const isFocusable = (idx?: number): boolean => cells.some((cell) => cell.idx === idx && canFocus(cell))
    const tabStopIdx = [focusedIdx, selectedTime, currentTime, cells.find(canFocus)?.idx].find(isFocusable)

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        const enabled = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
        const current = enabled.indexOf(document.activeElement as HTMLButtonElement)
        const next =
            event.key === 'ArrowDown'
                ? enabled[Math.min(current + 1, enabled.length - 1)]
                : event.key === 'ArrowUp'
                  ? enabled[Math.max(current - 1, 0)]
                  : event.key === 'Home'
                    ? enabled[0]
                    : event.key === 'End'
                      ? enabled[enabled.length - 1]
                      : undefined
        if (!next) return
        event.preventDefault()
        next.focus()
    }

    return (
        // Roving-tabindex container (skill recipe J): the listbox itself is never a Tab stop, its active option is.
        // eslint-disable-next-line jsx-a11y/interactive-supports-focus
        <div
            role='listbox'
            aria-label={locale === 'no' ? (isHours ? 'Timer' : 'Minutter') : isHours ? 'Hours' : 'Minutes'}
            data-time-column={type}
            onKeyDown={handleKeyDown}
            className={styles['styled-time-picker-root_column']}
        >
            {cells.map(({ idx, isBeforeMin, isRejected }) => {
                const isSelected = idx === selectedTime
                const isNow = currentTime == idx

                // Two kinds of unavailable, deliberately rendered differently.
                //
                // `minTime` keeps the native `disabled` attribute it has always had: Tab skips the
                // cell, which is right when there is nothing to explain — an earlier time is simply
                // not on offer, and that behaviour is relied on by every current consumer.
                //
                // A predicate rejection carries a *reason*, and a natively disabled button is both
                // unfocusable and — in Chrome and Safari — silent on pointer events, so neither a
                // keyboard nor a mouse user could ever reach that reason. `aria-disabled` keeps the
                // cell in the tab order and hoverable while still announcing it as unavailable, the
                // same bargain `lockedReason` already strikes on the field itself. The click handler
                // is what actually refuses the pick.
                const isInert = isRejected && !!disabledTimeReason
                const isDisabled = isBeforeMin || (isRejected && !isInert)

                const cell = (
                    // Native <button>: was a <div role='button'> with no keyboard listener/tabIndex,
                    // making the whole hour/minute grid unreachable by keyboard. Visible text content
                    // (the padded number) is already the accessible name — no aria-label needed.
                    <button
                        key={idx}
                        type='button'
                        // Native `disabled`: skipped by Tab, announced as unavailable, and never fires onClick.
                        disabled={isDisabled}
                        aria-disabled={isInert || undefined}
                        role='option'
                        aria-selected={isSelected}
                        // Roving tabindex (see `tabStopIdx`): one Tab stop per column, arrows move inside it.
                        tabIndex={idx === tabStopIdx ? 0 : -1}
                        onFocus={() => setFocusedIdx(idx)}
                        // Stable hook for the scroll-into-view effect in TimePickerBody — CSS-module
                        // class names are hashed at build time, so they can't be queried literally.
                        data-cell={isSelected ? 'selected' : isNow ? 'now' : undefined}
                        // ASMA-9003: `data-pressed` while pressed (pointer or a held Space); never an unavailable cell.
                        {...pressedStateHandlers({ enabled: !isDisabled && !isInert, keyboard: true })}
                        className={clsx(
                            'asma-touch-ready ui:border-0',
                            styles['styled-time-picker-root_cell'],
                            isNow && styles['styled-time-picker-root_cell__cell-now'],
                            isSelected && styles['styled-time-picker-root_cell__cell-selected'],
                        )}
                        onClick={() => {
                            if (isInert) return
                            const next = set(value ?? new Date(), isHours ? { hours: idx } : { minutes: idx })
                            onSelect(isHours ? clampToMinTime(next, minTime) : next)
                        }}
                    >
                        {idx.toString().padStart(2, '0')}
                    </button>
                )

                return isInert ? (
                    /*
                     * `persistentDescription`: the reason has to be *announced*, not merely
                     * reachable. Without it `aria-describedby` is attached only once the tooltip
                     * opens — after the focus event — so a screen reader can compute the cell's
                     * description before the reason exists and say "23, unavailable" and no more.
                     * Keeping the text in the DOM and referenced makes the reason part of the cell
                     * from the first moment focus lands on it.
                     *
                     * `arrow`: the tooltip points at the cell it is about. A grid of 36px cells puts
                     * several within a few pixels of the floating box, and an unanchored tooltip
                     * leaves which one ambiguous.
                     */
                    <StyledTooltip key={idx} title={disabledTimeReason} persistentDescription arrow>
                        {cell}
                    </StyledTooltip>
                ) : (
                    cell
                )
            })}
        </div>
    )
}
