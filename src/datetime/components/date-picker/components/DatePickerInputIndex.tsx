import type { DatePickerProps } from '../types'
import { DatePickerInputRangeCompact } from './DatePickerInputRangeCompact'
import { DatePickerInputSingle } from './DatePickerInputSingle'

export const DatePickerInputIndex: React.FC<{
    datePickerProps: DatePickerProps
    onClick: (e: React.MouseEvent<HTMLDivElement | HTMLButtonElement>) => void
    /** The calendar button that opened the calendar, null while it is closed (its `aria-expanded`, ASMA-9128). */
    calendarAnchorEl?: HTMLElement | null
}> = ({ datePickerProps, onClick, calendarAnchorEl }) => {
    const isRange = datePickerProps.mode === 'range'

    return isRange ? (
        <DatePickerInputRangeCompact datePickerProps={datePickerProps} onClick={onClick} calendarAnchorEl={calendarAnchorEl} />
    ) : (
        <DatePickerInputSingle datePickerProps={datePickerProps} onClick={onClick} calendarAnchorEl={calendarAnchorEl} />
    )
}
