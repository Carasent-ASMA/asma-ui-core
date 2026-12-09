import { StyledCheckbox, StyledChip, StyledTooltip } from 'src'
import { fieldWidthStyle } from 'src/components/inputs/field-styles'
import { StyledInputField } from '../../input-field'
import { StyledSelectAutocomplete } from '../../select-autocomplete'
import type { StyledDynamicSelectProps, DynamicSelectOption, StyledDynamicSelectComponent } from '../types'
import { LoadingIcon, PlusIconCircle, CheckIcon } from 'src/components/icons'
import { DynamicInteractiveChipGroup } from './DynamicInteractiveChipGroup'
import { DynamicSelectTitle } from './DynamicSelectTitle'
import { forwardRef, useCallback, useState } from 'react'
import { cn } from 'src/helpers/cn'

export const DynamicSelectAutocomplete = forwardRef(
    <TOption extends DynamicSelectOption>(
        props: StyledDynamicSelectProps<TOption>,
        ref: React.Ref<HTMLInputElement>,
    ) => {
        const [open, setOpen] = useState(false)

        const {
            options,
            dataTest,
            value,
            readOnly,
            multiple,
            required,
            onChange,
            size,
            rowSize = 'compact',
            title,
            titleSize,
            width = 'full',
            noOptionsText,
            placeholder,
            disabled,
            helperText,
            disableHelperText,
            error,
            valueKey = 'value',
            labelKey = 'label',
            renderLabel,
            getOptionTooltip,
            startAdornment,
            autocompleteProps,
            loading,
            maxTags,
            onFocus,
            onBlur,
            locale,
        } = props
        const getOptionLabel = (option: TOption | string) => {
            if (typeof option === 'object') {
                return option?.[labelKey as keyof TOption]?.toString() ?? ''
            }
            return option?.toString() ?? ''
        }

        const getOptionValue = useCallback(
            (option: TOption | null) => {
                if (typeof option === 'object') return option?.[valueKey as keyof TOption]
                return option
            },
            [valueKey],
        )

        const isOptionEqualToValue = useCallback(
            // Compare by resolved value for BOTH primitives and objects. The old `typeof value ===
            // 'string' → false` short-circuit broke primitive-string options (documented as supported):
            // every check returned false, so nothing ever read as selected and re-selecting duplicated.
            // `getOptionValue` already returns the primitive as-is, so string===string works; an object
            // option vs a stray typed string still compares unequal (its valueKey never equals the string).
            (option: TOption, value: TOption | string): boolean =>
                getOptionValue(option) === getOptionValue(value as TOption),
            [getOptionValue],
        )

        const getOptionValueText = (option: TOption | null): string => {
            const optionValue = getOptionValue(option)

            if (optionValue == null) {
                return ''
            }

            if (
                typeof optionValue === 'string' ||
                typeof optionValue === 'number' ||
                typeof optionValue === 'boolean'
            ) {
                return String(optionValue)
            }

            return option == null ? '' : getOptionLabel(option)
        }

        const handleOpen = useCallback(
            (event?: React.SyntheticEvent) => {
                setOpen(true)
                autocompleteProps?.onOpen?.(event)
            },
            [autocompleteProps],
        )

        const handleClose = useCallback(
            (event?: React.SyntheticEvent, reason?: string) => {
                setOpen(false)
                autocompleteProps?.onClose?.(event, reason)
            },
            [autocompleteProps],
        )

        if (multiple && readOnly) return <DynamicInteractiveChipGroup<TOption> {...props} />

        const titleId = title ? `${dataTest}-title` : undefined

        return (
            <div className='ui:flex ui:flex-col ui:gap-y-1' data-field-width={width} style={fieldWidthStyle(width)}>
                <DynamicSelectTitle id={titleId} title={title} titleSize={titleSize} />
                <StyledSelectAutocomplete<TOption, boolean, boolean, false>
                    open={open}
                    onOpen={handleOpen}
                    onClose={handleClose}
                    disableCloseOnSelect={multiple}
                    dataTest={dataTest}
                    pickerTitle={title}
                    locale={locale}
                    disabled={Boolean(disabled) || Boolean(loading)}
                    noOptionsText={noOptionsText}
                    loading={loading}
                    readOnly={readOnly}
                    value={value}
                    size={size}
                    rowSize={rowSize}
                    disableClearable={required}
                    options={options}
                    fullWidth
                    classes={{
                        listbox: 'ui:max-h-[300px]',
                    }}
                    getOptionLabel={autocompleteProps?.getOptionLabel ?? getOptionLabel}
                    onChange={(_, value) => {
                        if (multiple) {
                            onChange(value as TOption[] | null)
                        } else {
                            onChange(value as TOption | null)
                        }
                    }}
                    filterSelectedOptions={false}
                    isOptionEqualToValue={autocompleteProps?.isOptionEqualToValue ?? isOptionEqualToValue}
                    autoHeight
                    multiple={multiple}
                    renderValue={
                        multiple
                            ? (tagValues) => {
                                  if (!Array.isArray(tagValues)) return null
                                  const typedValues = tagValues
                                  const limit = maxTags ?? options.length
                                  const limitedTags = typedValues.slice(0, limit)
                                  const remainingCount = typedValues.length - limit
                                  // Return the chips as an ARRAY (not a wrapping <div>) so the field
                                  // treats them as its adornment list — the shell then flex-wraps and
                                  // grows to the chips' real height (incl. wrapped multi-line labels),
                                  // instead of pinning them absolutely inside a fixed 40px row.
                                  return [
                                      ...limitedTags.map((option) => (
                                          <StyledChip
                                              key={getOptionValueText(option)}
                                              dataTest={`${getOptionValueText(option)}-chip`}
                                              readOnly={readOnly}
                                              variant='outlined'
                                              label={renderLabel ? renderLabel(option) : getOptionLabel(option)}
                                              classes={{
                                                  root: 'ui:h-fit ui:w-fit ui:min-h-[32px]',
                                                  label: 'ui:block ui:whitespace-normal',
                                              }}
                                              disabled={Boolean(disabled) || Boolean(loading)}
                                              deleteButtonTabIndex={-1}
                                              onDelete={() => {
                                                  if (!Array.isArray(value)) return
                                                  const newValues = value.filter(
                                                      (v) => !isOptionEqualToValue(v, option),
                                                  )
                                                  onChange(newValues)
                                              }}
                                          />
                                      )),
                                      remainingCount > 0 ? (
                                          <StyledChip
                                              key='remaining-count'
                                              dataTest='remaining-count-tag-chip'
                                              label={`+${remainingCount}`}
                                              variant='outlined'
                                              tabIndex={-1}
                                              onClick={handleOpen}
                                          />
                                      ) : null,
                                  ]
                              }
                            : undefined
                    }
                    popupIcon={
                        loading ? (
                            <LoadingIcon height={24} width={24} />
                        ) : multiple ? (
                            <PlusIconCircle height={24} width={24} />
                        ) : undefined
                    }
                    renderOption={(props, option, state) => {
                        const disabled = typeof option === 'object' ? !!option?.disabled : false
                        const tooltipTitle = getOptionTooltip ? getOptionTooltip(option) : null
                        // Focus stays on the input (aria-activedescendant), so a disabled option's reason
                        // is wired as its description and its tooltip opens while the keyboard is on it
                        // (disabled-states DIS-2); hover still opens it as before.
                        const reasonId = disabled && tooltipTitle ? `${props.id}-reason` : undefined
                        const tooltipOpen = reasonId && props['data-active'] !== undefined ? true : undefined
                        // aria-hidden keeps the reason out of the option's name; aria-describedby still reads it.
                        const reason = reasonId && (
                            <span id={reasonId} className='ui:sr-only' aria-hidden='true'>
                                {tooltipTitle}
                            </span>
                        )

                        if (multiple) {
                            // Reuse the selected flag the autocomplete already computed for this row
                            // instead of re-scanning `value` per option (avoids O(options × selected)).
                            const isSelected = state.selected
                            return (
                                // This <li role='option'> is a combobox descendant, not independently
                                // focusable (no tabIndex). Keyboard selection is handled centrally on the
                                // input via aria-activedescendant + Enter (see StyledSelectAutocomplete's
                                // handleKeyDown); onClick here is mouse-only.
                                // `props.role`/`props['aria-selected']` (from StyledSelectAutocomplete's
                                // OptionLiProps) are invisible to static a11y analysis inside the spread —
                                // restate them literally so `aria-disabled` is validated against `option`
                                // (which supports it, unlike the <li>'s implicit `listitem` role) and
                                // `role-has-required-aria-props` sees `aria-selected` is present.
                                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                                <li
                                    {...props}
                                    role='option'
                                    aria-selected={isSelected}
                                    key={props.id}
                                    onClick={!disabled ? props.onClick : undefined}
                                    className={cn(
                                        // Figma Menus item: Body Base 16/lh24. Row density: 'compact'
                                        // = 40px (default), 'regular' = 48px.
                                        'asma-touch-ready ui:text-delta-800 ui:aria-selected:bg-gama-50 ui:hover:bg-delta-50 ui:relative ui:box-border ui:flex ui:cursor-pointer ui:items-center ui:bg-white ui:py-2 ui:text-base',
                                        // Figma picker row (several choices, ASMA-8468): a 40 px checkbox
                                        // cell from the list's 16 px inset, label at 40 px — the 36 px
                                        // cell here, moved 2 px in. The list sets the right inset.
                                        state.inPicker ? 'ui:gap-x-0.5 ui:pl-0.5' : 'ui:gap-x-1 ui:px-2',
                                        rowSize === 'regular' ? 'ui:min-h-12' : 'ui:min-h-10',
                                        disabled
                                            ? 'ui:bg-delta-50 ui:aria-selected:!bg-delta-50 ui:hover:!bg-delta-50 ui:cursor-not-allowed ui:**:cursor-not-allowed'
                                            : // ASMA-9003: the menu item's pressed look, as on StyledSelectAutocomplete's rows; the
                                              // accent turns the box gama-700. @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
                                              'ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role][aria-selected]]:bg-gama-200 ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
                                    )}
                                    aria-disabled={disabled}
                                    aria-describedby={reasonId}
                                >
                                    {reason}
                                    {props['data-active'] !== undefined && (
                                        <span
                                            aria-hidden='true'
                                            className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
                                        />
                                    )}
                                    <StyledTooltip arrow title={tooltipTitle} open={tooltipOpen}>
                                        <>
                                            <StyledCheckbox
                                                disabled={disabled}
                                                dataTest={`${getOptionValueText(option)}-checkbox`}
                                                size='small'
                                                // Pure state indicator: the row `<li>` owns selection and
                                                // carries the real accessible state via `aria-selected`
                                                // (set above). `decorative` renders no <input> at all — a
                                                // real one (even inert-ed with aria-hidden/tabIndex) is
                                                // still a genuine axe `nested-interactive` violation.
                                                decorative
                                                // No 38px hover wrapper: it would push the row past 40px.
                                                hideWrapper
                                                className='ui:min-w-[36px]'
                                                checked={isSelected}
                                            />
                                            {renderLabel ? (
                                                renderLabel(option)
                                            ) : (
                                                // Two lines, then ellipsis (ASMA-7847). Unclamped,
                                                // a long name grew the row without limit. The
                                                // full-screen picker shows the whole label (ASMA-8468).
                                                <span
                                                    className={cn(
                                                        !state.inPicker && 'ui:line-clamp-2',
                                                        'ui:h-fit ui:min-w-0 ui:flex-1 ui:text-base ui:wrap-break-word',
                                                    )}
                                                >
                                                    {getOptionLabel(option)}
                                                </span>
                                            )}
                                        </>
                                    </StyledTooltip>
                                </li>
                            )
                        }

                        const isSelected = state.selected

                        return (
                            // See the `multiple` branch above: not independently focusable, keyboard
                            // selection handled centrally via aria-activedescendant + Enter; role and
                            // aria-selected restated literally (both hidden inside the {...props} spread).
                            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                            <li
                                {...props}
                                role='option'
                                aria-selected={isSelected}
                                key={props.id}
                                className={cn(
                                    // Figma Menus item: Body Base 16/lh24. Row density: 'compact' =
                                    // 40px (default), 'regular' = 48px.
                                    'asma-touch-ready ui:group/option ui:text-delta-800 ui:aria-selected:bg-gama-50 ui:hover:bg-delta-50 ui:relative ui:box-border ui:flex ui:cursor-pointer ui:items-center ui:gap-x-1 ui:px-2 ui:py-2 ui:text-base',
                                    rowSize === 'regular' ? 'ui:min-h-12' : 'ui:min-h-10',
                                    disabled
                                        ? 'ui:bg-delta-50 ui:aria-selected:!bg-delta-50 ui:hover:!bg-delta-50 ui:cursor-not-allowed ui:**:cursor-not-allowed'
                                        : // ASMA-9003: the menu item's pressed look, as on StyledSelectAutocomplete's rows.
                                          // @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
                                          'ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role][aria-selected]]:bg-gama-200 ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
                                )}
                                onClick={!disabled ? props.onClick : undefined}
                                aria-disabled={disabled}
                                aria-describedby={reasonId}
                            >
                                {reason}
                                {props['data-active'] !== undefined && (
                                    <span
                                        aria-hidden='true'
                                        className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
                                    />
                                )}
                                <StyledTooltip arrow title={tooltipTitle} open={tooltipOpen}>
                                    <>
                                        {/* `flex` in the picker: an inline icon grows the row to 43 px. */}
                                        <span className={cn('ui:w-5 ui:min-w-5', state.inPicker && 'ui:flex')}>
                                            {isSelected && (
                                                <CheckIcon
                                                    className='ui:text-gama-500 ui:group-data-[pressed]/option:text-gama-700 ui:size-5 ui:min-h-5 ui:min-w-5 ui:group-data-press-released/option:transition-colors ui:group-data-press-released/option:duration-150 ui:group-data-press-released/option:ease-[ease-out]'
                                                    height={20}
                                                    width={20}
                                                />
                                            )}
                                        </span>
                                        {renderLabel ? (
                                            renderLabel(option)
                                        ) : (
                                            // Two lines, then ellipsis (ASMA-7847). Unclamped,
                                            // a long name grew the row without limit. The
                                            // full-screen picker shows the whole label (ASMA-8468).
                                            <span
                                                className={cn(
                                                    !state.inPicker && 'ui:line-clamp-2',
                                                    'ui:min-w-0 ui:flex-1 ui:text-base ui:wrap-break-word',
                                                )}
                                            >
                                                {getOptionLabel(option)}
                                            </span>
                                        )}
                                    </>
                                </StyledTooltip>
                            </li>
                        )
                    }}
                    renderInput={(params) => (
                        <StyledInputField
                            dataTest={`${dataTest}-input-field`}
                            {...params}
                            inputRef={ref}
                            error={error}
                            helperText={disableHelperText ? undefined : helperText}
                            reserveHelperText={disableHelperText ? false : error !== undefined}
                            variant='outlined'
                            label=''
                            placeholder={placeholder}
                            readOnly={readOnly}
                            onFocus={onFocus}
                            onBlur={onBlur}
                            onKeyDown={params.onKeyDown}
                            // Always off: this input owns its own option list, so the browser's
                            // form-history dropdown would cover it — same as `StyledSelectAutocomplete`
                            // and MUI's `useAutocomplete`. (The previous `typingDisabled ? 'off' : 'on'`
                            // conflated this with MUI `Autocomplete`'s boolean `autoComplete` prop,
                            // which means inline completion of the typed value — a different feature.)
                            autoComplete='off'
                            slotProps={{
                                ...params.slotProps,
                                input: {
                                    ...(params.slotProps?.input ?? {}),
                                    startAdornment:
                                        startAdornment ??
                                        (params.slotProps?.input as { startAdornment?: React.ReactNode } | undefined)
                                            ?.startAdornment,
                                },
                                htmlInput: {
                                    ...(params.slotProps?.htmlInput ?? {}),
                                    // `title` above renders as a plain <span> (not a real <label>, by
                                    // design — it sits above the field, not as a floating label) with no
                                    // programmatic connection to the input otherwise: `label=''` above
                                    // means the field's own aria-label fallback never fires either, so
                                    // without this the input has NO accessible name at all despite the
                                    // visible title (axe `label`, the single largest violation source
                                    // in this component's stories).
                                    ...(titleId ? { 'aria-labelledby': titleId } : {}),
                                },
                            }}
                        />
                    )}
                    {...autocompleteProps}
                />
            </div>
        )
    },
) as StyledDynamicSelectComponent
