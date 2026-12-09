import React, { type MouseEvent, type ReactNode } from 'react'

import style from './StyledButton.module.scss'

import clsx from 'clsx'

import { StyledTooltip } from 'src/components/data-display/tooltip/StyledTooltip'
import { LoadingIcon } from 'src/components/icons'
import { useReportDialogBusy } from 'src/components/feedback/dialog/DialogBusyContext'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { withPressedState } from 'src/helpers/pressedState'

const IN_PROGRESS = { en: 'In progress', no: 'Pågår' } as const

export type StyledButtonType = 'contained' | 'outlined' | 'text' | 'textGray'

interface commonProps {
    /** @figmaProp none — ref */
    refLink?: React.Ref<HTMLButtonElement>
    /** @figmaProp Size = medium→"Medium" (h40, text16/24) | small→"Small" (h32, text14/20) | large→"Medium" (no distinct Figma size) */
    size?: 'large' | 'small' | 'medium'
    /** @figmaProp none — behavioral (renders inside the button; Figma "Icon left" 24/20px slot) */
    startIcon?: ReactNode
    /** @figmaProp none — behavioral (renders inside the button; Figma "Icon right" 24/20px slot) */
    endIcon?: ReactNode
    /** @figmaProp none — test hook, rendered as `data-testid` */
    dataTest: string
    /**
     * @figmaProp none — legacy test hook rendered as-is on the `<button>`, for apps whose `testIdAttribute`
     * is `data-test` (editor, qnreditor, storage, crm). New tests should query `data-testid` via `dataTest`.
     */
    'data-test'?: string
    /**
     * @figmaProp none — behavioral. Why the action is unavailable. Together with `disabled` the
     * button stays focusable (`aria-disabled` instead of the native attribute), ignores activation
     * and shows the reason on hover, focus and tap (disabled-states DIS-1…DIS-4). Without
     * `disabled` it has no effect.
     */
    disabledReason?: ReactNode
    /**
     * @figmaProp none — behavioral. Busy: spinner centred over the label (the label stays invisible in the layout, so the width is kept), `aria-busy`, focus kept,
     * activation ignored (disabled-states DIS-8, submit-buttons SUB-4). The start is announced politely.
     * Pass a boolean from the first render: the announcement region exists only while `loading` is defined.
     */
    loading?: boolean
    /**
     * @figmaProp none — behavioral. Whether a `loading` button keeps the dialog around it open (no Esc,
     * backdrop, X or Cancel) until it ends; defaults to `true`, the rule for a running save (submit-buttons
     * SUB-8). Pass `false` for an action that is not a save, such as a search or a lookup.
     */
    holdsDialog?: boolean
    /** Language of the default busy announcement; defaults to English. */
    locale?: UiCoreLocale
    /** @figmaProp none — behavioral. Announced when `loading` starts; defaults to "In progress" in `locale`. */
    loadingAnnouncement?: string
}

interface variantTextGrayProps {
    /** @figmaProp Type = textGray→"Quaternary" (transparent bg, text-icon/body #49525f) */
    variant?: 'textGray'
    error?: never
}
interface variantTextWhiteProps {
    /** @figmaProp none — app-specific variant, no Figma counterpart */
    variant?: 'textWhite'
    error?: never
}
interface buttonStandartVariantsProps {
    /** @figmaProp Type = contained→"Primary (Contained)" | outlined→"Secondary (Outlined)" | text→"Tertiary" (teal text) | textGray→"Quaternary" (gray text) | textWhite→none */
    variant?:
        | 'contained'
        | 'outlined'
        | 'text'
        | 'textGray'
        | 'textWhite'
        | 'large'
        | 'small'
        | 'medium'
        | 'error'
        | 'common'
    /** @figmaProp Danger = true→"on" | false→"off" */
    error?: boolean
}

type conditionalProps = variantTextGrayProps | variantTextWhiteProps | buttonStandartVariantsProps

const BtnStyles: Record<
    'contained' | 'outlined' | 'text' | 'textGray' | 'textWhite' | 'large' | 'small' | 'medium' | 'error' | 'common',
    string | undefined
> = {
    contained: style['contained'],
    outlined: style['outlined'],
    text: style['text'],
    textGray: style['textGray'],
    textWhite: style['textWhite'],
    large: style['large'],
    small: style['small'],
    medium: style['medium'],
    error: style['error'],
    common: style['common'],
}
export type StyledButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & commonProps & conditionalProps
/**
 * Developer: daria.bogatiriov@carasent.com
 *
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#13431-18852
 * @remarks Figma "Button" component. Figma property → React prop mapping is annotated
 * per-prop with `@figmaProp` (Type→variant, Size→size, Danger→error). The Figma "State"
 * property (Enabled/Hovered/Focused/Pressed/Disabled) is derived at runtime from the
 * native pseudo-states, `data-pressed` (pressed-state helper) and `disabled`, not a prop.
 * @remarks for icon button add only startIcon prop
 * @remarks for error button no textGray variant
 * @remarks `type` defaults to `'button'`, not the native `'submit'`. Pass `type='submit'`
 * explicitly for the button that submits a form.
 *
 * Custom props:
 * @param variant -  'contained' | 'outlined' | 'text' | 'textGray'
 * @param size -  'large' | 'small' | 'medium'
 * @param startIcon - ReactNode
 * @param endIcon - ReactNode
 * @param error -  boolean
 * @param refLink -  ref to component
 * @param dataTest -  rendered as `data-testid`
 */
