import { useEffect, useRef, type KeyboardEvent } from 'react'
import { cn } from 'src/helpers/cn'
import { StyledSelectItem } from '../select/StyledSelectItem'
import type { PhoneCountryChoice, RenderCountryFlag } from './types'

export interface CountryCodeOptionsProps {
    dataTest: string
    /** Already filtered — the caller owns the query. */
    visible: readonly PhoneCountryChoice[]
    selectedIso2: string
    activeIndex: number | null
    optionId: (index: number) => string
    onSelect: (iso2: string) => void
    listId: string
    /** Accessible name for the list. Consumer copy, same string that titles the mobile sheet. */
    label: string
    renderFlag?: RenderCountryFlag
    className?: string
    /**
     * Makes the list a Tab stop of its own (the mobile sheet, ASMA-8468), driven by these keys and
     * the 3 px active-row marker. Without it the list is only driven from the combobox (desktop).
     */
    onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
    /** Tabbing into the list: put the active-row marker on a row. */
    onFocus?: () => void
    /** The list is showing: each opening starts at the chosen country (LIST-10, AC 17). */
    open?: boolean
}

/**
 * The country listbox. Presentation only — filtering, the active row and the keyboard live in
 * [[useCountryPicker]], so the desktop trigger and the mobile sheet render the same list.
 */
export const CountryCodeOptions = ({
    dataTest,
    visible,
    selectedIso2,
    activeIndex,
    optionId,
    onSelect,
    listId,
    label,
    renderFlag,
    className,
    onKeyDown,
    onFocus,
    open,
}: CountryCodeOptionsProps): JSX.Element => {
    const isKeyboardTarget = onKeyDown !== undefined
    const listRef = useRef<HTMLUListElement>(null)

    useEffect(() => {
        // LIST-10 (AC 17): the list opens with the chosen country in the middle, also after a tap —
        // the effect below only follows the keyboard's active row. A frame later, once the sheet or
        // popover is laid out.
        if (!open) return undefined
        const id = requestAnimationFrame(() => {
            const index = visible.findIndex((country) => country.iso2 === selectedIso2)
            if (index < 0) return
            listRef.current?.querySelector(`#${CSS.escape(optionId(index))}`)?.scrollIntoView({ block: 'center' })
        })
        return () => cancelAnimationFrame(id)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
    }, [open])

    useEffect(() => {
        // Keep the active row in view: `aria-activedescendant` moves the virtual cursor but does
        // not scroll, so a keyboard user would otherwise arrow into an invisible row.
        if (activeIndex === null) return
        listRef.current?.querySelector(`#${CSS.escape(optionId(activeIndex))}`)?.scrollIntoView({ block: 'nearest' })
    })

    return (
        <ul
            ref={listRef}
            id={listId}
            role='listbox'
            aria-label={label}
            data-testid={`${dataTest}-listbox`}
            // A scrolling list with no Tab stop of its own is made focusable by the browser anyway —
            // with a plain outline and no arrow keys — so the sheet makes it a real one.
            tabIndex={isKeyboardTarget ? 0 : undefined}
            aria-activedescendant={isKeyboardTarget && activeIndex !== null ? optionId(activeIndex) : undefined}
            onKeyDown={onKeyDown}
            onFocus={onFocus}
            className={cn(
                'ui:m-0 ui:min-h-0 ui:flex-1 ui:list-none ui:overflow-y-auto ui:p-0',
                isKeyboardTarget && visible.length > 0 && 'ui:outline-none',
                // Figma Menus separator (border/separator, delta-200) between rows, as in StyledSelect:
                // an inset shadow, not a border, so every row stays exactly 40px, and set on the list so
                // the last row never gets one (no row-level `last:` rule that another bundle can drop).
                'ui:[&>li:not(:last-child)]:shadow-[inset_0_-1px_0_var(--colors-delta-200)]',
                className,
            )}
        >
            {visible.map((country, index) => (
                <StyledSelectItem
                    key={country.iso2}
                    id={optionId(index)}
                    selected={country.iso2 === selectedIso2}
                    active={index === activeIndex}
                    onClick={() => onSelect(country.iso2)}
                >
                    {/* One wrapper: StyledSelectItem puts children inside a single flex-1 span,
                        so the name/code split has to happen in here. */}
                    <span className='ui:flex ui:w-full ui:items-center ui:justify-between ui:gap-2'>
                        <span className='ui:flex ui:min-w-0 ui:items-center ui:gap-2'>
                            {renderFlag?.(country.iso2, 'eager')}
                            <span className='ui:truncate'>{country.name}</span>
                        </span>
                        <span className='ui:text-delta-800 ui:shrink-0 ui:font-medium'>{`+${country.dialCode}`}</span>
                    </span>
                </StyledSelectItem>
            ))}
        </ul>
    )
}
