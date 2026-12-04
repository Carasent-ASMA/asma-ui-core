import type { IDatePickerSingle } from '../types'
import { BaseDatePickerInput } from './BaseDatePickerInput'

export const DatePickerInputSingle: React.FC<{
    datePickerProps: IDatePickerSingle
    onClick: (e: React.MouseEvent<HTMLButtonElement | HTMLDivElement>) => void
    /** The calendar button that opened the calendar, null while it is closed (its `aria-expanded`, ASMA-9128). */
    calendarAnchorEl?: HTMLElement | null
}> = ({ datePickerProps, onClick, calendarAnchorEl }) => {
    const {
        inputClassName,
        disabled,
        helperText,
        label,
        error,
        locale,
        hideCalendar,
        dateFormat,
        disabledDays,
        dataTest,
        readOnly,
        lockedReason,
        readOnlyReason,
        errorText,
        disallowFuture,
        disallowPast,
        required,
        minDate,
        validateOnCalendarClose,
        onValidatedOnce,
        onInputChange,
        selected,
        title,
        hideDefaultHelperText,
        reserveHelperText,
        inputAriaProps,
        width,
        messages,
    } = datePickerProps

    return (
        <BaseDatePickerInput
            dataTest={dataTest}
            inputClassName={inputClassName}
            readOnly={readOnly}
            lockedReason={lockedReason}
            readOnlyReason={readOnlyReason}
            disabled={!!disabled}
            helperText={helperText}
            onClick={onClick}
            calendarAnchorEl={calendarAnchorEl}
            onInputChange={(date?: Date) => onInputChange?.(date)}
            selected={selected}
            error={!!error}
            locale={locale}
            hideCalendar={hideCalendar}
            dateFormat={dateFormat}
            disabledDays={disabledDays}
            label={label}
            errorText={errorText}
            disallowFuture={disallowFuture}
            disallowPast={disallowPast}
            required={required}
            minDate={minDate}
            validateOnCalendarClose={validateOnCalendarClose}
            onValidatedOnce={onValidatedOnce}
            title={title}
            hideDefaultHelperText={hideDefaultHelperText}
            reserveHelperText={reserveHelperText}
            inputAriaProps={inputAriaProps}
            width={width}
            messages={messages}
        />
    )
}
