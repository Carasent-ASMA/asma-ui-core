import type { MouseEvent, ReactNode } from 'react'
import { CheckIcon } from 'src/components/icons'
import { cn } from 'src/helpers/cn'
import { consumerOverrides } from 'src/helpers/classOverride'
import { pressedStateHandlers } from 'src/helpers/pressedState'

export interface StyledSelectItemProps {
    value?: unknown
    /** Needed when a parent listbox points `aria-activedescendant` at this row. */
    id?: string
    children?: ReactNode
    selected?: boolean
    active?: boolean
    disabled?: boolean
    className?: string
    onClick?: (event: MouseEvent<HTMLLIElement>) => void
}

/**
 * Option row for `StyledSelect` (replaces MUI `MenuItem` in the select context). `role="option"`
 * with a leading check column for the selected state. Public props preserved (DEC-003). TASK-402.
 */
export const StyledSelectItem = ({
    id,
    children,
    selected,
    active,
    disabled,
    className,
    onClick,
}: StyledSelectItemProps): JSX.Element => (
    // The combobox trigger keeps DOM focus and controls this option through aria-activedescendant;
    // this row only renders that active state and receives mouse selection.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
    <li
        id={id}
        role='option'
        aria-selected={selected ? true : false}
        aria-disabled={disabled ? true : undefined}
        tabIndex={-1}
        onMouseDown={(event) => event.preventDefault()}
        onClick={disabled ? undefined : onClick}
        {...pressedStateHandlers({ enabled: !disabled })}
        className={cn(
            // Figma Menus item Type=Check mark (16073:20261): Body Base 16/lh24 in text-icon/body (delta-700),
            // 8px left / 16px right, a 20px check, gap 4, a 1px border/separator between rows.
            // ASMA-8220 (TB-14) touch fixes; also covers CountryCodeOptions, which renders this component.
            'asma-touch-ready',
            // h40 = py8 + Body Base lh24.
            'ui:relative ui:box-border ui:min-h-10 ui:items-center ui:py-2 ui:pr-4 ui:pl-2 ui:text-base ui:outline-none ui:not-last:shadow-[inset_0_-1px_0_0_var(--colors-delta-200)]',
            // ASMA-9277: a consumer `hidden` (an option kept only as the empty placeholder) replaces the row's flex,
            // and a consumer gap (`gap-2` before an icon) the 4px one.
            !consumerOverrides(className, 'display') && 'ui:flex',
            !consumerOverrides(className, 'gap') && 'ui:gap-1',
            disabled
                ? 'ui:text-delta-300 ui:cursor-not-allowed'
                : cn(
                      // Figma Menus item: hover bg/hover-default; selected bg/selected, hovered bg/hover-selected.
                      'ui:group/option ui:text-delta-700 ui:cursor-pointer',
                      selected ? 'ui:hover:bg-gama-50' : 'ui:hover:bg-delta-50',
                      // ASMA-9003: the menu item's pressed look. @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
                      'ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role]]:bg-gama-200 ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
                  ),
            selected && 'ui:bg-gama-25',
            className,
        )}
    >
        {active && (
            // Absolutely positioned so the 4px active border cannot change the option's content box.
            <span
                aria-hidden='true'
                data-select-active-indicator
                className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
            />
        )}
        <span className='ui:flex ui:w-5 ui:justify-center'>
            {selected && (
                <CheckIcon
                    width={20}
                    height={20}
                    className='ui:text-gama-500 ui:group-data-[pressed]/option:text-gama-700 ui:group-data-press-released/option:transition-colors ui:group-data-press-released/option:duration-150 ui:group-data-press-released/option:ease-[ease-out]'
                />
            )}
        </span>
        {/* Two lines, then ellipsis (ASMA-7847) — see StyledSelectAutocomplete's option label. */}
        <span className='ui:line-clamp-2 ui:min-w-0 ui:flex-1 ui:wrap-break-word'>{children}</span>
    </li>
)
