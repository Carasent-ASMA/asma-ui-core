import { CloseIcon, SearchIcon, type TextFieldProps } from 'asma-ui-core'
import type { FC } from 'react'
import { useState, type ComponentProps } from 'react'
import { cn } from 'src/helpers/cn'
import { StyledInputField } from '../input-field/StyledInputField'

export type StyledSearchFieldProps = ComponentProps<typeof StyledInputField> & {
    label: Required<TextFieldProps['label']>
}

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#28496-138521 (rest) · #27857-162809 (focused/filled)
 * Figma Search field: at rest the label is an in-field placeholder (Body Base 16, placeholder
 * delta-500) with Icon-left (8px + 24px icon + 8px) inside the 40px outlined field — no floating
 * label. On focus/filled the icon hides, the label floats (Small 12, gama-500), and a clear icon
 * may appear on the right.
 */
export const StyledSearchField: FC<StyledSearchFieldProps> = ({
    value,
    onClear,
    label,
    onFocus,
    onBlur,
    slotProps,
    ...props
}) => {
    const [isFocused, setIsFocused] = useState<boolean>(false)

    const hasInteraction = isFocused || value
    const placeholderText = typeof label === 'string' ? label : undefined

    return (
        <div className='ui:relative ui:w-full'>
            <StyledInputField
                size='small'
                variant='outlined'
                // Field width pattern §10: the search field keeps its label inside the field.
                labelPlacement='floating'
                value={value}
                reserveHelperText={false}
                // Figma: floating label only when focused/filled; at rest the label string is the placeholder.
                label={hasInteraction ? label : undefined}
                placeholder={!hasInteraction ? placeholderText : undefined}
                onFocus={(event) => {
                    setIsFocused(true)
                    onFocus?.(event)
                }}
                onBlur={(event) => {
                    setIsFocused(false)
                    onBlur?.(event)
                }}
                // Merged, not spread over. `slotProps` is destructured out of the rest props on
                // purpose: `{...props}` below would otherwise replace this whole object, and a
                // consumer passing only `slotProps.htmlInput` would silently lose the clear button,
                // the search icon and the input padding along with it.
                slotProps={{
                    ...slotProps,
                    htmlInput: {
                        // When the visible label is hidden, keep an accessible name on the control.
                        'aria-label': !hasInteraction ? placeholderText : undefined,
                        ...slotProps?.htmlInput,
                        style: {
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            ...(value ? { paddingRight: 40 } : {}),
                            ...slotProps?.htmlInput?.style,
                        },
                    },
                    input: {
                        endAdornment: value ? (
                            // Native <button>: icon-only, was a <div onClick> with no accessible name or
                            // keyboard access.
                            <button
                                type='button'
                                aria-label='Clear'
                                data-testid='styled-search-clear-icon'
                                className={cn(
                                    // ASMA-8220 (TB-14): no pressed state → pressable. No hit-area:
                                    // a 44px overlay on this 24px button would extend back over the
                                    // input text and steal taps meant to place the caret.
                                    'asma-pressable',
                                    'ui:bg-delta-50 ui:cursor-pointer ui:rounded-full ui:border-0',
                                    'ui:flex ui:items-center ui:justify-center',
                                    'ui:transform-gpu ui:transition-all ui:duration-300 ui:ease-in-out',
                                    value ? 'ui:scale-100 ui:opacity-100' : 'ui:pointer-events-none ui:scale-75 ui:opacity-0',
                                    props.readOnly && 'ui:translate-x-[-6.5px]',
                                )}
                                style={{
                                    width: 24,
                                    height: 24,
                                    flexShrink: 0,
                                }}
                                onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    onClear?.()
                                }}
                            >
                                <CloseIcon
                                    width={20}
                                    height={20}
                                    color='var(--colors-delta-700)'
                                    className='ui:pointer-events-none'
                                />
                            </button>
                        ) : null,
                        startAdornment: !hasInteraction ? (
                            <span data-testid='styled-search-icon' className='ui:flex ui:items-center'>
                                <SearchIcon
                                    width={24}
                                    height={24}
                                    color='var(--colors-delta-700)'
                                    className='ui:pointer-events-none'
                                />
                            </span>
                        ) : undefined,
                        ...slotProps?.input,
                    },
                }}
                {...props}
                // Narrower than a phone: never wider than its container (the width is a fixed 160px by default).
                className={cn('ui:max-xs:max-w-full', props.className)}
                sx={{
                    width: props.fullWidth ? '100%' : 'var(--dynamic-toolbar-search-width, 160px)',
                    // Toolbars are outside the form column (pattern §11 Q7), so the Full cap does not apply.
                    maxWidth: 'none',
                    ...(props.sx as object),
                }}
            />
        </div>
    )
}
