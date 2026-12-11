import { useMergeRefs } from '@floating-ui/react'
import {
    Children,
    useCallback,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ChangeEvent,
    type CSSProperties,
    type FocusEvent,
    type HTMLAttributes,
    type InputHTMLAttributes,
    type ReactElement,
    type ReactNode,
    type Ref,
    type TextareaHTMLAttributes,
} from 'react'
import { StyledTooltip } from 'src/components/data-display/tooltip/StyledTooltip'
import { CloseIcon, LockIcon } from 'src/components/icons'
import { cn } from 'src/helpers/cn'
import { CharacterCounter } from 'src/helpers/CharacterCounter'
import { consumerOverrides } from 'src/helpers/classOverride'
import { HelperRow } from 'src/helpers/HelperRow'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { resolveSx } from 'src/helpers/sx'
import { resizeWithoutScrollJump } from 'src/helpers/resizeWithoutScrollJump'
import { useHelperRowBudget } from 'src/helpers/useHelperRowBudget'
import { useHelperSlot } from 'src/helpers/useHelperSlot'
import {
    consumerSizesField,
    fieldLabelAboveClass,
    fieldWidthStyle,
    floatingLabelClass,
    floatingLabelLayoutStyle,
    notchedLegendClass,
    notchedOutlineClass,
    singleLineInputLayoutStyle,
    singleLineShellLayoutStyle,
    type FieldLabelPlacement,
    type FieldSize,
    type FieldWidth,
} from '../field-styles'
import styles from './StyledInputField.module.scss'

interface InputSlot {
    startAdornment?: ReactNode
    endAdornment?: ReactNode
    className?: string
    style?: CSSProperties
    // MUI's input slot ref lands on the InputBase root (a div); allow either.
    ref?: Ref<HTMLInputElement | HTMLDivElement>
    [key: string]: unknown
}

type HtmlInputSlot = InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#15561-37391
 * Figma "Input field" component. The Figma **State** property (Enabled/Hovered/Active-Focused/
 * Error/Disabled/Read only) is driven by native focus/hover + the `error`/`disabled`/`readOnly`
 * props; **Filled** (on/off) is derived from `value`/`defaultValue`. **Unify** and **Mixed state**
 * are Figma-authoring properties with no React counterpart. Non-annotated props are behavioral /
 */
export interface StyledInputFieldProps {
    /** @figmaProp none — test hook */
    dataTest: string
    /** @figmaProp Label element */
    label?: ReactNode
    /**
     * `above` (default): the label sits above the field and wraps. `floating`: inside the field, only
     * where a label above has no room, such as the search field (field width pattern §10).
     */
    labelPlacement?: FieldLabelPlacement
    /** @figmaProp Filled = (value != '')→"on" | else→"off" */
    value?: string | number
    /** @figmaProp Filled = (defaultValue != '')→"on" | else→"off" */
    defaultValue?: string | number
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void
    onBlur?: (event: FocusEvent<HTMLInputElement>) => void
    onFocus?: (event: FocusEvent<HTMLInputElement>) => void
    /** @figmaProp State = true→"Error" */
    error?: boolean
    /** @figmaProp Helper text element */
    helperText?: ReactNode
    reserveHelperText?: boolean
    expandHelperText?: boolean
    /** Character limit; also readable from `slotProps.htmlInput.maxLength`. */
    maxLength?: number
    /**
     * Count against `maxLength`, on by default whenever the field has a limit (WID-12). Pass `false`
     * for a fixed format such as a postal code, whose length the label or hint already states.
     */
    counter?: boolean
    /** Language of the counter text. */
    locale?: UiCoreLocale
    /** @figmaProp State = true→"Disabled" */
    disabled?: boolean
    /** @figmaProp State = true→"Read only" */
    readOnly?: boolean
    /**
     * @figmaProp State = set→"Locked". A field the user normally edits here whose editing is paused
     * for now (disabled-states DIS-9): read-only, with a lock icon at the end, the default cursor and a
     * focus ring. The reason opens on hover, focus and tap and is the field's description.
     */
    lockedReason?: ReactNode
    /**
     * @figmaProp State = set→"Read only". A single value inside a form the user is editing that they
     * cannot change here but can change elsewhere (disabled-states DIS-6): text-like, without border or
     * fill, focusable and selectable with a focus ring and the default cursor. The reason says where it
     * can be changed; it opens on hover, focus and tap and is the field's description. `lockedReason` wins.
     */
    readOnlyReason?: ReactNode
    required?: boolean
    allowClear?: boolean
    onClear?: () => void
    type?: string
    placeholder?: string
    name?: string
    id?: string
    /**
     * Standard HTML `autocomplete`. Left unset the browser decides, which is what a plain text field
     * wants; a component that owns its own suggestion list (a combobox) must pass `'off'` so the
     * browser's dropdown doesn't cover it. Also readable from `slotProps.htmlInput.autoComplete`.
     */
    autoComplete?: string
    autoFocus?: boolean
    multiline?: boolean
    rows?: number
    minRows?: number
    maxRows?: number
    size?: FieldSize
    /** Accepted for API parity; the design always renders outlined. */
    variant?: string
    /**
     * Field width pattern step, `width: 100%; max-width: <step>`. Full fills the form column. A width or
     * max-width class in `className` takes precedence over it.
     */
    width?: FieldWidth
    /** @deprecated Fields are Full by default; use `width`. */
    fullWidth?: boolean
    className?: string
    style?: CSSProperties
    sx?: unknown
    inputRef?: Ref<HTMLInputElement | HTMLTextAreaElement>
    slotProps?: {
        input?: InputSlot
        htmlInput?: HtmlInputSlot
        inputLabel?: HTMLAttributes<HTMLLabelElement> & Record<string, unknown>
        formHelperText?: { sx?: unknown; className?: string; hideErrorIcon?: boolean }
    }
    /** Legacy MUI adornment slot (still used by ~22 call sites). */
    InputProps?: InputSlot
    onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void
    /** Forwarded to the field root (MUI `TextField` parity); e.g. to stop clicks bubbling to a sortable header. */
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void
}

