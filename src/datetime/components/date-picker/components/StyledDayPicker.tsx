import {
    DayPicker,
    type DateRange,
    type Modifiers,
    type MonthCaptionProps,
    type OnSelectHandler,
} from 'react-day-picker'
import type { DatePickerProps } from '../types'
import { type StyledPopoverProps as PopoverProps } from 'src/components/utils/popover'
import { useEffect, useMemo, useRef, useState } from 'react'
import { StyledCalendarPickerFooter } from './StyledCalendarPickerFooter'
import { CustomCaption } from './StyledCalendarPickerCaption'
import { StyledCalendarPickerSelectMonth } from './StyledCalendarPickerSelectMonth'
import { StyledCalendarPickerSelectYear } from './StyledCalendarPickerSelectYear'
import { enGB } from 'date-fns/locale'
import styles from './StyledCalendarPicker.module.scss'
import { startOfToday, endOfMonth } from 'date-fns'
import { buildDisabled } from '../helpers'

export const StyledDayPicker: React.FC<{
    datePickerProps: DatePickerProps
    popoverProps: PopoverProps
}> = ({ datePickerProps, popoverProps }) => {
    const {
        showOutsideDays = true,
        locale = enGB,
        numberOfMonths,
        disabledDays,
        onClear,
        title: _title, // consume it here if you remove calendar picker will have tooltip with this title
        ...dayPickerPropsRest
    } = datePickerProps
    void _title

    const { onClose } = popoverProps

    // ASMA-9128: the caption (which holds the month/year dropdowns) must be one stable component type. An inline
    // arrow was a new type on every render, so any re-render remounted the dropdowns — in the calendar app's
    // event dialog a mousedown re-renders this picker, the trigger was replaced mid-click, and a mouse click
    // never opened the month/year list. The latest `onClose` is read through a ref instead.
    const onCloseRef = useRef(onClose)
    useEffect(() => {
        onCloseRef.current = onClose
    })
    const MonthCaption = useMemo(
        () =>
            function MonthCaption(props: MonthCaptionProps): JSX.Element {
                return (
                    <CustomCaption
                        {...props}
                        onClose={(event, reason) => onCloseRef.current?.(event, reason)}
                    />
                )
            },
        [],
    )

    const startDate = datePickerProps.mode === 'range' ? datePickerProps.selected?.from : datePickerProps.selected

    const [month, setMonth] = useState<Date | undefined>(startDate ?? new Date())
    const isNb = locale.code === 'nb'
    const isOneMonthView = (numberOfMonths ?? 1) < 2

    const disallowPast = 'disallowPast' in datePickerProps ? datePickerProps.disallowPast : undefined
    const disallowFuture = 'disallowFuture' in datePickerProps ? datePickerProps.disallowFuture : undefined

    const today = startOfToday()
    const disabledMerged = buildDisabled(disabledDays, disallowPast, disallowFuture, today)

    const removeSelection = (e: React.MouseEvent) => {
        if (!datePickerProps.selected || !datePickerProps.onSelect) return

        const triggerDate = new Date()
        const modifiers = {} as Modifiers

        if (datePickerProps.mode === 'range') {
            const onSelectRange = datePickerProps.onSelect as OnSelectHandler<DateRange | undefined>
            onSelectRange(undefined, triggerDate, modifiers, e)
            return
        }

        const onSelectSingle = datePickerProps.onSelect as OnSelectHandler<Date | undefined>
        onSelectSingle(undefined, triggerDate, modifiers, e)
    }

    const handleMonthChange = (nextMonth: Date) => {
        setMonth(nextMonth)

        if (!datePickerProps.onSelect) return

        if (!datePickerProps.mode || datePickerProps.mode === 'single') {
            const currentSelected = datePickerProps.selected

            if (currentSelected instanceof Date) {
                const year = nextMonth.getFullYear()
                const monthIndex = nextMonth.getMonth()
                const day = currentSelected.getDate()

                const lastDayOfTargetMonth = endOfMonth(new Date(year, monthIndex, 1)).getDate()
                const safeDay = Math.min(day, lastDayOfTargetMonth)

                const newSelectedDate = new Date(currentSelected)
                newSelectedDate.setFullYear(year, monthIndex, safeDay)

                datePickerProps.onSelect(
                    newSelectedDate,
                    newSelectedDate,
                    {},
                    {} as React.MouseEvent<Element, MouseEvent>,
                )
            }
        }
    }

    return (
        <DayPicker
            // The calendar only ever renders in its popover or bottom sheet: opening it moves focus onto
            // the selected day (else today) so the arrow keys work at once, instead of leaving it on the
            // trigger, from where Tab only closes the calendar again.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            {...dayPickerPropsRest}
             disabled={disabledMerged}
            month={month}
            onMonthChange={handleMonthChange}
            captionLayout='dropdown'
            hideNavigation
            weekStartsOn={1}
            locale={locale}
            startMonth={new Date(datePickerProps.fromYear ?? 1900, 0)}
            endMonth={new Date(datePickerProps.toYear ?? 2100, 11)}
            data-test='calendar-picker'
            showWeekNumber
            showOutsideDays={showOutsideDays}
            fixedWeeks
            formatters={{
                formatWeekNumberHeader: () => (isNb ? 'U' : 'W'),
            }}
            className={styles['styled-calendar-day-picker']}
            classNames={{
                months: styles['months'],
                month_caption: styles['caption'],
                weekdays: styles['head_row'],
                weekday: styles['head_cell'],
                week: styles['row'],
                day: styles['cell'],
                day_button: styles['day'],
                week_number: styles['weeknumber'],
                week_number_header: styles['weeknumber-header'],
                selected: styles['day_selected'],
                today: styles['day_today'],
                outside: styles['day_outside'],
                disabled: styles['day_disabled'],
                range_middle: styles['day_range_middle'],
                hidden: styles['day_hidden'],
                button_previous: styles['nav_button_previous'],
                button_next: styles['nav_button_next'],
                weeknumber: styles['weeknumber'],
                month: styles['month'],
                caption: styles['caption'],
                caption_label: styles['caption_label'],
                nav: styles['nav'],
                nav_button: styles['nav_button'],
                nav_button_previous: styles['nav_button_previous'],
                nav_button_next: styles['nav_button_next'],
                head_row: styles['head_row'],
                head_cell: styles['head_cell'],
                row: styles['row'],
                cell: styles['cell'],
                day_today: styles['day_today'],
                day_selected: styles['day_selected'],
                day_outside: styles['day_outside'],
                day_disabled: styles['day_disabled'],
                day_range_middle: styles['day_range_middle'],
                day_hidden: styles['day_hidden'],
                caption_end: isOneMonthView ? '' : styles['caption_end'],
            }}
            components={{
                MonthCaption,
                MonthsDropdown: StyledCalendarPickerSelectMonth,
                YearsDropdown: StyledCalendarPickerSelectYear,
            }}
            footer={
                <StyledCalendarPickerFooter
                    onClose={onClose}
                    isNb={isNb}
                    selected={datePickerProps.selected}
                    removeSelection={removeSelection}
                    required={datePickerProps?.required}
                    setMonth={setMonth}
                    month={month}
                    onClear={onClear}
                />
            }
        />
    )
}
