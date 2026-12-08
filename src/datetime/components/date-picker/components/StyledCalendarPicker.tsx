import type { DatePickerProps } from '../types'
import { StyledPopover as Popover, type StyledPopoverProps as PopoverProps } from 'src/components/utils/popover'
import { StyledDayPicker } from './StyledDayPicker'

export const StyledCalendarPicker: React.FC<{
    datePickerProps: DatePickerProps
    popoverProps: PopoverProps
    positionAbove: boolean
}> = ({ datePickerProps, popoverProps, positionAbove }) => {
    const { open, anchorEl, onClose } = popoverProps

    return (
        <Popover
            open={open}
            anchorEl={anchorEl}
            onClose={onClose}
            tabIntoContent={false}
            registerBackClose={false}
            anchorOrigin={{
                vertical: positionAbove ? 'top' : 50,
                horizontal: 'left',
            }}
            transformOrigin={{
                vertical: positionAbove ? 'bottom' : 'top',
                horizontal: 'left',
            }}
        >
            {/* ASMA-9128: the panel the calendar button announces with `aria-haspopup='dialog'`. */}
            <div
                className='ui:p-4'
                role='dialog'
                aria-label={datePickerProps.locale?.code?.startsWith('nb') ? 'Velg dato' : 'Choose date'}
            >
                <StyledDayPicker datePickerProps={datePickerProps} popoverProps={popoverProps} />
            </div>
        </Popover>
    )
}