// The outline is a later sibling of the `peer` input. A read-only field gets no focused state, so a
// locked one draws the field focus ring itself (WCAG 2.4.7).
const LOCKED_FOCUS_RING =
    'ui:peer-focus-visible:border-focus-ring ui:peer-focus-visible:shadow-[inset_0_0_0_2px_var(--colors-focus-ring)]'

// A read-only value has no outline; only the focus ring shows, a little outside the text.
const READ_ONLY_VALUE_RING =
    'ui:pointer-events-none ui:absolute ui:-inset-1 ui:rounded ui:peer-focus-visible:shadow-[inset_0_0_0_2px_var(--colors-focus-ring)]'

const FieldReasonTooltip = ({ reason, children }: { reason: ReactNode; children: ReactElement }): JSX.Element =>
    reason === undefined ? (
        children
    ) : (
        <StyledTooltip title={reason} openOnTap persistentDescription>
            {children}
        </StyledTooltip>
    )

/**
 * Outlined text field with its label above it (replaces MUI `TextField`). Self-contained: manages its
 * own focus/value state to drive the shared field styling ([[field-styles]]); supports multiline,
 * start/end adornments, an optional clear button, and error/helper text. Public props preserved
 *
 * ponytail: `variant` is accepted but always renders outlined — a known ceiling; Chromatic in CI is
 * the visual gate. Multiline auto-grows between `minRows` and `maxRows` (a fixed `rows` pins the height)
 * and scrolls once the content exceeds the cap; `readOnly` ignores the cap and shows the whole value.
 */
