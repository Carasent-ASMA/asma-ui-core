import { Children, isValidElement, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { cn } from 'src/helpers/cn'
import { consumerOverrides } from 'src/helpers/classOverride'
import { StyledTooltip, type TooltipProps } from 'src/components/data-display/tooltip'
import { StyledCheckbox } from 'src/components/inputs/checkbox'
import { pressedStateHandlers } from 'src/helpers/pressedState'
import { resolveSx } from 'src/helpers/sx'

// Same wording as the app catalogs (`already_added`). Norwegian is the product default (`<html lang="no">`);
// the shell language switch writes `lang`, so English follows the page rather than a new prop.
const ALREADY_ADDED = { en: 'Already added', no: 'Allerede lagt til' } as const

const alreadyAddedLabel = (): string =>
    (typeof document === 'undefined' ? '' : document.documentElement.lang).toLowerCase().startsWith('en')
        ? ALREADY_ADDED.en
        : ALREADY_ADDED.no

// Only a checked checkbox that is also disabled is "already selected" and not pickable again.
// A checked enabled checkbox is a normal multi-select (FilterDropdown) and must stay silent.
const takenCheckbox = (node: ReactNode): boolean => {
    let taken = false
    Children.forEach(node, (child) => {
        if (taken || !isValidElement(child)) return
        if (child.type === StyledCheckbox) {
            const props = child.props as { checked?: boolean; disabled?: boolean }
            taken = props.checked === true && props.disabled === true
            return
        }
        const nested = (child.props as { children?: ReactNode }).children
        if (nested !== undefined && takenCheckbox(nested)) taken = true
    })
    return taken
}

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#16073-21583
 * Figma "Menus item" (h40, label 16px text-icon/body). Hover gray `#f0f2f4`, separator `#d3d8df`.
 */
export interface StyledMenuItemProps {
    /** @figmaProp content — Type (Only Label / Icon / Checkbox / Check mark) via composition */
    children?: ReactNode
    onClick?: (event: MouseEvent<HTMLLIElement>) => void
    /**
     * Forwarded to the `<li>`, also when disabled — e.g. `stopPropagation` so a menu-item mousedown doesn't
     * dismiss the menu.
     */
    onMouseDown?: (event: MouseEvent<HTMLLIElement>) => void
    onMouseUp?: (event: MouseEvent<HTMLLIElement>) => void
    /** @figmaProp State = true→"Disabled" */
    disabled?: boolean
    /**
     * @figmaProp none — behavioral. Why the item is unavailable. With `disabled` the item stays in
     * arrow-key navigation and shows the reason on hover, focus and tap (disabled-states DIS-1…DIS-3).
     */
    disabledReason?: ReactNode
    /** Side the disabled reason opens on. */
    reasonPlacement?: TooltipProps['placement']
    /** @figmaProp none — behavioral. The item's action is running; pair it with `disabled` and a reason. */
    'aria-busy'?: boolean
    /** @figmaProp State = true→"Selected" */
    selected?: boolean
    /**
     * @figmaProp none — semantic. WAI-ARIA menu item role. Use `menuitemradio` for one-of-many
     * (e.g. a language picker) and `menuitemcheckbox` for on/off items, with `aria-checked`.
     */
    role?: 'menuitem' | 'menuitemradio' | 'menuitemcheckbox'
    /** @figmaProp none — semantic. Checked state; rendered only for `menuitemradio` / `menuitemcheckbox`. */
    'aria-checked'?: boolean
    /** Compact vertical padding (MUI `MenuItem` `dense` parity, DEC-003). */
    dense?: boolean
    /**
     * Hover/focus hint. Optional. When omitted, a checked and disabled checkbox (an option that is
     * already selected and cannot be picked again) gets "Allerede lagt til", or "Already added" when
     * `<html lang>` is English. Pass this to use another phrase, such as "Already in use".
     */
    tooltip?: ReactNode
    value?: unknown
    className?: string
    classes?: { root?: string; selected?: string }
    sx?: unknown
    /**
     * @figmaProp none — legacy test hook on the `<li>`, for apps whose `testIdAttribute` is `data-test`
     * (editor, qnreditor, storage, crm). New tests should query `data-testid`.
     */
    'data-test'?: string
    /** @figmaProp none — test hook on the `<li>`. */
    'data-testid'?: string
}

/**
 * Native `role="menuitem"` (replaces MUI `MenuItem`). Enter/Space activate; a disabled item stays
 * focusable but non-interactive (MUI parity). Public props preserved (DEC-003). TASK-303.
 */
export const StyledMenuItem = ({
    children,
    onClick,
    onMouseDown,
    onMouseUp,
    disabled,
    disabledReason,
    reasonPlacement = 'left',
    'aria-busy': ariaBusy,
    selected,
    role = 'menuitem',
    'aria-checked': ariaChecked,
    dense,
    tooltip,
    className,
    classes,
    sx,
    'data-test': dataTest,
    'data-testid': dataTestId,
    // Accepted for parity (consumed by Select, not needed for menu rendering).
    value: _value,
}: StyledMenuItemProps): JSX.Element => {
    // Enter and Space activate once per press: a held key's auto-repeat does not toggle a checkbox/radio item again.
    const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>): void => {
        if (disabled) return
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            // Bubble the same click as a pointer activation so containing menus can dismiss.
            if (!event.repeat) event.currentTarget.click()
        }
    }

    const reasoned = Boolean(disabled) && Boolean(disabledReason)
    // ASMA-9277: an enabled row's body colour yields to a consumer text colour (`text-error-500` on a
    // destructive "Slett"). The disabled grey does not: a disabled row stays grey. Each 16px gutter and
    // the unselected hover fill yield the same way (`pl-0`, `hover:bg-gama-50`); the selected fills are
    // the selected state and stay.
    const consumerClassName = cn(classes?.root, className)
    const consumerSetsTextColor = consumerOverrides(consumerClassName, 'text-color')

    const row = (
        // False positive: the rule only reads a literal `role`, and every value this prop accepts
        // (menuitem / menuitemradio / menuitemcheckbox) is an interactive role.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <li
            role={role}
            // Required by the radio/checkbox roles, so an omitted value reads as unchecked.
            aria-checked={role === 'menuitem' ? undefined : (ariaChecked ?? false)}
            aria-disabled={disabled ? true : undefined}
            aria-busy={ariaBusy ? true : undefined}
            data-has-reason={reasoned ? '' : undefined}
            tabIndex={-1}
            data-test={dataTest}
            data-testid={dataTestId}
            onClick={disabled ? (event) => event.stopPropagation() : onClick}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onKeyDown={handleKeyDown}
            {...pressedStateHandlers({ enabled: !disabled && !ariaBusy })}
            className={cn(
                // Figma Menus item (node 16073-21583): h40, py8, label Body Base 16px.
                'ui:box-border ui:flex ui:items-center ui:text-base ui:outline-none ui:focus-visible:shadow-[inset_3px_0_var(--colors-focus-ring)]',
                !consumerOverrides(consumerClassName, 'padding-left') && 'ui:pl-4',
                !consumerOverrides(consumerClassName, 'padding-right') && 'ui:pr-4',
                dense ? 'ui:min-h-8 ui:py-1' : 'ui:min-h-10 ui:py-2',
                // ASMA-8210: rows under the 44px touch height grow on phones (min-height only); flush rows
                // cannot take an overlaid hit area, which would steal the neighbour's presses.
                'asma-touch-ready asma-touch-target',
                // Figma Disabled menu item = muted text-icon/disabled (delta-300); enabled = text-icon/body (delta-700).
                // The `aria-disabled:` variant (specificity 0,2,0) keeps the grey winning over any
                // text-* colour a consumer passes via `className` (all utilities are `!important`,
                // so plain classes resolve by stylesheet order, not by the `!` prefix).
                // Figma Menus item: hover bg/hover-default (delta-50); selected bg/selected (gama-25),
                // hovered bg/hover-selected (gama-50).
                disabled
                    ? 'ui:text-delta-300 ui:aria-disabled:text-delta-300 ui:cursor-not-allowed'
                    : cn(
                          !consumerSetsTextColor && 'ui:text-delta-700',
                          'ui:cursor-pointer',
                          selected
                              ? 'ui:hover:bg-gama-50'
                              : !consumerOverrides(consumerClassName, 'hover-background') && 'ui:hover:bg-delta-50',
                          // ASMA-9003 pressed look; `[role]` lifts the fill over the hover fills.
                          // @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
                          'ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role]]:bg-gama-200 ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
                      ),
                selected && cn('ui:bg-gama-25', classes?.selected),
                classes?.root,
                className,
            )}
            style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif', ...resolveSx(sx) }}
        >
            {children}
        </li>
    )

    const title = reasoned ? disabledReason : (tooltip ?? (takenCheckbox(children) ? alreadyAddedLabel() : undefined))

    // StyledTooltip clones its child, so the `<li>` stays a direct `<ul>` child — no wrapper, no
    // broken list semantics. It is always rendered, even without a title, so an item that turns
    // disabled while its action runs is not remounted and keeps focus.
    return (
        <StyledTooltip
            title={title}
            open={title ? undefined : false}
            arrow={!reasoned}
            placement={reasoned ? reasonPlacement : 'top'}
            openOnTap={reasoned}
            persistentDescription={reasoned}
        >
            {row}
        </StyledTooltip>
    )
}
