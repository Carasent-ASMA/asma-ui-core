import { StyledInputField } from 'src/datetime/shared-components/StyledInputField'
import { fieldLabelAboveClass, fieldWidthStyle, type FieldWidth } from 'src/components/inputs/field-styles'
import { DatePickerButton } from './DatePickerButton'
import { getTitleLabelling } from 'src/datetime/helpers/getTitleLabelling'
import { useDatePickerMask } from '../hooks/useDatePickerMask'
import { DATE_INPUT_FONT_FAMILY } from 'src/helpers/inputMask'
import { type AriaAttributes, useEffect, useId, useMemo, useRef, useState } from 'react'
import { getValue } from '../helpers'
import {
    type DatePickerMessages,
    mergeDatePickerMessages,
    useDatePickerValidation,
} from '../hooks/useDatePickerValidation'
import { parse, isValid as isValidDateFns } from 'date-fns'
import type { DayPickerProps as ReactDayPickerProps, Matcher } from 'react-day-picker'

export interface IBaseDatePickerInput {
    dataTest: string
    inputClassName?: string
    disabled: boolean
    readOnly?: boolean
    lockedReason?: React.ReactNode
    readOnlyReason?: React.ReactNode
    onClick: (e: React.MouseEvent<HTMLDivElement | HTMLButtonElement>) => void
    /** The calendar button that opened the calendar, null while it is closed (its `aria-expanded`, ASMA-9128). */
    calendarAnchorEl?: HTMLElement | null
    selected: Date | undefined
    dateFormat?: string
    hideCalendar?: boolean
    locale?: ReactDayPickerProps['locale']
    disabledDays?: Matcher | Matcher[]
    validateOnCalendarClose?: boolean
    onValidatedOnce?: () => void
    // Field config
    label?: string
    title?: string
    helperText?: React.ReactNode
    errorText?: React.ReactNode
    error?: boolean
    onInputChange?: (date?: Date) => void
    disallowPast?: boolean
    disallowFuture?: boolean
    hideDefaultHelperText?: boolean
    reserveHelperText?: boolean
    required?: boolean
    minDate?: Date
    inputAriaProps?: AriaAttributes
    width?: FieldWidth
    messages?: DatePickerMessages
}

