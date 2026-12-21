import type { StyledTimePickerProps } from './types'
import { type PopupState } from 'src/hooks/usePopupState'
import { HelperText, defaultTimePickerHelperMessages } from './components/HelperText'
import { useRef, type ChangeEvent, useEffect, useId, type MouseEvent as ReactMouseEvent } from 'react'
import { StyledInputField } from 'src/datetime/shared-components/StyledInputField'
import { ClockOutlineIcon } from 'src/datetime/shared-components/ClockOutlineIcon'
import { useInputMask } from 'src/helpers/inputMask'
import { getTitleLabelling } from 'src/datetime/helpers/getTitleLabelling'
import { fieldLabelAboveClass } from 'src/components/inputs/field-styles'
import { timePickerWidthProps } from './helpers/timePickerWidth'

export const TimePickerInput: React.FC<
    StyledTimePickerProps & {
        popupState: PopupState
        handleChange: (e: ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => void
        handleBlur?: (event: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void
        isValidTime: boolean
        isValidEndTime: boolean
        isMissingTime?: boolean
        /** Called when Enter / ArrowDown opened the list, so the panel takes focus (ASMA-9128). */
        onKeyboardOpen?: () => void
        /** Set only while the current entry is one `isTimeDisabled` refuses; carries its reason. */
        disabledTimeError?: React.ReactNode
        localValue: string
    }
> = (props) => {
    const {
        placeholder,
        disabled,
        inputClassName,
        dataTest,
        width,
        error,
        helperText,
        label,
        locale = 'en',
        popupState,
        handleChange,
        handleBlur,
        isValidTime,
        isValidEndTime,
        isMissingTime,
        disabledTimeError,
        localValue,
        title,
        required,
        readOnly: readOnlyProp,
        lockedReason,
        inputAriaProps,
        messages,
        onKeyboardOpen,
    } = props
    const readOnly = Boolean(readOnlyProp) || Boolean(lockedReason)

    const inputRef = useInputMask({
        mask: 'xx:xx',
        maskChar: 'x',
        showMask: false,
    })

    const hasError = !isValidTime || !isValidEndTime || !!isMissingTime || !!error || !!disabledTimeError
    const inputRootRef = useRef<HTMLDivElement | null>(null)
    const titleId = useId()

    useEffect(() => {
        if (inputRootRef.current) {
            popupState.setAnchorEl(inputRootRef.current)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <div {...timePickerWidthProps(width)} data-helper-room-box=''>
            {title && (
                <div id={titleId} className={fieldLabelAboveClass({ disabled })}>
                    {title}
                </div>
            )}
            <StyledInputField
                inputRef={inputRef}
                autoComplete='off'
                type='text'
                dataTest={dataTest}
                data-testid={dataTest}
                placeholder={placeholder}
                size='small'
                error={hasError}
                helperText={
                    // The consumer's own reason wins: it names the actual rule, where the built-in
                    // catalogue could only say "invalid time".
                    disabledTimeError ?? (
                    <HelperText
                        isValidTime={isValidTime}
                        isValidEndTime={isValidEndTime}
                        isMissingTime={isMissingTime}
                        error={!!error}
                        localization={locale}
                        helperText={helperText}
                        messages={{ ...defaultTimePickerHelperMessages, ...messages }}
                    />
                    )
                }
                onChange={handleChange}
                onBlur={handleBlur}
                // ASMA-9128: Enter / ArrowDown open the time list from the keyboard, as a click does.
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                    if (disabled || readOnly || popupState.isOpen) return
                    if (event.key !== 'Enter' && event.key !== 'ArrowDown') return
                    event.preventDefault()
                    onKeyboardOpen?.()
                    popupState.open(inputRootRef.current)
                }}
                slotProps={{
                    htmlInput: {
                        'aria-required': required ? true : undefined,
                        ...getTitleLabelling({ title, titleId, label, inputAriaProps }),
                    },
                    input: {
                        ref: inputRootRef,
                        onClick: (e: ReactMouseEvent<HTMLElement>) => {
                            if (!disabled && !readOnly) popupState.open(e)
                        },
                        endAdornment: !lockedReason && (
                            <ClockOutlineIcon
                                width={24}
                                height={24}
                                // DS field trailing icon = delta-700 (matches select/autocomplete chevrons
                                // + search-field icons); delta-800 read as near-black. Muted when disabled.
                                className={disabled ? 'ui:text-delta-300' : 'ui:text-delta-700'}
                                onClick={(event: ReactMouseEvent<SVGSVGElement>) => {
                                    event.stopPropagation()
                                    if (!disabled && !readOnly) popupState.open(event)
                                }}
                            />
                        ),
                    },
                    formHelperText: {
                        // No top margin: the helper row is 24px with its own 4px top padding, flush under the field,
                        // as in Figma and every other input. A `mt-1` left over from the MUI FormHelperText (ASMA-7573)
                        // stacked another 4px on it, so a time picker stood 4px taller than its neighbours (ASMA-9687).
                        className: hasError
                            ? 'ui:ml-0 ui:mr-[14px] ui:leading-[23.24px]'
                            : 'ui:mx-[14px] ui:leading-[23.24px]',
                        hideErrorIcon: true,
                    },
                }}
                value={localValue}
                sx={typeof width === 'number' ? { maxWidth: width, width, minWidth: width } : undefined}
                disabled={disabled}
                readOnly={readOnly}
                lockedReason={lockedReason}
                className={inputClassName}
                label={label}
            />
        </div>
    )
}
