import type { CSSProperties } from 'react'
import { cn } from 'src/helpers/cn'
import { consumerOverrides } from 'src/helpers/classOverride'

/** Figma single-line outlined field height — pinned inline so duplicate app CSS cannot resize the box. */
export const SINGLE_LINE_FIELD_HEIGHT_PX = 40

/** Inline layout for the 40px input shell; spread caller styles first, then this. */
export const singleLineShellLayoutStyle = (): CSSProperties => ({
    boxSizing: 'border-box',
    height: SINGLE_LINE_FIELD_HEIGHT_PX,
    minHeight: SINGLE_LINE_FIELD_HEIGHT_PX,
    maxHeight: SINGLE_LINE_FIELD_HEIGHT_PX,
})

export interface SingleLineInputLayoutOptions {
    paddingLeft?: CSSProperties['paddingLeft']
    paddingRight?: CSSProperties['paddingRight']
}

/** Inline layout for the single-line `<input>`; spread caller/htmlInput styles first, then this. */
export const singleLineInputLayoutStyle = ({
    paddingLeft = 14,
    paddingRight = 14,
}: SingleLineInputLayoutOptions = {}): CSSProperties => ({
    boxSizing: 'border-box',
    margin: 0,
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft,
    paddingRight,
    height: SINGLE_LINE_FIELD_HEIGHT_PX,
    minHeight: SINGLE_LINE_FIELD_HEIGHT_PX,
    maxHeight: SINGLE_LINE_FIELD_HEIGHT_PX,
    lineHeight: '24px',
    fontSize: 16,
})

/** Label vertical anchor — inline so duplicate Tailwind `top-*` utilities cannot shift it. */
export const floatingLabelLayoutStyle = (shrink: boolean): CSSProperties =>
    shrink ? { top: 0, transform: 'translateY(-50%)' } : { top: '50%', transform: 'translateY(-50%)' }

/** Field width pattern (ASMA-8489): XS 8rem, S 12.5rem, M 20rem, Full up to the 37.5rem form column. */
export type FieldWidth = 'xs' | 's' | 'm' | 'full'

/** `width: 100%; max-width: <step>`, so a field shrinks in a narrower container and never overflows it. */
export const fieldWidthStyle = (width: FieldWidth): CSSProperties => ({
    width: '100%',
    maxWidth: `var(--field-width-${width})`,
})

/**
 * True when a field root's class sets a width or max-width (ASMA-9277). That class takes precedence
 * over the `width` step, so the root omits `fieldWidthStyle`, an inline style that would beat it.
 */
export const consumerSizesField = (className: string | undefined): boolean =>
    consumerOverrides(className, 'width') || consumerOverrides(className, 'max-width')

/**
 * Full screen is the one place a field may be wider than 600 px (WID-10): Full fields and the form
 * column fill the dialog's content width, while XS, S and M keep their step.
 */
export const fullScreenFieldWidthVars = {
    '--field-width-full': '100%',
    '--form-column-width': '100%',
}

/** The step a character limit picks (WID-2): up to 9 characters XS, 15 S, 27 M, longer Full. */
export const fieldWidthForMaxLength = (maxLength: number): FieldWidth => {
    if (maxLength <= 9) return 'xs'
    if (maxLength <= 15) return 's'
    if (maxLength <= 27) return 'm'
    return 'full'
}

export type FieldLabelPlacement = 'above' | 'floating'

/**
 * The label above a field, as `StyledPhoneField` draws it. It wraps and is never truncated (TRUNC-4).
 * Put it on a wrapper around the `<label>`: apps in the shell ship `label { padding: 0 !important }`.
 * `flush` drops the 4px gap for a read-only value, whose text sits right under its title (Figma Title + data).
 */
export const fieldLabelAboveClass = ({ disabled, flush }: { disabled?: boolean; flush?: boolean } = {}): string =>
    cn(
        'ui:block ui:text-base ui:font-semibold',
        !flush && 'ui:pb-1',
        disabled ? 'ui:text-delta-300' : 'ui:text-delta-800',
    )

/**
 * Shared outlined-field styling so `StyledInputField`, `StyledInputLabel` (+ `StyledFormControl`)
 * and `StyledSelect` render an identical border + floating label without MUI. TASK-401.
 */

export type FieldSize = 'small' | 'medium'

interface FieldState {
    focused?: boolean
    error?: boolean
    disabled?: boolean
    readOnly?: boolean
    /** `variant="standard"`: same geometry as the outlined field, but the border is painted on focus only. */
    borderless?: boolean
}