export const BaseDatePickerInput: React.FC<IBaseDatePickerInput> = (props) => {
    const {
        onClick,
        calendarAnchorEl,
        inputClassName,
        dateFormat,
        selected,
        error,
        helperText,
        errorText,
        onInputChange,
        hideCalendar,
        locale,
        disabledDays,
        label,
        title,
        inputAriaProps,
        readOnly: readOnlyProp,
        lockedReason,
        readOnlyReason,
        disallowPast,
        disallowFuture,
        validateOnCalendarClose,
        onValidatedOnce,
        hideDefaultHelperText,
        reserveHelperText,
        required,
        minDate,
        width = 's',
        messages,
        ...rest
    } = props

    const readOnly = Boolean(readOnlyProp) || Boolean(lockedReason) || Boolean(readOnlyReason)
    const readOnlyValue = !lockedReason && Boolean(readOnlyReason)
    const catalog = useMemo(() => mergeDatePickerMessages(messages), [messages])
    const { validationError, handleValidation, errHelperText, clearValidation } = useDatePickerValidation(catalog)
    const { maskRef } = useDatePickerMask()
    const titleId = useId()
    const inputId = useId()
    const [value, setValue] = useState(selected ? getValue(selected, dateFormat) : '')
    const reportedEmptyRef = useRef(false)

    // Keep `value` in sync with `selected`/`dateFormat` without an effect — the React-recommended
    // "adjusting state during render" pattern (https://react.dev/learn/you-might-not-need-an-effect
    // #adjusting-some-state-when-a-prop-changes). `value` is also locally editable (see `onChange`
    // below, driven by user keystrokes), so it can't be purely derived on every render; it only
    // needs to re-sync when the controlling props actually change (e.g. a date picked on the
    // calendar, or the parent resetting `selected`) — same change-detection as the effect it
    // replaces (both compare `selected`/`dateFormat` by reference).
    const [syncedProps, setSyncedProps] = useState({ selected, dateFormat })
    if (selected !== syncedProps.selected || dateFormat !== syncedProps.dateFormat) {
        setSyncedProps({ selected, dateFormat })
        setValue(selected ? getValue(selected, dateFormat) : '')
    }

    const defaultHelper = locale?.code?.startsWith('nb') ? 'DD/MM/ÅÅÅÅ' : 'DD/MM/YYYY'
    const effectiveDefaultHelper = hideDefaultHelperText ? undefined : defaultHelper

    const hasError = !!(validationError || error)
    const rawText = hasError ? (errorText ?? errHelperText) : helperText ?? effectiveDefaultHelper

    useEffect(() => {
        if (!selected) {
            // Our own emptied field coming back as `selected={undefined}` keeps its "Required".
            if (!reportedEmptyRef.current) clearValidation()
            reportedEmptyRef.current = false
            return
        }

        handleValidation({
            value: getValue(selected, dateFormat),
            disabledDays,
            localeCode: locale?.code,
            disallowPast,
            disallowFuture,
            required,
            minDate,
        })
    }, [
        selected,
        dateFormat,
        disabledDays,
        locale?.code,
        disallowPast,
        disallowFuture,
        required,
        minDate,
        handleValidation,
        clearValidation,
    ])

    const hasDigits = /\d/.test(value)

    const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value
        const onlyDigits = raw.replace(/\D/g, '')
        setValue(onlyDigits.length ? raw : '')
    }

    useEffect(() => {
        if (!validateOnCalendarClose) return
        handleValidation({
            value,
            disabledDays,
            localeCode: locale?.code,
            disallowPast,
            disallowFuture,
            required,
            minDate,
        })
        onValidatedOnce?.()
    }, [
        validateOnCalendarClose,
        value,
        disabledDays,
        locale?.code,
        disallowPast,
        disallowFuture,
        required,
        minDate,
        onValidatedOnce,
        handleValidation,
    ])

    const handleBlur = () => {
        const isErrorNow = handleValidation({
            value,
            disabledDays,
            localeCode: locale?.code,
            disallowPast,
            disallowFuture,
            required,
            minDate,
        })
        const onlyDigits = value.replace(/\D/g, '')
        if (!onlyDigits.length) {
            reportedEmptyRef.current = !!selected
            onInputChange?.(undefined)
            return
        }

        if (isErrorNow) return

        const parsed = parse(value, 'dd/MM/yyyy', new Date())
        onInputChange?.(isValidDateFns(parsed) ? parsed : undefined)
    }

    return (
        <div className='ui:cursor-default' data-field-width={width} style={fieldWidthStyle(width)} data-helper-room-box=''>
            {/* Title and label sit above the whole row, so the calendar button lines up with the input. */}
            {title && (
                <div id={titleId} className={fieldLabelAboveClass({ disabled: rest.disabled, flush: readOnlyValue })}>
                    {title}
                </div>
            )}
            {label && (
                <div className={fieldLabelAboveClass({ disabled: rest.disabled, flush: readOnlyValue })}>
                    <label htmlFor={inputId}>
                        {label}
                        {required && <span aria-hidden='true'>&nbsp;*</span>}
                    </label>
                </div>
            )}

            {/* Figma node 38285-181679: the input and the 40px calendar button, 4px apart, fill the step.
                Narrower than a phone the input never gets narrower than a whole date, and the calendar button
                wraps below it when they do not fit side by side. */}
            <div className='ui:max-xs:flex-wrap ui:max-xs:gap-y-1 ui:flex ui:items-start ui:gap-1'>
                <div className='ui:max-xs:min-w-min ui:min-w-0 ui:flex-1'>
                    <div className='ui:relative'>
                        <StyledInputField
                            {...rest}
                            id={inputId}
                            readOnly={readOnly}
                            lockedReason={lockedReason}
                            readOnlyReason={readOnlyReason}
                            data-testid={rest.dataTest}
                            autoComplete='off'
                            inputRef={!readOnly ? maskRef : undefined}
                            placeholder={!readOnly && !hasDigits ? '  /  /    ' : undefined}
                            size='small'
                            value={readOnly ? value.replaceAll('/', '.') : value}
                            className={inputClassName}
                            error={hasError}
                            onBlur={!readOnly ? handleBlur : undefined}
                            // Render the helper/error through the InputField's own helper row (single
                            // source — don't reinvent it); `rawText` is the resolved default/helper/error.
                            helperText={
                                rawText == null || rawText === '' ? (
                                    rawText
                                ) : (
                                    <span
                                        className='ui:block ui:truncate'
                                        title={typeof rawText === 'string' ? rawText : undefined}
                                    >
                                        {rawText}
                                    </span>
                                )
                            }
                            reserveHelperText={reserveHelperText}
                            slotProps={{
                                formHelperText: { sx: { marginTop: '4px', marginLeft: 0, marginRight: 0 } },
                                htmlInput: {
                                    'aria-required': required ? true : undefined,
                                    ...getTitleLabelling({ title, titleId, label, inputAriaProps }),
                                    // The editable field renders the space-scaffold mask ('  /  /    '),
                                    // so it MUST use a monospace font — see DATE_INPUT_FONT_FAMILY. With a
                                    // proportional font (Roboto) the day/year space slots collapse to
                                    // hairlines and the mask visibly loses its spaces (regression).
                                    ...(readOnly
                                        ? {}
                                        : { inputMode: 'numeric' as const, style: { fontFamily: DATE_INPUT_FONT_FAMILY } }),
                                },
                                // Narrower than a phone: room for the whole dd/mm/yyyy in the monospace font (`ch`
                                // is that font's digit), with a smaller inset so it still fits a 160px screen.
                                input: readOnly ? undefined : { className: 'ui:max-xs:min-w-[calc(10ch+1rem)] ui:max-xs:px-2' },
                            }}
                            onChange={onChange}
                        />
                    </div>
                </div>

                {!hideCalendar && !readOnly && (
                    <DatePickerButton
                        onClick={onClick}
                        calendarAnchorEl={calendarAnchorEl}
                        disabled={!!rest.disabled}
                        localeCode={locale?.code}
                    />
                )}
            </div>
        </div>
    )
}