export const StyledButton = ({
    variant = 'contained',
    className = '',
    size = 'medium',
    children,
    refLink,
    startIcon,
    endIcon,
    dataTest,
    error,
    style: styleProp,
    disabled,
    disabledReason,
    loading,
    holdsDialog = true,
    loadingAnnouncement,
    locale = 'en',
    onClick,
    // The native default is `submit`, so a bare button placed anywhere inside a <form> fires that
    // form. Almost every button in the fleet is an action that runs its own onClick, and the ones
    // that really do submit say so (StyledDialogFooter's primaryAction passes `type: 'submit'`),
    // so `button` is the safe default and an explicit `type` still wins.
    type = 'button',
    ...otherProps
}: StyledButtonProps): JSX.Element => {
    // A running save keeps the dialog around it open (no Esc / backdrop / X dismissal).
    useReportDialogBusy(Boolean(loading) && holdsDialog)

    const isLarge = size === 'large' || size === 'medium'

    // setup className
    const color = error ? 'error' : 'common'

    const softDisabled = Boolean(disabled) && Boolean(disabledReason)
    const blocked = softDisabled || Boolean(loading)
    const iconSize = isLarge ? 20 : 16

    // Busy: the label and icons stay in the layout, invisible but still the accessible name, and the
    // spinner sits centred over them, so the button keeps its width and height (submit-buttons SUB-4).
    const hideWhenBusy = (node: ReactNode): ReactNode =>
        loading && node ? <span style={{ display: 'inline-flex', opacity: 0 }}>{node}</span> : node

    // preventDefault also cancels the form submit of a `type="submit"` button, including the
    // implicit submit a browser fires on Enter in a form field.
    const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
        if (blocked) {
            event.preventDefault()
            return
        }
        onClick?.(event)
    }

    const button = (
        <button
            {...otherProps}
            // `data-pressed` (ASMA-9003): never disabled, aria-disabled or busy; textWhite's dark-surface press is not designed yet.
            // @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
            {...withPressedState(otherProps, {
                enabled:
                    !disabled && !blocked && String(otherProps['aria-disabled']) !== 'true' && variant !== 'textWhite',
                keyboard: true,
            })}
            type={type}
            disabled={Boolean(disabled) && !blocked}
            aria-disabled={blocked ? true : otherProps['aria-disabled']}
            aria-busy={loading ? true : otherProps['aria-busy']}
            onClick={handleClick}
            className={clsx(
                // ASMA-8210: touch readiness only; the pressed colours come from `data-pressed`, no opacity fade.
                'asma-touch-ready',
                style['asma-ui-core-button'],
                BtnStyles[variant],
                BtnStyles[color],
                BtnStyles[size],
                // Narrower than a phone: a label that does not fit wraps inside a button capped at its
                // container; a label that fits keeps the one-line Figma size (the height floor). Only
                // the label (the one `div` child) gives up width, the icons keep theirs.
                'ui:max-xs:h-auto ui:max-xs:max-w-full ui:max-xs:py-1 ui:max-xs:[&>:not(div)]:shrink-0',
                size === 'small' ? 'ui:max-xs:min-h-8' : 'ui:max-xs:min-h-10',
                className,
            )}
            // A button with a text label must fit its content: as a flex item in a tight row it would
            // otherwise shrink below the icon+label, and since the label is `overflow:hidden` + centered
            // the text clips on BOTH sides ("Apply new versions" → "ply new versic") and the icon gets
            // squeezed. flex-shrink:0 keeps text buttons at content width; icon-only buttons (no
            // children) keep the default shrink + square min-width:40px, so toolbars aren't disturbed.
            style={{
                ...(children ? { flexShrink: 0 } : {}),
                ...(loading ? { position: 'relative' } : {}),
                ...styleProp,
            }}
            ref={refLink}
            data-testid={dataTest}
        >
            {hideWhenBusy(startIcon)}
            {children && (
                <div
                    className={clsx(
                        'ui:max-xs:hyphens-auto ui:max-xs:whitespace-normal ui:max-xs:[overflow-wrap:anywhere]!',
                        'ui:max-xs:text-center',
                    )}
                    style={{
                        opacity: loading ? 0 : undefined,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: isLarge ? '8px' : '4px',
                        paddingLeft: isLarge ? '8px' : '4px',
                        paddingRight: isLarge ? '8px' : '4px',
                    }}
                >
                    {children}
                </div>
            )}
            {hideWhenBusy(endIcon)}
            {loading && (
                <span
                    aria-hidden='true'
                    style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <LoadingIcon width={iconSize} height={iconSize} />
                </span>
            )}
        </button>
    )

    // Keep the tooltip tree mounted even when the reason is removed, so the button retains focus.
    // An enabled button keeps the tooltip closed.
    const tooltipped = (
        <StyledTooltip
            arrow
            title={disabledReason}
            open={softDisabled ? undefined : false}
            openOnTap={softDisabled}
            persistentDescription={softDisabled}
        >
            {button}
        </StyledTooltip>
    )

    // The live region exists before `loading` turns on, otherwise screen readers miss the change. The
    // fragment is always returned, so adding the region never remounts the button.
    return (
        <>
            {tooltipped}
            {loading !== undefined && (
                <span role='status' className='ui:sr-only'>
                    {loading ? loadingAnnouncement ?? IN_PROGRESS[locale] : ''}
                </span>
            )}
        </>
    )
}
