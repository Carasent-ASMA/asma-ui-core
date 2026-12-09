import { format, isBefore, isValid } from 'date-fns'
import { usePopupState } from 'src/hooks/usePopupState'
import { useEffect, useState, type ChangeEvent, type FocusEvent } from 'react'
import { ClickAwayListener } from 'src/components/mui-compat'
import { TimePickerPopper } from './TimePickerPopper'
import { getTimeFromValue } from './helpers/getTimeFromValue'
import { TimePickerInput } from './TimePickerInput'
import { TimePickerPanel } from './components/TimePickerPanel'
import { useIsMobileView } from 'src/datetime/hooks/useWindowWidthSize.hook'
import { isOverlayBackEnabled, useBackCloses } from 'src/hooks/useBackCloses.hook'
import { useBackNavigationClose } from 'src/datetime/hooks/useBackNavigationClose.hook'
import { StyledDrawer } from 'src/components/navigation/drawer'
import type { StyledTimePickerProps } from './types'
import { isBeforeMinTime } from './helpers/minTime'
import { isTimeRejected } from './helpers/disabledTime'
import { timePickerWidthProps } from './helpers/timePickerWidth'
import { cn } from 'src/helpers/cn'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#15561-37391
 * Figma has no distinct time-picker-popover component — the trigger is the outlined **Input field**
 * (`field-styles`: 40px, border delta-500 / hover gama-300 / focus 3px `color.focus.ring` / error
 * error-500 / error + focus 3px error-500) with
 * a trailing **clock icon** (delta-700 like the select/search field icons; delta-300 when disabled).
 * The dropdown follows the **Menus** surface (delta-300 border + Menus shadow `0 2 4 rgba(34,33,51,
 * .15)`): scrollable hour/minute columns of 36px cells — hover delta-50, "now" gama-50 (like the
 * calendar "today"), selected gama-500 white — plus an eraser + confirm footer. State (Enabled/Focus/
 * Error/Disabled) ← the field. On mobile (≤768px) the same panel opens in a bottom-sheet `Drawer`
 * instead of the popper, matching `StyledDatePicker`. Non-annotated props are behavioral.
 */
