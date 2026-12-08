import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { cn } from 'src/table/helpers/cn'
import { pressedStateHandlers } from 'src/helpers/pressedState'
import { CheckIcon } from '../CheckIcon'

export interface MenuItemProps {
    children?: ReactNode
    selected?: boolean
    disabled?: boolean
    className?: string
    onClick?: (event: MouseEvent<HTMLLIElement>) => void
}

/**
 * Table menu item with a leading check column (replaces MUI `MenuItem`). Native `role="menuitem"`.
 * TASK-404.
 */
export const StyledMenuItem = ({ children, selected, disabled, className, onClick }: MenuItemProps): JSX.Element => {
    const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>): void => {
        if (disabled) return
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            // Once per press: a held key's auto-repeat activates nothing.
            if (event.repeat) return
            onClick?.(event as unknown as MouseEvent<HTMLLIElement>)
        }
    }

    return (
        <li
            role='menuitem'
            aria-disabled={disabled ? true : undefined}
            tabIndex={-1}
            onClick={disabled ? undefined : onClick}
            onKeyDown={handleKeyDown}
            {...pressedStateHandlers({ enabled: !disabled })}
            className={cn(
                // Figma Menus item, Type=Check mark (16048:31636): 40px row, 8px padding, 4px gap, 20px check.
                'ui:text-delta-700 ui:flex ui:items-center ui:gap-x-1 ui:p-2 ui:text-base ui:outline-none',
                'asma-touch-ready',
                // Figma Disabled: text-icon/disabled. Pressed state (47847-229830): at once in, 150ms ease-out back only after a
                // press; hover and selection keep master's timing (none). @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
                disabled
                    ? 'ui:aria-disabled:text-delta-300 ui:cursor-not-allowed'
                    : 'ui:group/item ui:data-[pressed]:text-gama-700 ui:hover:bg-delta-50 ui:[&[role][data-pressed]]:bg-gama-200 ui:cursor-pointer ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
                // Figma Selected=on: bg/selected (gama-25), hover bg/hover-selected (gama-50).
                selected && 'ui:bg-gama-25 ui:hover:bg-gama-50',
                className,
            )}
        >
            <CheckIcon
                width={20}
                height={20}
                color={selected ? 'var(--colors-gama-500)' : 'transparent'}
                // Master's `color 0.2s ease`. A selected row's check follows the pressed label (any CSS rule beats the `color`
                // attribute): at once in, 150ms ease-out back.
                className={cn(
                    'ui:[transition:color_0.2s_ease]',
                    selected &&
                        !disabled &&
                        'ui:group-data-[pressed]/item:text-gama-700 ui:group-data-press-released/item:[transition:color_150ms_ease-out] ui:group-data-pressed/item:transition-none',
                )}
            />
            <span className='ui:pr-2'>{children}</span>
        </li>
    )
}
