import React, { useEffect, useId, useRef, type ChangeEvent, type MutableRefObject, type ReactNode } from 'react'
import { useHelperSlot } from 'src/helpers/useHelperSlot'
import { CharacterCounter } from 'src/helpers/CharacterCounter'
import { resizeWithoutScrollJump } from 'src/helpers/resizeWithoutScrollJump'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { cn } from 'src/helpers/cn'
import { consumerOverrides } from 'src/helpers/classOverride'
import { consumerSizesField, fieldWidthStyle, type FieldWidth } from '../field-styles'
import styles from './StyledTextarea.module.scss'

export interface TextareaCommonProps {
    id?: string
    /** @figmaProp Filled — the field text (Body Base 16/lh24, delta-800). */
    value?: string
    /** @figmaProp Title (Body Base SemiBold 16, delta-800) above the field. */
    label?: ReactNode
    labelClassName?: string
    /** @figmaProp Description / helper text (Helper 14/lh20, delta-600). */
    description?: ReactNode
    reserveHelperText?: boolean
    containerClassName?: string
    className?: string
    dataTest?: string
    /**
     * Field width pattern step; a text area is Full. A width or max-width class in `containerClassName`
     * takes precedence over it.
     */
    width?: FieldWidth
    /** Language of the character counter. */
    locale?: UiCoreLocale
}

export interface TextAreaNotEditableProps {
    variant?: 'not_editable' | 'view_only'
    minRows?: never
    maxRows?: never
    disabled?: never
    placeholder?: never
    error?: never
    errorMessage?: never
    onChange?: never
    maxLength?: never
    counter?: never
    refLink?: never
    counterLimit?: never
}

export interface TextAreaActiveProps {
    variant?: 'active'
    minRows?: number
    maxRows?: number
    /** @figmaProp State = true→"Disabled" (delta-300 border/text) */
    disabled?: boolean
    /** @figmaProp Placeholder text (resting, delta-500) */
    placeholder?: string
    onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
    /** @figmaProp State = true→"Error" (border/text error-500) */
    error?: boolean
    errorMessage?: string
    maxLength?: number
    counter?: boolean
    refLink?: MutableRefObject<HTMLTextAreaElement | null> | null | undefined
    counterLimit?: number
}
type TextareaConditionalProps = TextAreaActiveProps | TextAreaNotEditableProps
type StyledTextAreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> &
    TextareaCommonProps &
    TextareaConditionalProps

type TextareaTypes = 'active' | 'error'
type textTypes = 'active' | 'error' | 'disabled'

/**
 * Sizes an auto-growing textarea to a whole number of rows between `minRows` and `maxRows`.
 * Returns the border-box width it measured at, or 0 when the field is not laid out (display:none
 * ancestor): then `scrollHeight` is 0, so the last good height is kept until it is shown again.
 */
const sizeToContent = (textArea: HTMLTextAreaElement, minRows: number, maxRows: number): number => {
    const width = textArea.offsetWidth
    if (width === 0) return 0
    const computedStyle = window.getComputedStyle(textArea)
    const rowHeight = parseFloat(computedStyle.lineHeight) || 24
    const paddingTop = parseFloat(computedStyle.paddingTop)
    const paddingBottom = parseFloat(computedStyle.paddingBottom)

    // Measure the natural content height, then size to a whole number of rows clamped to
    // [minRows, maxRows]. `scrollHeight` already includes BOTH paddings — the box is `border-box`,
    // so `rows*rowHeight + paddingTop + paddingBottom` is the exact height (no extra bottom gap,
    // and short text keeps the minRows height instead of collapsing/resizing on the first line).
    // The container keeps its height during the collapse, so the page does not scroll (ASMA-9033).
    resizeWithoutScrollJump(textArea, () => {
        textArea.style.height = 'auto'
        const contentHeight = textArea.scrollHeight - paddingTop - paddingBottom
        const contentRows = Math.max(1, Math.ceil(contentHeight / rowHeight))
        const rows = Math.min(Math.max(contentRows, minRows), maxRows)
        textArea.style.height = `${rows * rowHeight + paddingTop + paddingBottom}px`
    })
    return width
}

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#15561-37391
 * Figma has no standalone "Text area" component — a multiline text control inherits the **Input
 * field** outlined styling (shared with `StyledInputField`/`field-styles`): radius 4, field text
 * **Body Base 16/lh24 delta-800**; border **enabled delta-500 #7a899e**, **hover gama-300 #60bdbd
 * (2px)**, **focus 3px `color.focus.ring`**, **error error-500 #e10700**, **error + focus 3px
 * error-500**, **disabled delta-300**.
 * Title = **Body Base SemiBold 16 delta-800**; description/helper = **Helper 14/lh20 delta-600**.
 * State (Enabled/Hover/Focus/Error/Disabled) ← native + `error`/`disabled`; the `not_editable`/
 * `view_only` variants are the read-only presentations. Colours live in the textarea-only
 * `--colors-input-*` token layer (now referencing the semantic delta/gama tokens, so all themes
 * recolour). Non-annotated props are behavioral.
 *
 * Developer: bularga.alexandru@carasent.com
 *
 * Custom props:
 * @figmaProp variant — active (editable field) | view_only | not_editable (read-only presentations)
 * @figmaProp error — State = true→"Error" (border/text error-500)
 * @param variant -  'not_editable' | 'view_only' | 'active'
 * @param error -  boolean
 * @param errorMessage -  string
 * @param minRows -  number
 * @param maxRows -  number
 * @param counter -  number
 * @param maxLength -  number
 * @param refLink -  ref to component
 * @param dataTest -  data-test tag
 *
 */