export const StyledTimePicker: React.FC<StyledTimePickerProps> = (props) => {
    const { value, onSelect, notBeforeTime, minTime, required, isTimeDisabled, disabledTimeReason, onBlur } = props
    const popupState = usePopupState({ variant: 'popper', popupId: 'time-picker-popper' })
    const isMobile = useIsMobileView()
    useBackCloses({ active: popupState.isOpen, requestClose: popupState.close })
    useBackNavigationClose({ open: isMobile && popupState.isOpen && !isOverlayBackEnabled(), onClose: popupState.close })

    // Destructured up front so the effect closes over the three values it actually uses instead of the
    // whole popup-state object — otherwise the handler reads `popupState.*` at call time and the deps
    // array cannot describe it honestly.
    const { isOpen: isPopupOpen, anchorEl: popupAnchorEl, close: closePopup } = popupState
    // ASMA-9128: a list opened from the keyboard takes focus; one opened with the pointer leaves it in the field.
    const [focusListOnOpen, setFocusListOnOpen] = useState(false)
    if (!isPopupOpen && focusListOnOpen) setFocusListOnOpen(false)

    useEffect(() => {
        if (!isPopupOpen || isMobile) return
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (!popupAnchorEl?.contains(document.activeElement)) return
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                closePopup()
            } else if (event.key === 'Tab') closePopup()
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [isPopupOpen, popupAnchorEl, closePopup, isMobile])
    const externalValue = value ? format(value, 'HH:mm') : ''
    const [localValue, setLocalValue] = useState(externalValue)
    const [isDirty, setIsDirty] = useState(false)
    // ADR-0017 REQ-001/002: the error shows only after blur (or a panel pick) and clears on the first
    // valid change; typing never introduces one. ASMA-8561
    const [showError, setShowError] = useState(false)
    const resolvedLocalValue = isDirty ? localValue : externalValue

    const checkValidEndTime = (next?: Date) => {
        return !next || !notBeforeTime || !isValid(notBeforeTime) || !isBefore(next, notBeforeTime)
    }

    /**
     * `isTimeDisabled` behaves like `notBeforeTime`, not like `minTime`: a rejected entry is refused
     * *loudly*. `minTime` reverts in silence because "nothing before 12:35" is self-evident from the
     * greyed cells, but a predicate encodes a rule the field cannot show — a consumer's quiet hours,
     * say — and silently restoring the previous value would read as the entry having been accepted.
     */
    const checkNotDisabled = (next?: Date) => !isTimeRejected(next, isTimeDisabled)

    const parsedLocalTime = resolvedLocalValue.length === 5 ? getTimeFromValue(resolvedLocalValue, value) : null
    const isValidTime = !showError || resolvedLocalValue === '' || parsedLocalTime !== null
    const isValidEndTime = !showError || !parsedLocalTime || checkValidEndTime(parsedLocalTime)
    const isMissingTime = !!required && showError && resolvedLocalValue === ''
    // The reason doubles as the message, so the tooltip on a rejected cell and the error under the
    // field cannot drift apart. Undefined unless *this* entry is the one being refused.
    const disabledTimeError =
        showError && isTimeRejected(parsedLocalTime ?? undefined, isTimeDisabled) ? disabledTimeReason : undefined

    /** Complete, parsable and not before `notBeforeTime`; an empty field is valid (required is the form's job). */
    const isCommittableTime = (text: string): boolean => {
        if (text === '') return true
        const parsed = getTimeFromValue(text, value)
        return parsed !== null && checkValidEndTime(parsed) && checkNotDisabled(parsed)
    }

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        const nextValue = e.target.value

        setIsDirty(true)
        setLocalValue(nextValue)
        if (isMissingTime || isCommittableTime(nextValue)) setShowError(false)

        if (nextValue.length !== 5) return

        const validTime = getTimeFromValue(nextValue, value)

        if (!validTime) {
            onSelect(undefined)
            return
        }

        // Keep the field dirty and the consumer's value untouched; handleBlur reverts it — no error shown.
        if (isBeforeMinTime(validTime, minTime)) return

        if (!checkNotDisabled(validTime)) {
            // Keep the text the author typed so the error names something they can see, and leave
            // the consumer's value uncommitted. `handleBlur` raises the error once the entry ends.
            onSelect(undefined)
            return
        }

        const isNotBeforeStartTime = checkValidEndTime(validTime)

        if (isNotBeforeStartTime) {
            onSelect(validTime)
            setIsDirty(false)
            popupState.close()
        } else {
            onSelect(undefined)
        }
    }

    const handleSelect = (selectedTime: Date | undefined) => {
        // Disabled cells cannot fire, so this only guards a stale panel after `minTime` moved on.
        if (selectedTime && isBeforeMinTime(selectedTime, minTime)) return
        // Same guard for the predicate: an inert cell refuses its own click, but the rule can change
        // under an open panel, and a minute pick carries the hour from `value` rather than the cell.
        if (!checkNotDisabled(selectedTime)) {
            setShowError(true)
            return
        }

        // A pick is a finished entry (the input may already have blurred), so validate it now.
        const isNotBeforeStartTime = checkValidEndTime(selectedTime)
        setShowError(!isNotBeforeStartTime)

        if (isNotBeforeStartTime) {
            onSelect(selectedTime)
            setLocalValue(selectedTime ? format(selectedTime, 'HH:mm') : '')
            setIsDirty(false)
            return
        }

        onSelect(undefined)
        setLocalValue(selectedTime ? format(selectedTime, 'HH:mm') : '')
        setIsDirty(true)
    }

    const handleBlur = (event?: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        // The consumer only hears about a blur that actually leaves the field — not one caused by
        // focus landing on the picker's own popup/panel, which `popupState.isOpen` still reports as
        // open at this point (it is closed by the pick/Tab handling, not by this blur).
        if (!popupState.isOpen) onBlur?.()
        // Leaving for the open panel is not a finished entry: a pick or the eraser settles it.
        if (required && resolvedLocalValue === '' && !popupState.isOpen) {
            if (isDirty) onSelect(undefined)
            setShowError(true)
            return
        }
        // Focus moving into the picker's own panel (Enter/ArrowDown open it, ASMA-9128) is not a finished entry
        // either: a pick, the eraser, or leaving the field later settles it.
        if (event?.relatedTarget instanceof Element && event.relatedTarget.closest('[data-time-panel]')) return
        if (!isDirty) return
        // A typed time before `minTime` is never committed: show the last valid value again.
        if (parsedLocalTime && isBeforeMinTime(parsedLocalTime, minTime)) setIsDirty(false)
        // An emptied field holds no time: uncommit it rather than keep the last value hidden.
        else if (localValue === '') onSelect(undefined)
        else if (!isCommittableTime(localValue)) setShowError(true)
    }

    const handleClear = () => {
        onSelect(undefined)
        setLocalValue('')
        setIsDirty(false)
        setShowError(!!required)
    }

    const input = (
        <TimePickerInput
            {...props}
            popupState={popupState}
            localValue={resolvedLocalValue}
            isValidTime={isValidTime}
            isValidEndTime={isValidEndTime}
            isMissingTime={isMissingTime}
            disabledTimeError={disabledTimeError}
            handleChange={handleChange}
            handleBlur={handleBlur}
            onKeyboardOpen={() => setFocusListOnOpen(true)}
        />
    )

    if (props.disabled || props.readOnly || props.lockedReason) return input

    if (isMobile)
        return (
            <div
                className={cn('ui:relative ui:h-auto', typeof props.width === 'number' && 'ui:w-auto')}
                {...timePickerWidthProps(props.width)}
            >
                <div className='ui:m-0 ui:flex ui:h-fit ui:items-center ui:justify-center ui:p-0'>{input}</div>
                {/* Drawer owns backdrop/Escape dismissal — no ClickAwayListener (its portalled
                    content would register as a click-away and close the sheet on any tap inside). */}
                <StyledDrawer
                    anchor='bottom'
                    open={popupState.isOpen}
                    onClose={popupState.close}
                    anchorEl={popupState.anchorEl}
                    registerBackClose={false}
                >
                    <div className='ui:mx-auto ui:w-full ui:max-w-[360px] ui:px-4 ui:pt-2 ui:pb-[max(1rem,env(safe-area-inset-bottom))]'>
                        <TimePickerPanel
                            dataTest={props.dataTest}
                            value={value}
                            minTime={minTime}
                            isTimeDisabled={isTimeDisabled}
                            disabledTimeReason={disabledTimeReason}
                            onSelect={handleSelect}
                            handleClear={handleClear}
                            onConfirm={popupState.close}
                            locale={props.locale}
                        />
                    </div>
                </StyledDrawer>
            </div>
        )

    return (
        <ClickAwayListener mouseEvent='onMouseDown' onClickAway={popupState.close}>
            <div
                className={cn('ui:relative ui:h-auto', typeof props.width === 'number' && 'ui:w-auto')}
                {...timePickerWidthProps(props.width)}
            >
                <div className='ui:m-0 ui:flex ui:h-fit ui:items-center ui:justify-center ui:p-0'>{input}</div>
                {popupState.isOpen && (
                    <TimePickerPopper
                        {...props}
                        popupState={popupState}
                        handleClear={handleClear}
                        onSelect={handleSelect}
                        autoFocusList={focusListOnOpen}
                    />
                )}
            </div>
        </ClickAwayListener>
    )
}
