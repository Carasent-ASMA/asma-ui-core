import { TimePickerBody, focusTimeColumn } from './TimePickerBody'
import { EraserIcon } from 'src/datetime/shared-components/EraserIcon'
import { CheckIcon } from 'src/datetime/shared-components/CheckIcon'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import type { TimePredicate } from '../helpers/disabledTime'
import type { MouseEvent, ReactNode } from 'react'
import type { StyledTimePickerProps } from '../types'

export interface TimePickerPanelProps {
    dataTest: string
    value?: Date
    minTime?: Date
    isTimeDisabled?: TimePredicate
    disabledTimeReason?: ReactNode
    onSelect: (date: Date | undefined) => void
    handleClear: () => void
    /** `event.detail === 0` when ✓ was pressed from the keyboard (Enter/Space). */
    onConfirm: (event?: MouseEvent<HTMLButtonElement>) => void
    /** Move focus into the hours column when the panel opens (opened from the keyboard). */
    autoFocusList?: boolean
    /** The time picker's own `locale`: names the hour/minute lists. */
    locale?: StyledTimePickerProps['locale']
}

/**
 * Hour/minute columns + eraser/confirm footer — the inner picker surface shared by the desktop
 * popper (`TimePickerPopper`) and the mobile bottom-sheet drawer (`StyledTimePicker`).
 */
export const TimePickerPanel: React.FC<TimePickerPanelProps> = ({
    dataTest,
    value,
    minTime,
    isTimeDisabled,
    disabledTimeReason,
    onSelect,
    handleClear,
    onConfirm,
    autoFocusList,
    locale,
}) => (
    <div data-time-panel=''>
        <TimePickerBody
            autoFocusList={autoFocusList}
            locale={locale}
            dataTest={`${dataTest}-time-picker-body`}
            value={value}
            minTime={minTime}
            isTimeDisabled={isTimeDisabled}
            disabledTimeReason={disabledTimeReason}
            onSelect={onSelect}
        />
        <div
            style={{
                display: 'flex',
                marginTop: '12px',
                marginBottom: '12px',
                justifyContent: 'space-between',
            }}
        >
            {/* Icon-only buttons: the glyph contributes no text, so both need an explicit
                accessible name (axe `button-name`, ASMA-8143). */}
            <StyledButton
                dataTest='time-picker-erase-button'
                aria-label='Clear time'
                variant='text'
                onClick={(event: MouseEvent<HTMLButtonElement>) => {
                    handleClear()
                    // The eraser disables itself once the value is gone; from the keyboard, focus the hours
                    // column rather than let focus fall to <body> (ASMA-9128).
                    const panel = event.currentTarget.closest('[data-time-panel]')
                    if (event.detail === 0) requestAnimationFrame(() => focusTimeColumn(panel, 'hours'))
                }}
                size='small'
                disabled={!value}
                style={{ minWidth: '40px', marginLeft: '10px' }}
            >
                <EraserIcon width={24} height={24} />
            </StyledButton>
            <StyledButton
                dataTest='time-picker-confirm-button'
                aria-label='Confirm time'
                variant='contained'
                size='small'
                onClick={onConfirm}
                style={{ minWidth: '40px', marginRight: '16px' }}
            >
                <CheckIcon width={20} height={20} />
            </StyledButton>
        </div>
    </div>
)