export const StyledInputField = ({
    dataTest,
    label,
    labelPlacement = 'above',
    value,
    defaultValue,
    onChange,
    onBlur,
    onFocus,
    error,
    helperText,
    reserveHelperText,
    expandHelperText = true,
    maxLength,
    counter,
    locale,
    disabled,
    readOnly: readOnlyProp,
    lockedReason,
    readOnlyReason,
    required,
    allowClear,
    onClear,
    type = 'text',
    placeholder,
    name,
    id,
    autoComplete,
    autoFocus,
    multiline,
    rows,
    minRows,
    maxRows,
    size = 'medium',
    width = 'full',
    fullWidth: _fullWidth,
    className,
    style,
    sx,
    inputRef,
    slotProps,
    InputProps,
    onKeyDown,
    onClick,
    variant: _variant,
}: StyledInputFieldProps): JSX.Element => {
    const generatedId = useId()
    const fieldId = id ?? generatedId
    const helperId = `${fieldId}-helper-text`
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const lastMeasuredWidth = useRef(0)
    // Measures a custom end adornment (e.g. the autocomplete's clear + chevron) so the single-line
    // input can reserve exactly enough right padding — the fixed `data-end-adornment` 40px only fits
    // one icon, so wider adornments let long values scroll underneath them (ASMA select overflow).
    const endAdornmentRef = useRef<HTMLSpanElement | null>(null)
    const [endAdornmentPad, setEndAdornmentPad] = useState<number | undefined>(undefined)
    const [focused, setFocused] = useState(false)
    const [hasValueUncontrolled, setHasValueUncontrolled] = useState(defaultValue != null && defaultValue !== '')
    const [uncontrolledLength, setUncontrolledLength] = useState(String(defaultValue ?? '').length)

    const locked = Boolean(lockedReason) || lockedReason === 0
    const readOnlyValue = !locked && (Boolean(readOnlyReason) || readOnlyReason === 0)
    const readOnly = Boolean(readOnlyProp) || locked || readOnlyValue
    const isControlled = value !== undefined
    const hasValue = isControlled ? value !== '' && value != null : hasValueUncontrolled
    const disabledOrReadonly = Boolean(disabled) || Boolean(readOnly)

    const startAdornment = slotProps?.input?.startAdornment ?? InputProps?.startAdornment
    const hasStartAdornment = Children.count(startAdornment) > 0
    const isAdornmentList = hasStartAdornment && Array.isArray(startAdornment)
    // A chip list with no chips yet still arrives as an array (e.g. `[null]`), which counts as one child.
    const isEmptyAdornmentList = isAdornmentList && Children.toArray(startAdornment).length === 0
    const providedEndAdornment = slotProps?.input?.endAdornment ?? InputProps?.endAdornment
    const userEndAdornment = locked ? (
        <>
            {providedEndAdornment}
            <LockIcon width={24} height={24} className='ui:text-delta-700' />
        </>
    ) : (
        providedEndAdornment
    )
    const showClear = Boolean(allowClear && hasValue && !disabledOrReadonly)

    // The MUI input slot lets callers pass their own ref via `slotProps.htmlInput.ref` (Autocomplete
    // does this); prefer an explicit `inputRef`, else fall back to it.
    const { ref: htmlInputRef, ...htmlInputRest } = slotProps?.htmlInput ?? {}
    const resolvedRef = (inputRef ?? htmlInputRef) as Ref<HTMLInputElement & HTMLTextAreaElement>
    const { className: inputSlotClass, style: inputSlotStyle, ref: inputSlotRef } = slotProps?.input ?? {}
    const mergedInputSlotRef = useMergeRefs([inputSlotRef])
    const inputSlotOnMouseDown = slotProps?.input?.['onMouseDown'] as
        React.MouseEventHandler<HTMLDivElement> | undefined

    const inputSlotOnClick = slotProps?.input?.['onClick'] as React.MouseEventHandler<HTMLDivElement> | undefined
    const inputSlotClickProps = inputSlotOnClick ? { onClick: inputSlotOnClick } : {}

    // `autoComplete` and `name` may arrive either as a top-level prop or on the htmlInput slot, and the
    // slot is spread *before* the explicit keys below — so passing them bare would overwrite a slot
    // value with `undefined`. That is what silenced `StyledSelectAutocomplete`'s combobox `'off'` (it
    // declares it on the slot, as MUI's `useAutocomplete` did) and let the browser's form-history
    // dropdown open over its option list. Both matter to autofill: browsers key those entries on
    // `name`, falling back to `id`.
    const resolvedAutoComplete = autoComplete ?? htmlInputRest.autoComplete
    const resolvedName = name ?? htmlInputRest.name
    const controlId = htmlInputRest.id ?? fieldId
    const resolvedMaxLength = maxLength ?? htmlInputRest.maxLength
    const counterId = `${fieldId}-counter`
    const showCounter = counter !== false && Boolean(resolvedMaxLength) && !readOnlyValue
    const valueLength = isControlled ? String(value ?? '').length : uncontrolledLength

    const isFloatingLabel = labelPlacement === 'floating' && Boolean(label) && !readOnlyValue
    const shrink = focused || hasValue || hasStartAdornment

    // Sizes the multiline textarea and decides whether it scrolls.
    //  - editable + `rows`: height comes from the `rows` attribute (fixed cap).
    //  - editable + `maxRows`/`minRows`: auto-grow between the two bounds.
    //  - readOnly: ignores the cap and grows to the full value (MLF-2); `rows`/`minRows` stay as a floor.
    // Overflow is `hidden` while the content fits (no scrollbar flash during growth) and `auto` once the
    // content is taller than the box. Runs synchronously in a layout effect, so no intermediate frame is painted.
    const syncTextareaLayout = useCallback((): void => {
        const node = textareaRef.current
        if (!multiline || !node) return

        // 0 while not laid out (display:none ancestor). The observer below re-measures once it is shown.
        lastMeasuredWidth.current = node.offsetWidth

        // Not laid out (display:none ancestor): keep the last good height and scroll state. Recording
        // width 0 above means the observer re-measures when the field is shown again.
        if (lastMeasuredWidth.current === 0) return

        // Measure scrollbar-free so the result never depends on the previous overflow state.
        node.removeAttribute('data-scrollable')

        if (rows != null && !readOnly) {
            node.style.height = ''
        } else {
            // The shell keeps its height while the field collapses to measure, so the page does not
            // shrink and the scroll position does not move (ASMA-9033).
            const laidOut = resizeWithoutScrollJump(node, () => {
                node.style.height = 'auto'
                // Not laid out (display:none ancestor, hidden tab): scrollHeight is 0 and we'd collapse to 0px.
                if (node.scrollHeight === 0) {
                    node.style.height = ''
                    return false
                }
                const computed = getComputedStyle(node)
                const lineHeight = Number.parseFloat(computed.lineHeight) || 24
                const verticalPadding =
                    Number.parseFloat(computed.paddingTop) + Number.parseFloat(computed.paddingBottom)
                const floorRows = rows ?? minRows
                const minHeight = floorRows ? floorRows * lineHeight + verticalPadding : 0
                const maxHeight =
                    readOnly || !maxRows ? Number.POSITIVE_INFINITY : maxRows * lineHeight + verticalPadding
                let height = Math.min(maxHeight, Math.max(minHeight, node.scrollHeight))
                node.style.height = `${height}px`
                // Growing can make a scroll container show a classic scrollbar, so the field was measured wider
                // than it now lays out and comes out a line short. Below the cap, grow again instead of
                // scrolling (MLF-1); growing keeps that scrollbar, so this settles.
                for (
                    let pass = 0;
                    pass < 2 && height < maxHeight && node.scrollHeight > node.clientHeight + 1;
                    pass++
                ) {
                    height = Math.min(maxHeight, node.scrollHeight)
                    node.style.height = `${height}px`
                }
                return true
            })
            if (!laidOut) return
        }

        // 1px tolerance: scrollHeight is rounded, clientHeight can differ by a sub-pixel.
        if (node.scrollHeight > node.clientHeight + 1) node.setAttribute('data-scrollable', 'true')
    }, [maxRows, minRows, multiline, readOnly, rows])

    const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
        if (readOnly) return
        if (!isControlled) {
            setHasValueUncontrolled(event.target.value !== '')
            setUncontrolledLength(event.target.value.length)
            // Uncontrolled: nothing else re-runs the layout effect while typing.
            syncTextareaLayout()
        }
        onChange?.(event)
    }
    const handleFocus = (event: FocusEvent<HTMLInputElement>): void => {
        // Read-only/disabled fields must not enter the focused state — otherwise clicking a read-only
        // field triggers the focus border + label-float animation, which is wrong for a non-editable field.
        if (!disabled && !readOnly) setFocused(true)
        onFocus?.(event)
    }
    const handleBlur = (event: FocusEvent<HTMLInputElement>): void => {
        if (!disabled && !readOnly) setFocused(false)
        onBlur?.(event)
    }

    useLayoutEffect(() => {
        syncTextareaLayout()
    }, [syncTextareaLayout, defaultValue, value])

    useLayoutEffect(() => {
        if (!multiline || !document.fonts) return
        const onFontsLoaded = (): void => syncTextareaLayout()
        document.fonts.addEventListener('loadingdone', onFontsLoaded)
        return () => document.fonts.removeEventListener('loadingdone', onFontsLoaded)
    }, [multiline, syncTextareaLayout])

    useLayoutEffect(() => {
        const node = textareaRef.current
        if (!multiline || !node || typeof ResizeObserver === 'undefined') return

        let frame = 0
        const observer = new ResizeObserver(() => {
            // Our own height changes also fire this. Only a change in border-box width (reveal from
            // display:none, container resize) can change line wrapping, so ignore everything else.
            // offsetWidth is border-box, so the scrollbar appearing doesn't count.
            if (node.offsetWidth === lastMeasuredWidth.current) return
            // Deferred a frame: resizing the observed node inside its own callback triggers the browser's
            // "ResizeObserver loop" error, which vitest/Storybook can report as unhandled.
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(syncTextareaLayout)
        })
        observer.observe(node)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
        }
    }, [multiline, syncTextareaLayout])

    // Capture the textarea node (for the auto-resize effect) via a stable ref callback, then let
    // `useMergeRefs` forward to the caller's ref. Merging (vs. hand-mutating `resolvedRef`) keeps the
    // forwarded ref stable and satisfies the react-compiler no-mutate-after-render rule.
    const captureTextarea = useCallback((node: HTMLInputElement | HTMLTextAreaElement | null): void => {
        textareaRef.current = node instanceof HTMLTextAreaElement ? node : null
    }, [])
    const assignRef = useMergeRefs([resolvedRef, captureTextarea])

    const { style: htmlInputStyle, ...htmlInputPropsWithoutStyle } = htmlInputRest
    const isSingleLineShell = !multiline && !isAdornmentList && !readOnlyValue

    const {
        height: _shellHeight,
        minHeight: _shellMinHeight,
        maxHeight: _shellMaxHeight,
        paddingTop: _shellPaddingTop,
        paddingBottom: _shellPaddingBottom,
        ...inputSlotStyleSansLayout
    } = inputSlotStyle ?? {}

    const shellStyle: CSSProperties | undefined = isSingleLineShell
        ? { ...inputSlotStyleSansLayout, ...singleLineShellLayoutStyle() }
        : isAdornmentList
          ? { boxSizing: 'border-box', minHeight: 40, ...inputSlotStyle }
          : inputSlotStyle

    const {
        height: _inputHeight,
        minHeight: _inputMinHeight,
        maxHeight: _inputMaxHeight,
        paddingTop: _inputPaddingTop,
        paddingBottom: _inputPaddingBottom,
        paddingLeft: _inputPaddingLeft,
        paddingRight: htmlPaddingRight,
        ...htmlInputStyleSansLayout
    } = htmlInputStyle ?? {}

    const singleLinePaddingRight = htmlPaddingRight ?? endAdornmentPad ?? (showClear || userEndAdornment ? 40 : 14)

    const singleLineHtmlInputStyle: CSSProperties | undefined = isSingleLineShell
        ? {
              ...htmlInputStyleSansLayout,
              ...singleLineInputLayoutStyle({
                  paddingLeft: hasStartAdornment ? 40 : 14,
                  paddingRight: singleLinePaddingRight,
              }),
          }
        : htmlInputStyle

    useLayoutEffect(() => {
        // `endAdornmentPad` is only ever READ at its one call site above, itself gated on
        // `isSingleLineShell` (`singleLineHtmlInputStyle`, used only when `isSingleLineShell`) — so
        // there's nothing to reset when it flips false; skip the measurement rather than clear stale
        // state that's already unreachable. Avoids a setState call in the effect body for that branch.
        if (!isSingleLineShell) return
        const el = endAdornmentRef.current
        // width of the adornment + its 14px right inset + a small gap.
        const next = el ? Math.ceil(el.getBoundingClientRect().width) + 20 : undefined
        setEndAdornmentPad((prev) => (prev === next ? prev : next))
    }, [isSingleLineShell, showClear, providedEndAdornment, locked])
    // With a label the resting (un-shrunk) label sits in the placeholder position, so the HTML
    // placeholder must stay hidden until the label floats up (`shrink`) — otherwise the two texts
    // overlap. With no label there is nothing to overlap, so the placeholder should show at rest like
    // a plain input. Gating purely on `shrink` wrongly hid the placeholder for label-less fields.
    const showPlaceholder = shrink || !isFloatingLabel

    const { show: showHelperSlot, role: helperAlertRole } = useHelperSlot(
        'StyledInputField',
        error,
        helperText,
        reserveHelperText,
        readOnly,
        showCounter,
    )

    const {
        fieldRef: rootRef,
        rowRef: helperRowRef,
        rowStyle: helperRowStyle,
    } = useHelperRowBudget(expandHelperText && showHelperSlot)

    const sharedProps = {
        ...htmlInputPropsWithoutStyle,
        style: isSingleLineShell ? singleLineHtmlInputStyle : htmlInputStyle,
        // The id MUST land on the real control (MUI `TextField` put it on the `<input>` via InputBase):
        // the floating `<label htmlFor>` below points at it, and the browser keys its autofill /
        // autocomplete-history entries on the field's `name` — falling back to `id` when there is no
        // name (Chromium `HTMLFormControlElement::NameForAutofill`). Dropping it left every call site
        // that passes neither with no autofill key at all, so Chrome stopped saving and suggesting
        // previously entered values. An explicit `slotProps.htmlInput.id` still wins (MUI parity).
        id: controlId,
        name: resolvedName,
        maxLength: resolvedMaxLength,
        placeholder: showPlaceholder ? placeholder : undefined,
        disabled,
        readOnly,
        required,
        autoComplete: resolvedAutoComplete,
        autoFocus,
        value,
        defaultValue,
        'aria-invalid': error ? true : undefined,
        // A string label also names the control through `aria-label` (the floating label's text lives in
        // the aria-hidden notch `<legend>`). An explicit `aria-label`/`aria-labelledby` on `htmlInput`
        // (e.g. Autocomplete) still wins.
        'aria-label':
            htmlInputRest['aria-label'] ??
            (htmlInputRest['aria-labelledby']
                ? undefined
                : typeof label === 'string' && label !== ''
                  ? label
                  : undefined),
        'aria-describedby':
            [showHelperSlot ? helperId : htmlInputRest['aria-describedby'], showCounter ? counterId : undefined]
                .filter(Boolean)
                .join(' ') || undefined,
        onChange: handleChange,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onKeyDown:
            htmlInputRest.onKeyDown || onKeyDown
                ? (event: React.KeyboardEvent<HTMLInputElement>) => {
                      onKeyDown?.(event)
                      if (!event.defaultPrevented) htmlInputRest.onKeyDown?.(event)
                  }
                : undefined,
    }

    const inputClasses = cn(
        styles['Input'],
        'ui:peer ui:placeholder:text-delta-500 ui:border-0 ui:bg-transparent ui:text-base ui:tracking-[0.00938em] ui:outline-none',
        // Figma field text delta/800 #363e4a; a read-only value is Title + data `text-icon/body` delta/700 #49525f.
        readOnlyValue ? 'ui:text-delta-700' : 'ui:text-delta-800',
        isAdornmentList
            ? 'ui:box-border ui:h-8 ui:min-w-[60px] ui:flex-1 ui:py-0 ui:pr-0 ui:pl-0 ui:leading-[23px]'
            : multiline
              ? cn('ui:w-full ui:resize-none ui:p-0 ui:pr-0 ui:pl-0', readOnlyValue ? 'ui:leading-6' : 'ui:leading-[23px]', styles['Input--multiline'])
              : readOnlyValue
                ? 'ui:m-0 ui:w-full ui:p-0 ui:text-base ui:leading-6'
                : cn(
                      'ui:w-full',
                      styles['Input--singleLine'],
                      // Narrower than a phone, with nothing at the end: a smaller right inset, so a short
                      // placeholder ("Søk") still fits next to a start icon.
                      !showClear && !userEndAdornment && 'ui:max-xs:pr-1.5',
                  ),
        'ui:disabled:text-delta-300',
        // Read-only fill lives on the shell (below) so it covers the whole box incl. the multiline
        // padding; keep the field itself transparent to avoid a `bg-transparent`/`bg-delta-50` clash
        // (cn here is plain clsx, no tailwind-merge, so a competing bg is order-dependent/flaky).
        readOnly && !readOnlyValue && 'ui:text-delta-800',
        (locked || readOnlyValue) && 'ui:cursor-default',
        inputSlotClass,
    )
    const singleLineDataProps =
        !multiline && !isAdornmentList
            ? {
                  'data-start-adornment': hasStartAdornment ? 'true' : undefined,
                  'data-end-adornment': showClear || userEndAdornment ? 'true' : undefined,
              }
            : {}
    return (
        // Not independently interactive, same rationale as StyledFormControl: this wraps the REAL
        // <input>/<textarea> below, already keyboard-operable on its own. `onClick` here is a
        // documented passthrough (MUI TextField parity, e.g. stop clicks bubbling to a sortable
        // header) — not a control needing its own tabIndex.
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
        <div
            ref={rootRef}
            className={cn('ui:group ui:relative ui:min-w-0 ui:flex-col', className)}
            onClick={onClick}
            data-field-width={width}
            style={{
                // ASMA-9277: a consumer display/width class (`hidden`, `w-fit`, `w-[60px]`) replaces these.
                ...(consumerOverrides(className, 'display') ? {} : { display: 'flex' }),
                ...(consumerSizesField(className) ? {} : fieldWidthStyle(width)),
                fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
                letterSpacing: '0.00938em',
                ...resolveSx(sx),
                ...style,
            }}
        >
            {label && !isFloatingLabel && (
                <div
                    className={cn(fieldLabelAboveClass({ disabled, flush: readOnlyValue }), slotProps?.inputLabel?.className)}
                    style={{ ...resolveSx(slotProps?.inputLabel?.['sx']), ...slotProps?.inputLabel?.style }}
                >
                    <label htmlFor={controlId}>
                        {label}
                        {required && <span aria-hidden='true'>&nbsp;*</span>}
                    </label>
                </div>
            )}
            <FieldReasonTooltip reason={locked ? lockedReason : readOnlyValue ? readOnlyReason : undefined}>
                <div className='ui:relative ui:overflow-visible'>
                    {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- not independently
                        interactive: this shell wraps the REAL <input>/<textarea> below, which is already
                        keyboard-operable on its own. `onMouseDown` is a passthrough (MUI-parity
                        `slotProps.input.onMouseDown`) for mouse-specific shell behaviour, same as
                        StyledFormControl's focus/blur bubbling — not a control needing its own tabIndex. */}
                    <div
                        className={cn(
                            'ui:relative ui:flex',
                            isSingleLineShell && styles['InputShell'],
                            multiline && !readOnlyValue && 'ui:box-border ui:items-center ui:px-[14px] ui:py-[16.5px]',
                            isAdornmentList &&
                                cn(
                                    styles['AdornmentList'],
                                    userEndAdornment && styles['AdornmentList--endAdornment'],
                                    isEmptyAdornmentList && styles['AdornmentList--empty'],
                                ),
                            // Read-only surface: fill the whole box (matches the delta-200 border, radius 4).
                            // On the shell (not the input) so it also covers the multiline field's padding.
                            readOnly && !readOnlyValue && 'ui:bg-delta-50 ui:rounded-[4px]',
                            // Room for the lock icon, which sits at the end of the multiline box too.
                            locked && multiline && 'ui:pr-[44px]',
                        )}
                        ref={mergedInputSlotRef}
                        onMouseDown={inputSlotOnMouseDown}
                        {...inputSlotClickProps}
                        style={shellStyle}
                        data-testid={isAdornmentList ? `${dataTest}-adornment-list` : `${dataTest}-shell`}
                    >
                        {hasStartAdornment && (
                            <span
                                className={cn(
                                    'ui:text-delta-500 ui:items-center',
                                    // `flex` must live only in the non-adornment branch: pairing it with
                                    // `contents` puts two `display` utilities on one element, and when a
                                    // consumer's Tailwind marks utilities `!important` (or orders `flex`
                                    // after `contents`), `flex` wins — the wrapper never dissolves and the
                                    // chip adornment list can't flex-wrap. See [[ui-core-adornment-contents-flex-conflict]].
                                    isAdornmentList ? 'ui:contents' : 'ui:absolute ui:left-3 ui:flex',
                                )}
                            >
                                {startAdornment}
                            </span>
                        )}
                        {multiline ? (
                            <textarea
                                {...(sharedProps as unknown as TextareaHTMLAttributes<HTMLTextAreaElement>)}
                                ref={assignRef}
                                data-testid={dataTest}
                                rows={rows ?? minRows ?? 2}
                                className={inputClasses}
                            />
                        ) : (
                            <input
                                {...sharedProps}
                                {...singleLineDataProps}
                                ref={assignRef}
                                data-testid={dataTest}
                                type={type}
                                className={inputClasses}
                            />
                        )}

                        {showClear ? (
                            // Native <button> for the role and the pointer affordance, but deliberately OUT
                            // of the tab order (`tabIndex={-1}`): it appears only while there is a value, so
                            // tabbing onto it and activating it unmounts the very control that had focus and
                            // drops focus to <body> (WCAG 2.4.3). No 2.1.1 cost — the field is editable text,
                            // so a keyboard user clears it the native way (Ctrl/Cmd+A, Delete). Same call the
                            // autocomplete's trailing affordances already make.
                            // `aria-label` is required since the only content is an icon.
                            <button
                                type='button'
                                tabIndex={-1}
                                aria-label='Clear'
                                data-testid={`${dataTest}-clear`}
                                // ASMA-8220 (TB-14): `hover:bg-gama-100` is the only feedback it has, so
                                // pressable (the audit grouped it with the touch-ready controls, but it
                                // declares no `:active` to preserve). No hit-area: a 44px overlay on this
                                // ~22px button sits inside the field and would swallow taps meant to place
                                // the caret in the text it clears.
                                className='asma-pressable ui:hover:bg-gama-100 ui:absolute ui:right-4 ui:z-40 ui:flex ui:items-center ui:justify-center ui:rounded-full ui:border-0 ui:bg-transparent ui:p-[2px] ui:duration-300'
                                onClick={(event) => {
                                    event.stopPropagation()
                                    event.preventDefault()
                                    if (!isControlled) setHasValueUncontrolled(false)
                                    onClear?.()
                                }}
                            >
                                <CloseIcon width={18} height={18} />
                            </button>
                        ) : (
                            userEndAdornment && (
                                // `inset-y-0 items-center` keeps the indicator vertically centred in the field
                                // even after the chip adornment list grows to multiple rows (Figma icon-right).
                                <span
                                    ref={endAdornmentRef}
                                    className='ui:absolute ui:inset-y-0 ui:right-[14px] ui:flex ui:max-w-[calc(100%-28px)] ui:items-center ui:gap-1'
                                >
                                    {userEndAdornment}
                                </span>
                            )
                        )}

                        {readOnlyValue ? (
                            <div aria-hidden className={READ_ONLY_VALUE_RING} />
                        ) : isFloatingLabel ? (
                            <fieldset
                                aria-hidden
                                className={cn(
                                    notchedOutlineClass({ focused, error, disabled, readOnly, notched: true }),
                                    locked && LOCKED_FOCUS_RING,
                                )}
                            >
                                <legend className={notchedLegendClass(shrink)}>
                                    <span className='ui:inline-block ui:px-[5px]'>
                                        {label}
                                        {required && ' *'}
                                    </span>
                                </legend>
                            </fieldset>
                        ) : (
                            <div
                                aria-hidden
                                className={cn(
                                    notchedOutlineClass({ focused, error, disabled, readOnly, notched: false }),
                                    locked && LOCKED_FOCUS_RING,
                                )}
                            />
                        )}
                    </div>

                    {isFloatingLabel && (
                        <label
                            htmlFor={controlId}
                            className={cn(
                                floatingLabelClass({ shrink, focused, error, disabled, readOnly, size }),
                                slotProps?.inputLabel?.className,
                            )}
                            style={{
                                ...resolveSx(slotProps?.inputLabel?.['sx']),
                                ...slotProps?.inputLabel?.style,
                                ...floatingLabelLayoutStyle(shrink),
                            }}
                        >
                            {label}
                            {required && ' *'}
                        </label>
                    )}
                </div>
            </FieldReasonTooltip>

            {showHelperSlot && (
                <HelperRow
                    ref={helperRowRef}
                    id={helperId}
                    role={helperAlertRole}
                    error={error}
                    message={helperText}
                    hideErrorIcon={slotProps?.formHelperText?.hideErrorIcon}
                    className={cn('ui:mr-[14px] ui:box-border ui:items-start', slotProps?.formHelperText?.className)}
                    style={{ ...helperRowStyle, ...resolveSx(slotProps?.formHelperText?.sx) }}
                />
            )}
            {showCounter && resolvedMaxLength ? (
                <CharacterCounter
                    id={counterId}
                    length={valueLength}
                    limit={resolvedMaxLength}
                    locale={locale}
                    className='ui:pt-1'
                />
            ) : null}
        </div>
    )
}