export const StyledTextarea: React.FC<StyledTextAreaProps> = ({
    id,
    variant = 'active',
    label = '',
    labelClassName = '',
    description = '',
    reserveHelperText,
    value = '',
    minRows = 3,
    maxRows = Infinity,
    disabled,
    error,
    errorMessage,
    containerClassName = '',
    className = '',
    maxLength = Infinity,
    counter,
    refLink,
    dataTest,
    counterLimit,
    width = 'full',
    locale,
    ...otherProps
}) => {
    const textAreaInnerRef = useRef<HTMLTextAreaElement>(null)
    const textAreaRef = refLink ?? textAreaInnerRef
    // WID-12: a limit always shows its count, unless the caller opts out with `counter={false}`.
    const counterLimitResolved = counterLimit ?? (Number.isFinite(maxLength) ? maxLength : undefined)
    const counterEnabled = counter !== false && Boolean(counterLimitResolved)

    const descriptionId = useId()
    const counterId = useId()
    const internalId = useId()
    const textAreaId = id ?? internalId
    const helperMessage = error ? errorMessage : description
    const { show: showHelperSlot, role: helperAlertRole } = useHelperSlot('StyledTextarea', error, helperMessage, reserveHelperText)

    // `maxRows` below `minRows` wins.
    const floorRows = Math.min(minRows, maxRows)
    // Border-box width at the last measurement; 0 while not laid out (display:none ancestor).
    const lastMeasuredWidth = useRef(0)

    useEffect(() => {
        const textArea = textAreaRef.current
        if (!textArea) return
        lastMeasuredWidth.current = sizeToContent(textArea, floorRows, maxRows)
    }, [textAreaRef, value, floorRows, maxRows, counterEnabled])

    // Zoom, rotating a phone or resizing the window changes the width, not the text: the text re-wraps onto
    // more lines, so measure again or the field scrolls inside itself (MLF-1). A late font swap does the same.
    useEffect(() => {
        const textArea = textAreaRef.current
        if (!textArea || typeof ResizeObserver === 'undefined') return

        const resize = (): void => {
            lastMeasuredWidth.current = sizeToContent(textArea, floorRows, maxRows)
        }
        let frame = 0
        const observer = new ResizeObserver(() => {
            // Our own height changes also fire this; only a border-box width change can re-wrap the text.
            if (textArea.offsetWidth === lastMeasuredWidth.current) return
            // Deferred a frame: resizing the observed node inside its own callback triggers the browser's
            // "ResizeObserver loop" error.
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(resize)
        })
        observer.observe(textArea)
        document.fonts?.addEventListener('loadingdone', resize)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            document.fonts?.removeEventListener('loadingdone', resize)
        }
        // `variant` mounts or unmounts the textarea, so the observer must follow it.
    }, [textAreaRef, floorRows, maxRows, variant])

    const textareaType: TextareaTypes = error ? 'error' : 'active'

    const textType: textTypes = error ? 'error' : disabled ? 'disabled' : 'active'

    // The associated <label> contributes no accessible name when `label` is left empty (a
    // supported, label-less state) — fall back to the description, then the placeholder, so the
    // field still has a real name instead of only a `title` attribute (axe `label-title-only`).
    const hasVisibleLabel = typeof label !== 'string' || label.trim() !== ''
    const fallbackName = hasVisibleLabel
        ? undefined
        : typeof description === 'string' && description.trim() !== ''
          ? description
          : otherProps.placeholder

    return (
        <div
            // ASMA-9277: a consumer display/width class in `containerClassName` (`hidden`, `w-full`) replaces these.
            className={cn(
                'ui:relative ui:flex-col ui:gap-1',
                !consumerOverrides(containerClassName, 'display') && 'ui:flex',
                containerClassName,
            )}
            data-testid={dataTest}
            data-field-width={width}
            style={consumerSizesField(containerClassName) ? undefined : fieldWidthStyle(width)}
        >
            <label htmlFor={textAreaId} className={`${styles['label']} ${styles[textType]} ${labelClassName}`}>
                {label}
            </label>
            {showHelperSlot && (
                <span
                    id={descriptionId}
                    role={helperAlertRole}
                    className={`${styles['description']} ${styles[textType]} ui:min-h-[24px]`}
                >
                    {helperMessage}
                </span>
            )}
            {variant === 'view_only' ? (
                <div className='ui:font-roboto ui:text-delta-700 ui:pt-3 ui:text-base ui:font-normal'>{value}</div>
            ) : variant === 'not_editable' ? (
                <div className='ui:bg-delta-50 ui:font-roboto ui:text-delta-700 ui:rounded-[4px] ui:p-3 ui:text-base ui:font-normal'>{value}</div>
            ) : (
                <textarea
                    {...otherProps}
                    aria-describedby={
                        [showHelperSlot ? descriptionId : null, counterEnabled ? counterId : null]
                            .filter(Boolean)
                            .join(' ') || undefined
                    }
                    aria-invalid={error}
                    aria-label={otherProps['aria-label'] ?? fallbackName}
                    id={textAreaId}
                    ref={textAreaRef}
                    className={`${styles['textarea']} ${styles[textareaType]} ${className}`}
                    wrap='soft'
                    value={value}
                    disabled={disabled}
                    maxLength={maxLength}
                />
            )}
            {counterEnabled && counterLimitResolved && variant === 'active' ? (
                <CharacterCounter
                    id={counterId}
                    length={value.length}
                    limit={counterLimitResolved}
                    locale={locale}
                />
            ) : null}
        </div>
    )
}
