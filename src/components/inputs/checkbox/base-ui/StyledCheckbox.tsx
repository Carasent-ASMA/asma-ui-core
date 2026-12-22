import React, { useEffect, useRef, type ChangeEvent, type SVGProps } from 'react'
import styles from './StyledCheckbox.module.scss'
import { cn } from 'src/helpers/cn'
import { composeHandlers, pressedStateHandlers } from 'src/helpers/pressedState'
import { StyledTooltip } from 'src/components/data-display/tooltip/StyledTooltip'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#15385-19713
 * Figma "Checkbox" (one size: 16px box in a 40px target). Figma **Type** (Unchecked/Indeterminate/Checked) ←
 * `checked`/`indeterminate`; Figma **State** (Enabled/Hovered/Focused/Disabled/Read-only) ← native
 * hover/focus + `disabled`/`readOnly`/`error`. Checked/indeterminate box = `gama-500` #168181,
 * unchecked border = `delta-500`; Error = box border `error-500` #e10700 (node 41325-207511/207527).
 * Pressed (47847:229830): circle `gama-200`, box `gama-800`. @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
 */
export type StyledCheckboxProps = {
    /** @figmaProp none — test hook */
    dataTest: string
    /**
     * @figmaProp none — legacy test hook on the root (next to `data-testid` from `dataTest`), for apps whose
     * `testIdAttribute` is `data-test` (editor, qnreditor, storage, crm). New tests should query `data-testid`.
     */
    'data-test'?: string
    /** @figmaProp none — kept for API compatibility; Figma has one size, so both render the 16px box in a 40px target */
    size?: 'small' | 'medium'
    /** @figmaProp Type = true→"Checked" | false→"Unchecked" */
    checked?: boolean
    /** @figmaProp Type = true→"Indeterminate" */
    indeterminate?: boolean
    /** @figmaProp State = true→"Error" (box border → error-500) */
    error?: boolean
    /**
     * @figmaProp none — behavioral. Why the checkbox is unavailable. Together with `disabled` the
     * checkbox stays focusable (`aria-disabled` instead of the native attribute), ignores activation
     * and shows the reason on hover, focus and tap (disabled-states DIS-1…DIS-4). Without
     * `disabled` it has no effect.
     */
    disabledReason?: string
    /** No own hover circle or pressed look, for a row or chip that draws its own (the name predates ASMA-9003's ripple removal). */
    disableRipple?: boolean
    hideWrapper?: boolean
    className?: string
    checkboxClassName?: string
    onChange?: (event: ChangeEvent<HTMLInputElement>, checked: boolean) => void
    /**
     * Renders the identical visual box (same classes/data-attrs — no visual change) with NO real
     * `<input>` at all, for use as a pure state indicator inside a widget that already owns
     * selection itself (e.g. a multi-select `role="option"` row, whose own `aria-selected` is the
     * real accessible state). A real `<input type="checkbox">` there is a genuine axe
     * `nested-interactive` violation (a focusable, semantically-interactive element nested inside a
     * non-focusable widget descendant) — `aria-hidden`/`tabIndex={-1}` do NOT satisfy that check, only
     * removing the input does. Do not use this for a checkbox that is itself the control (nothing else
     * would let a keyboard/AT user operate it).
     */
    decorative?: boolean
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size' | 'checked' | 'type'>
// @figmaProp disabled → State="Disabled" · readOnly → State="Read-only" (from InputHTMLAttributes)

const SIZE_CLASSES = {
    small: styles['size-small'],
    medium: styles['size-medium'],
} as const

export const IndeterminateIcon = (props: SVGProps<SVGSVGElement>): JSX.Element => (
    <svg aria-hidden='true' viewBox='0 0 24 24' width='100%' height='100%' fill='none' {...props}>
        <path d='M6 12H18' stroke='currentColor' strokeWidth={props.strokeWidth ?? 3} strokeLinecap='round' />
    </svg>
)

export const CheckIcon = (props: SVGProps<SVGSVGElement>): JSX.Element => (
    <svg
        aria-hidden='true'
        viewBox='0 0 24 24'
        width='100%'
        height='100%'
        fill='none'
        stroke='currentColor'
        strokeWidth={2}
        strokeLinecap='round'
        strokeLinejoin='round'
        {...props}
    >
        <path d='M4 12l5 5L20 6' />
    </svg>
)

// Figma Checkbox-checked (11360-32028) "Check" glyph, re-based from its 20px frame onto the 16px box:
// a filled tick, not a stroke, so it renders identically at every size.
const FigmaCheckGlyph = (): JSX.Element => (
    <svg aria-hidden='true' viewBox='0 0 16 16' width='100%' height='100%' fill='currentColor'>
        <path d='M6 12.4L2 8.4L3.4 7L6 9.6L12.6 3L14 4.4L6 12.4Z' />
    </svg>
)

/**
 * Native `<input type="checkbox">` checkbox (replaces `@base-ui/react`). A visually-hidden input
 * carries state + a11y; the visual box, hover/pressed circle, and indeterminate bar come from the SCSS module
 * (kept: its pseudo-elements and inherited pressed accent aren't Tailwind-expressible — GUD-003), whose `data-*`
 * selectors are driven from React here. Public props unchanged. TASK-201.
 */
export const StyledCheckbox: React.FC<StyledCheckboxProps> = ({
    dataTest,
    size = 'small',
    disabled,
    disabledReason,
    readOnly,
    error,
    indeterminate = false,
    checked,
    disableRipple,
    hideWrapper,
    className,
    checkboxClassName,
    onChange,
    onClick,
    onKeyDown,
    decorative,
    'aria-disabled': ariaDisabled,
    'data-test': legacyDataTest,
    ...props
}): JSX.Element => {
    const isHideWrapper = !!hideWrapper
    // A reasoned disabled checkbox stays focusable (`aria-disabled`) so its reason is reachable.
    const softDisabled = Boolean(disabled) && Boolean(disabledReason)
    // The 40px hover/pressed circle; a decorative box is pressed only through its widget.
    const hasCircle = !disableRipple && !isHideWrapper && !disabled && !readOnly
    const inputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (inputRef.current) inputRef.current.indeterminate = indeterminate
    }, [indeterminate])

    const wrapperClasses = cn(
        styles['CheckboxWrapper'],
        !isHideWrapper && SIZE_CLASSES[size],
        isHideWrapper && styles['HideWrapper'],
        indeterminate && styles['Indeterminate'],
        readOnly && styles['ReadOnly'],
        error && styles['Error'],
        hasCircle && styles['CheckboxHover'],
        hasCircle && !decorative && styles['Pressable'],
        !decorative && 'asma-touch-ready',
        // A focusable disabled checkbox keeps pointer events so its reason opens on hover and tap
        // (activation is blocked in the handlers below); the not-allowed cursor matches other controls.
        softDisabled && 'ui:pointer-events-auto ui:cursor-not-allowed',
        className,
    )
    const checkboxClasses = cn(
        styles['Checkbox'],
        SIZE_CLASSES[size],
        indeterminate && styles['Indeterminate'],
        checkboxClassName,
    )
    const CheckboxIcon = indeterminate ? IndeterminateIcon : FigmaCheckGlyph

    // `data-pressed` while pressed; the press still never reaches a parent's pointerdown.
    const pressed = pressedStateHandlers({ enabled: !disabled && !readOnly, keyboard: true })

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (readOnly || disabled) return
        onChange?.(event, event.target.checked)
    }

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event)
        if (event.defaultPrevented) return
        if (disabled) {
            if (event.key === 'Enter' || event.key === ' ') event.preventDefault()
            return
        }
        if (event.key !== 'Enter' || readOnly) return

        event.preventDefault()
        event.currentTarget.click()
    }

    // Drive the SCSS module's state selectors (base-ui used to set these data-* attributes).
    const stateAttrs = {
        'data-checked': checked && !indeterminate ? '' : undefined,
        'data-unchecked': !checked && !indeterminate ? '' : undefined,
        'data-indeterminate': indeterminate ? '' : undefined,
        'data-disabled': disabled ? '' : undefined,
        // Lets StyledFormControlLabel give a checkbox Figma's own left label (14/20), unlike the switch's.
        'data-control': 'checkbox',
    }

    // The visual box/icon (below) is identical in both modes — only the ROOT element and whether a
    // real <input> exists differ. `decorative` renders no <input> at all: this is the only fix that
    // actually satisfies axe `nested-interactive` (a real <input>, even `aria-hidden`+`tabIndex={-1}`,
    // still has an inherently interactive/focusable semantic role, which the rule flags regardless of
    // AT-tree visibility — confirmed empirically, see the a11y baseline report). Use this when the
    // checkbox is a pure state indicator inside a widget that already owns selection itself.
    const visual = (
        <>
            {hasCircle && <span className={styles['CheckboxCircle']} />}
            <span className={checkboxClasses}>
                <span className={styles['Indicator']}>
                    <CheckboxIcon />
                </span>
            </span>
        </>
    )

    if (decorative) {
        return (
            <span
                aria-hidden='true'
                className={wrapperClasses}
                data-testid={dataTest}
                data-test={legacyDataTest}
                {...stateAttrs}
            >
                {visual}
            </span>
        )
    }

    const checkbox = (
        // False positive: this is the native <label>-wraps-<input> pattern. The wrapped real
        // <input type='checkbox'> below is the actual interactive/keyboard-operable element (Tab
        // reaches it, Space toggles it); the browser natively delegates a label click to it. The
        // handlers here (pressed state, pointerdown containment, consumer onClick) ride on top of that
        // native delegation; Space on the input bubbles to them.
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
        <label
            className={wrapperClasses}
            data-testid={dataTest}
            data-test={legacyDataTest}
            {...pressed}
            onPointerDown={composeHandlers(pressed.onPointerDown, (event) => event.stopPropagation())}
            onClick={
                disabled
                    ? (event) => event.preventDefault()
                    : (onClick as React.MouseEventHandler<HTMLLabelElement> | undefined)
            }
            {...stateAttrs}
        >
            <input
                ref={inputRef}
                type='checkbox'
                className='ui:sr-only'
                checked={checked}
                disabled={disabled && !softDisabled}
                aria-disabled={softDisabled ? true : ariaDisabled}
                readOnly={readOnly}
                onClick={(event) => {
                    if (disabled) event.preventDefault()
                }}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                {...props}
            />
            {visual}
        </label>
    )

    // Keep the tooltip tree mounted even when the reason is removed, so the checkbox retains focus.
    // Without a reason (or without `disabled`) it stays closed and the label renders unchanged.
    return (
        <StyledTooltip
            arrow
            title={disabledReason}
            open={softDisabled ? undefined : false}
            openOnTap={softDisabled}
            persistentDescription={softDisabled}
        >
            {checkbox}
        </StyledTooltip>
    )
}