/** Error + focused: the 1px error border plus a 2px inset edge = 3px, layout-neutral like the focus ring. ASMA-8561 */
const ERROR_FOCUS_SHADOW = 'ui:shadow-[inset_0_0_0_2px_var(--colors-error-500)]'

/**
 * The border overlay (an absolutely-positioned sibling so width changes never reflow the input).
 * States: resting 1px delta-500 · focused 3px focus-ring · error 1px error-500 · error + focused 3px error-500.
 */
export const outlineClass = ({ focused, error, disabled, readOnly, borderless }: FieldState): string =>
    cn(
        'ui:pointer-events-none ui:absolute ui:inset-0 ui:rounded-[4px] ui:border ui:border-solid ui:transition-colors',
        borderless && !focused
            ? 'ui:border-transparent'
            : disabled
              ? 'ui:border-delta-300'
              : readOnly
                ? 'ui:border-delta-200'
                : error
                  ? cn('ui:border-error-500', focused && ERROR_FOCUS_SHADOW)
                  : focused
                    ? 'ui:border-focus-ring ui:shadow-[inset_0_0_0_2px_var(--colors-focus-ring)]'
                    : 'ui:border-delta-500 ui:group-hover:border-gama-300 ui:group-hover:border-2', // Figma border/hover #60bdbd
    )

/** MUI-compatible fieldset outline used by text fields with floating labels. Same states as `outlineClass`. */
export const notchedOutlineClass = ({
    focused,
    error,
    disabled,
    readOnly,
    notched = true,
}: FieldState & { notched?: boolean }): string =>
    cn(
        'ui:pointer-events-none ui:absolute ui:z-0 ui:m-0 ui:box-border ui:min-w-0 ui:overflow-hidden ui:rounded-[4px] ui:border ui:border-solid ui:transition-colors',
        // ponytail: notch only when a label needs the gap — no label = inset-0 so border is exactly 40px
        notched ? 'ui:inset-x-0 ui:top-[-5px] ui:bottom-0 ui:px-2 ui:py-0' : 'ui:inset-0',
        disabled
            ? 'ui:border-delta-300'
            : readOnly
              ? 'ui:border-delta-200'
            : error
              ? cn('ui:border-error-500', focused && ERROR_FOCUS_SHADOW)
              : focused
                ? 'ui:border-focus-ring ui:shadow-[inset_0_0_0_2px_var(--colors-focus-ring)]'
                : 'ui:border-delta-500 ui:group-hover:border-gama-300 ui:group-hover:border-2', // Figma border/hover #60bdbd
    )

export const notchedLegendClass = (shrink: boolean): string =>
    cn(
        // The legend's opaque box masks the inset focus shadow in exactly the same gap as its native border.
        'ui:block ui:h-[11px] ui:overflow-hidden ui:bg-white ui:p-0 ui:text-xs ui:leading-[23px] ui:text-transparent ui:transition-[max-width] ui:duration-150',
        shrink ? 'ui:max-w-full' : 'ui:max-w-[0.01px]',
    )

/**
 * The floating label. `shrink` lifts it onto the top border (outside the 40px input box).
 * Resting state centers in the field as a placeholder surrogate.
 */
export const floatingLabelClass = ({
    shrink,
    focused,
    error,
    disabled,
    readOnly,
}: FieldState & { shrink: boolean; size?: FieldSize }): string =>
    cn(
        // ponytail: position lives in `floatingLabelLayoutStyle` (inline) — not `transition-all`, which
        // animates mount-on-focus labels from a wrong resting point when duplicate app CSS shifts the shell.
        'ui:pointer-events-none ui:absolute ui:left-[14px] ui:z-10 ui:max-w-[calc(100%-1.75rem)] ui:truncate ui:transition-colors ui:duration-150',
        // Colour precedence: disabled → error → focused → resting/shrunk.
        disabled
            ? 'ui:text-delta-300'
            : readOnly
              ? 'ui:text-delta-800'
              : error
                ? 'ui:text-error-500'
                : focused
                  ? 'ui:text-gama-500'
                  : shrink
                    ? 'ui:text-delta-800'
                    : 'ui:text-delta-500',
        shrink
            ? 'ui:bg-white ui:px-1 ui:text-xs ui:leading-[16px] ui:tracking-[0.24px]' // Figma Small 12/16, ls 0.24px
            // Resting label doubles as the placeholder → must match the input text (Figma Body Base 16,
            // `text-base`) at every `size`; a smaller size only changes height/padding, not text size.
            : 'ui:text-base ui:leading-[23px] ui:tracking-[0.00938em]',
    )
