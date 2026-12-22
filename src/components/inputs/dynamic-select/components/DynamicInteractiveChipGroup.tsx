import { ErrorOutlineIcon, Skeleton, StyledButton, StyledChip, StyledInteractiveChip, StyledTooltip } from 'src'
import { fieldWidthStyle } from 'src/components/inputs/field-styles'
import type { DynamicSelectOption, StyledDynamicSelectComponent, StyledDynamicSelectProps } from '../types'
import { cn } from 'src/helpers/cn'
import { useHelperSlot } from 'src/helpers/useHelperSlot'
import { useWrap } from '../helpers/useWrap'
import { DynamicSelectTitle } from './DynamicSelectTitle'
import { forwardRef, useEffect, useId } from 'react'
import { CloseIcon } from 'src/components/icons'
import { StyledEmptyValue } from 'src/components/data-display/empty-value/StyledEmptyValue'

export const DynamicInteractiveChipGroup = forwardRef(
    <TOption extends DynamicSelectOption>(
        props: StyledDynamicSelectProps<TOption>,
        ref: React.Ref<HTMLInputElement>,
    ) => {
        const {
            options,
            dataTest,
            value,
            readOnly,
            multiple,
            title,
            titleSize,
            width = 'full',
            disabled,
            onChange,
            required,
            error,
            helperText,
            disableHelperText,
            valueKey = 'value',
            labelKey = 'label',
            renderLabel,
            getOptionTooltip,
            loading,
            size,
            locale = 'en',
            clearSelectionLabel,
        } = props
        const helperId = useId()
        const titleId = useId()
        /*
         * The same slot rule every other input in this library follows, through the same helper:
         * `disableHelperText` stops reserving the row, and a real message or an error still renders
         * it — growing the layout at that moment rather than parking 28px under a control that has
         * nothing to say.
         *
         * This also replaces the component's own `warnMissingErrorMessage` + `useHelperAlertRole`
         * pair, which was the hook's body written out by hand.
         *
         * **`readOnly` is the fifth argument** (ASMA-8853). It was omitted, so the hook's own
         * read-only rule never fired and a read-only multi-select reserved an empty row —
         * `min-h-[24px]` plus `pt-1`, about 28px of nothing under the chips — which a saved-filter
         * panel stacking several of them accumulated visibly. Nothing can be typed into a read-only
         * field, so there is no validation message coming to reserve room for; `StyledInputField`,
         * `StyledSelect` and `StyledRadioGroup` have always passed it.
         */
        const { show: showHelper, role: helperAlertRole } = useHelperSlot(
            'DynamicInteractiveChipGroup',
            error,
            helperText,
            !disableHelperText,
            readOnly,
        )
        const { containerRef, wrapDisabled } = useWrap({ dependencyList: [options, options.length] })

        // The overflow-measurement clone below renders real interactive chips (checkbox/radio) —
        // `inert` (not yet in this TS/React version's JSX attribute types, so set imperatively)
        // actually removes them from the tab order, unlike `aria-hidden` alone (axe
        // `aria-hidden-focus`: an aria-hidden subtree must not contain focusable content).
        useEffect(() => {
            if (containerRef.current) containerRef.current.inert = true
        }, [containerRef])

        const getOptionLabel = (option: TOption) => {
            if (typeof option === 'object') {
                return option?.[labelKey as keyof TOption]?.toString() ?? ''
            }
            return option?.toString() ?? ''
        }

        const getOptionValue = (option: TOption | null) => {
            if (typeof option === 'object') return option?.[valueKey as keyof TOption]
            return option
        }

        const getOptionValueText = (option: TOption | null): string => {
            const optionValue = getOptionValue(option)

            if (optionValue == null) {
                return ''
            }

            if (typeof optionValue === 'string' || typeof optionValue === 'number' || typeof optionValue === 'boolean') {
                return String(optionValue)
            }

            return option == null ? '' : getOptionLabel(option)
        }

        const isOptionEqualToValue = (option: TOption | null, value: TOption | null): boolean => {
            return getOptionValue(option) === getOptionValue(value)
        }

        const hasValue = multiple ? Array.isArray(value) && value.length > 0 : value !== null && value !== undefined

        const handleClick = (option: TOption) => {
            if (!multiple) {
                const newValue = isOptionEqualToValue(option, value) ? null : option
                if (newValue === null) return
                onChange(newValue)
                return
            }

            const currentValues = value ?? []
            const exists = currentValues.find((v) => isOptionEqualToValue(v, option))
            const newValues = exists
                ? currentValues.filter((v) => !isOptionEqualToValue(v, option))
                : [...currentValues, option]
            onChange(newValues)
        }

        const visibleOptions = !readOnly
            ? options
            : options.filter((o) => {
                  const selected = !!(multiple
                      ? value?.find((v) => isOptionEqualToValue(v, o))
                      : isOptionEqualToValue(value, o))

                  return selected
              })

        const firstActiveIndex = visibleOptions.findIndex((o) => {
            const disabled = typeof o === 'object' ? !!o?.disabled : false
            return !disabled && !readOnly
        })

        return (
            // ARIA 1.1 and axe keep aria-invalid global; REQ-005 puts the chip group's validity on the group.
            // eslint-disable-next-line jsx-a11y/role-supports-aria-props
            <div
                data-testid={`${dataTest}-dynamic-radio-group`}
                role='group'
                aria-labelledby={title ? titleId : undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={showHelper ? helperId : undefined}
                className='ui:relative ui:flex ui:flex-col ui:gap-y-1'
                data-field-width={width}
                style={fieldWidthStyle(width)}
            >
                <DynamicSelectTitle id={titleId} title={title} titleSize={titleSize} />
                {/* HACK for calculating overflow layout */}
                <div
                    aria-hidden
                    ref={containerRef}
                    className='ui:pointer-events-none ui:absolute ui:top-0 ui:left-0 ui:flex ui:flex-wrap ui:gap-2 ui:opacity-0'
                    style={{ width: '100%' }}
                >
                    {visibleOptions.map((o) => {
                        return (
                            <StyledInteractiveChip
                                key={getOptionValueText(o)}
                                className='ui:w-fit'
                                readOnly={readOnly}
                                type={multiple ? 'checkbox' : 'radio'}
                                dataTest={`ic-${getOptionValueText(o)}-hidden`}
                                label={renderLabel ? renderLabel(o) : getOptionLabel(o)}
                            />
                        )
                    })}
                </div>

                <div className={cn('ui:flex ui:flex-wrap ui:gap-2', wrapDisabled && 'ui:flex-col ui:gap-1')}>
                    {loading ? (
                        <div className='ui:flex ui:flex-wrap ui:gap-2'>
                            <Skeleton className='ui:h-[32px] ui:w-[60px]' />
                            <Skeleton className='ui:h-[32px] ui:w-[60px]' />
                            <Skeleton className='ui:h-[32px] ui:w-[60px]' />
                        </div>
                    ) : visibleOptions?.length ? (
                        visibleOptions.map((o, index) => {
                            const checked = !!(multiple
                                ? value?.find((v) => isOptionEqualToValue(v, o))
                                : isOptionEqualToValue(value, o))

                            const tooltipTitle = getOptionTooltip ? getOptionTooltip(o) : null

                            if (readOnly && !checked) return null
                            const optionDisabled = typeof o === 'object' ? !!o?.disabled : false

                            const inputRef =
                                !optionDisabled && !readOnly && index === firstActiveIndex ? ref : undefined

                            return (
                                <StyledTooltip key={getOptionValueText(o)} title={tooltipTitle} arrow>
                                    <span className={cn(optionDisabled && 'ui:cursor-not-allowed')}>
                                        {readOnly && !wrapDisabled ? (
                                            <StyledChip
                                                ref={inputRef}
                                                disabled={Boolean(disabled) || optionDisabled}
                                                classes={{
                                                    root: 'ui:min-h-[32px] ui:h-full',
                                                }}
                                                className='ui:w-fit'
                                                dataTest={`ic-${getOptionValueText(o)}`}
                                                label={renderLabel ? renderLabel(o) : getOptionLabel(o)}
                                            />
                                        ) : (
                                            <StyledInteractiveChip
                                                ref={inputRef}
                                                disabled={Boolean(disabled) || optionDisabled}
                                                classes={
                                                    wrapDisabled
                                                        ? {
                                                              root: 'ui:border-none ui:outline-none ui:bg-transparent ui:w-full ui:flex ui:justify-start ui:h-full ui:min-h-[40px] ui:shadow-none',
                                                              label: 'ui:block ui:whitespace-normal ui:wrap-break-word ui:overflow-visible',
                                                          }
                                                        : {
                                                              root: 'ui:min-h-[32px] ui:h-full',
                                                          }
                                                }
                                                className='ui:w-fit'
                                                readOnly={readOnly}
                                                type={multiple ? 'checkbox' : 'radio'}
                                                dataTest={`ic-${getOptionValueText(o)}`}
                                                checked={checked}
                                                size={size}
                                                onClick={() => handleClick(o)}
                                                label={renderLabel ? renderLabel(o) : getOptionLabel(o)}
                                            />
                                        )}
                                    </span>
                                </StyledTooltip>
                            )
                        })
                    ) : (
                        <span>
                            <StyledEmptyValue locale={locale} />
                        </span>
                    )}
                </div>
                {!required && hasValue && !readOnly && !disabled && (
                    <StyledButton
                        dataTest='clear-selection-btn'
                        variant='text'
                        startIcon={
                            size === 'medium' ? (
                                <CloseIcon height={24} width={24} className='ui:size-6' />
                            ) : (
                                <CloseIcon height={20} width={20} className='ui:size-5' />
                            )
                        }
                        className='ui:w-fit'
                        size={size}
                        onClick={() => (multiple ? onChange([]) : onChange(null))}
                    >
                        {clearSelectionLabel ?? (locale === 'en' ? 'Clear selection' : 'Fjern valget')}
                    </StyledButton>
                )}
                {showHelper && (
                    <div
                        id={helperId}
                        role={helperAlertRole}
                        className={cn(
                            'ui:text-delta-600 ui:flex ui:min-h-[24px] ui:items-center ui:gap-1 ui:pt-1 ui:text-sm/5',
                            error && 'ui:text-error-500',
                        )}
                    >
                        <span className='ui:flex ui:min-w-0 ui:flex-1 ui:items-start ui:gap-1'>
                            {error && <ErrorOutlineIcon width={20} height={20} className='ui:min-w-5 ui:shrink-0' />}
                            <span className='ui:min-w-0 ui:flex-1 ui:wrap-break-word'>{helperText}</span>
                        </span>
                    </div>
                )}
            </div>
        )
    },
) as StyledDynamicSelectComponent
