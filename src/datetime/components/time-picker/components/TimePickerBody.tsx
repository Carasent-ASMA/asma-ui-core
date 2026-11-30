import { useEffect, useRef, type KeyboardEvent } from 'react'
import { TimePickerColumn } from './TimePickerColumn'
import type { StyledTimePickerProps } from '../types'
import styles from '../StyledTimePicker.module.scss'
type TimePickerBodyProps = Omit<StyledTimePickerProps, 'placeholder' | 'disabled' | 'inputClassName'> & {
    /** Move focus into the hours column on mount (the list was opened from the keyboard). */
    autoFocusList?: boolean
}

/** The roving Tab stop of a time column (`TimePickerColumn` keeps exactly one cell at tabIndex 0). */
export const focusTimeColumn = (
    root: ParentNode | null | undefined,
    type: 'hours' | 'minutes',
    options?: FocusOptions,
): void => root?.querySelector<HTMLElement>(`[data-time-column="${type}"] [tabindex="0"]`)?.focus(options)

export const TimePickerBody: React.FC<Omit<TimePickerBodyProps, 'anchorOrigin'>> = ({
    value,
    onSelect,
    dataTest,
    minTime,
    isTimeDisabled,
    disabledTimeReason,
    autoFocusList,
    locale,
}) => {
    const ref = useRef<HTMLDivElement>(null)

    useEffect(() => {
        // Center the selected (fallback: current) time in each column. Queries `data-cell` because
        // CSS-module class names are hashed (the previous literal-class selector never matched).
        // Scrolls the column via scrollTop instead of scrollIntoView so opening the picker can
        // never scroll the page or the drawer around it.
        const root = ref.current
        if (!root) return
        const selected = root.querySelectorAll<HTMLElement>('[data-cell="selected"]')
        const targets = selected.length ? selected : root.querySelectorAll<HTMLElement>('[data-cell="now"]')
        targets.forEach((cell) => {
            const column = cell.parentElement
            if (!column) return
            column.scrollTop = cell.offsetTop - column.offsetTop - (column.clientHeight - cell.clientHeight) / 2
        })
        // ASMA-9128: opened from the keyboard → focus the hour (selected, else now) without scrolling the page.
        if (autoFocusList) focusTimeColumn(root, 'hours', { preventScroll: true })
        // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the panel opens
    }, [ref])

    // ←/→ switch between the hours and minutes columns (each column handles ↑/↓/Home/End itself).
    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        focusTimeColumn(ref.current, event.key === 'ArrowLeft' ? 'hours' : 'minutes')
    }

    return (
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- delegates ←/→ from the two listboxes inside
        <div ref={ref} data-test={dataTest} className={styles['styled-time-picker-root']} onKeyDown={handleKeyDown}>
            <TimePickerColumn
                type='hours'
                value={value}
                onSelect={onSelect}
                locale={locale}
                minTime={minTime}
                isTimeDisabled={isTimeDisabled}
                disabledTimeReason={disabledTimeReason}
            />
            <TimePickerColumn
                type='minutes'
                value={value}
                onSelect={onSelect}
                locale={locale}
                minTime={minTime}
                isTimeDisabled={isTimeDisabled}
                disabledTimeReason={disabledTimeReason}
            />
        </div>
    )
}
