import React, { useState } from 'react'
import { cn } from 'src/datetime/helpers/cn'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { OutlineCalendarMonth } from 'src/datetime/shared-components/OutlineCalendarMonth'

interface DatePickerButtonProps {
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
    /** The calendar button that opened the calendar, null while it is closed. */
    calendarAnchorEl?: HTMLElement | null
    disabled?: boolean
    /** Locale code (e.g. `nb`) for the icon-only button's accessible name. */
    localeCode?: string
}

export const DatePickerButton: React.FC<DatePickerButtonProps> = ({ onClick, calendarAnchorEl, disabled, localeCode }) => {
    // A range picker has two calendar buttons: only the one that opened the calendar is expanded.
    const [button, setButton] = useState<HTMLButtonElement | null>(null)
    return (
        <StyledButton
            refLink={setButton}
            // ASMA-9128: while its calendar is open the button takes the open look — StyledButton's open-trigger
            // rule (`[aria-expanded='true'][aria-haspopup]`, ASMA-9294).
            aria-haspopup='dialog'
            aria-expanded={!!button && calendarAnchorEl === button}
            type='button'
            size='large'
            dataTest='DatePickerButton'
            aria-label={localeCode?.startsWith('nb') ? 'Åpne kalender' : 'Open calendar'}
            startIcon={<OutlineCalendarMonth width={24} height={24} />}
            variant='outlined'
            // Forward `disabled` to the native <button> so it's actually non-focusable/non-clickable
            // with the disabled styling — not just a click guard — when the date picker is disabled.
            disabled={disabled}
            onClick={(event: React.MouseEvent<HTMLButtonElement>) => !disabled && onClick(event)}
            // Figma gives this button a flat 40x40. `large` only sets a height, so its 8px padding
            // plus the 1px border grew it to 42 — `box-border` is required because the package
            // disables Tailwind preflight, leaving box-sizing at content-box.
            className={cn('ui:box-border ui:w-[40px] ui:px-0', disabled && 'ui:cursor-not-allowed')}
        />
    )
}
