import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type SyntheticEvent } from 'react'
import { StyledEmptyPage } from 'src/components/feedback/empty-page/StyledEmptyPage'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { StyledCheckbox } from 'src/components/inputs/checkbox/base-ui/StyledCheckbox'
import { FullScreenPicker } from 'src/components/inputs/full-screen-picker/FullScreenPicker'
import { useAnnouncer } from 'src/components/inputs/full-screen-picker/PickerLiveRegion'
import type { PickerText } from 'src/components/inputs/full-screen-picker/pickerCopy'
import { StyledSearchField } from 'src/components/inputs/search-field/StyledSearchField'
import { cn } from 'src/helpers/cn'
import { pressedStateHandlers } from 'src/helpers/pressedState'
import { nextActiveIndex } from './listboxCursor'
import type { AutocompleteRenderOptionState, OptionLiProps } from './StyledSelectAutocomplete'

/** REQ-016: the match count is announced once typing pauses, not on every keystroke. */
const MATCH_ANNOUNCE_DELAY_MS = 500

export interface SelectAutocompletePickerProps<T> {
    open: boolean
    dataTest: string
    listboxId: string
    title?: ReactNode
    /** Plain-text field name: names the listbox, and the dialog when there is no `title`. */
    name: string
    text: PickerText
    options: readonly T[]
    multiple: boolean
    /** Current value: the option (or `null`) with one choice, the chosen options with several. */
    value: T | null | readonly T[]
    /** The field may be emptied: not `disableClearable`, not read-only. */
    clearable: boolean
    isEqual: (a: T, b: T) => boolean
    isOptionDisabled: (option: T) => boolean
    getLabel: (option: T) => string
    getOptionKey?: (option: T) => string | number
    filterOptions?: (options: T[], state: { inputValue: string }) => T[]
    renderOptionRow: (props: OptionLiProps, option: T, state: AutocompleteRenderOptionState) => ReactNode
    optionRowClassName: string
    loading?: boolean
    loadingText: ReactNode
    noOptionsText: ReactNode
    allowSelectAll?: boolean
    selectAllLabel: string
    /**
     * One choice: an option was chosen. The caller applies it, and closes when `close` is set — a tap
     * or Enter; Space chooses and keeps the picker open, as in the attached list.
     */
    onSelect: (event: SyntheticEvent, option: T, close: boolean) => void
    /** One choice: *Fjern valget*. The caller empties the field, closes and announces. */
    onClear: (event: SyntheticEvent) => void
    /** Several choices: *Ferdig*. The caller applies the draft (see `getDraftChanges`) and closes. */
    onApply: (event: SyntheticEvent, draft: T[]) => void
    /** Close button, Escape, Back: a cancel — nothing is applied. */
    onCancel: () => void
}

const emptyRowClassName = 'ui:px-3 ui:py-2 ui:text-sm ui:text-delta-600'
// Figma's Tertiary button here has no label inset: the text starts 8 px in, not 16 px.
const textButtonClassName = 'ui:[&>div]:px-0'

/**
 * The body of `StyledSelectAutocomplete` on a small viewport (ASMA-8468): its own search query
 * (the field's text is left alone), filtering, the 50-row cap, the keyboard, and the choice rules —
 * one choice closes on tap; several choices tick a draft that only *Ferdig* applies. The draft and
 * the clear-row visibility are taken at the moment it opens (REQ-011).
 *
 * @see asma-modules/_docs/frontend/plans/2026-10-19-11-04-plan-full-screen-select-picker-phones.md:218 — TASK-012..018
 */
export function SelectAutocompletePicker<T>({
    open,
    dataTest,
    listboxId,
    title,
    name,
    text,
    options,
    multiple,
    value,
    clearable,
    isEqual,
    isOptionDisabled,
    getLabel,
    getOptionKey,
    filterOptions,
    renderOptionRow,
    optionRowClassName,
    loading,
    loadingText,
    noOptionsText,
    allowSelectAll,
    selectAllLabel,
    onSelect,
    onClear,
    onApply,
    onCancel,
}: SelectAutocompletePickerProps<T>): JSX.Element {
    const [query, setQuery] = useState('')
    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    const [draft, setDraft] = useState<T[]>([])
    const [showClearRow, setShowClearRow] = useState(false)
    // Starts closed even when mounted open: the attached list was open when the viewport crossed
    // into picker mode (a zoom, a narrowed window), and that opening still needs its draft.
    const [session, setSession] = useState(false)
    const [announcement, announce, resetAnnouncement] = useAnnouncer()

    // Every opening starts fresh from the applied value; the draft and the clear-row visibility are
    // then fixed until the picker closes (REQ-011, REQ-012). Reset during render, not in an effect,
    // so the first painted frame is already right. The dialog itself stays mounted while closed:
    // `StyledDialog` can only hand focus back to the field once its modal `<dialog>` has left the
    // top layer, which an unmount does not wait for.
    if (open !== session) {
        setSession(open)
        if (open) {
            setQuery('')
            setActiveIndex(null)
            setDraft(Array.isArray(value) ? [...(value as readonly T[])] : [])
            setShowClearRow(!multiple && clearable && value !== null && !Array.isArray(value))
            // The last session's count or match total must not be read out again on open.
            resetAnnouncement()
        }
    }
    const rowRefs = useRef<(HTMLLIElement | null)[]>([])

    const singleValue = multiple ? null : (value as T | null)
    const isSelected = (option: T): boolean =>
        multiple ? draft.some((chosen) => isEqual(option, chosen)) : singleValue !== null && isEqual(option, singleValue)

    // LIST-4: every option, with no row limit, so the chosen one is always there to open at.
    const filtered = useMemo(() => {
        const base = [...options]
        if (filterOptions) return filterOptions(base, { inputValue: query })
        const needle = query.trim().toLowerCase()
        return needle ? base.filter((option) => getLabel(option).toLowerCase().includes(needle)) : base
        // getLabel is a render-time helper of the parent; options/query/filterOptions are the inputs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options, query, filterOptions])
    const hasSelectAll = Boolean(allowSelectAll && multiple)
    const activeIndexes = hasSelectAll ? [-1, ...filtered.map((_option, index) => index)] : filtered.map((_option, index) => index)
    const selectedIndex = filtered.findIndex(isSelected)

    const { noMatches, matchCount } = text
    useEffect(() => {
        if (query === '') return undefined
        const id = window.setTimeout(
            () => announce(filtered.length === 0 ? noMatches : matchCount(filtered.length)),
            MATCH_ANNOUNCE_DELAY_MS,
        )
        return () => window.clearTimeout(id)
    }, [announce, filtered.length, query, noMatches, matchCount])

    // LIST-10 (AC 7): the picker opens with the chosen option in the middle of the list — with several,
    // the first ticked one in the list's order; with none, at the top. The keyboard starts from the
    // same option (`selectedIndex`). Once per opening, when the rows are there: options still loading
    // at the opening are scrolled to when they arrive. A DOM side effect, not state.
    const openedAtChoice = useRef(false)
    useEffect(() => {
        if (!open) {
            openedAtChoice.current = false
            return
        }
        if (openedAtChoice.current || loading) return
        openedAtChoice.current = true
        // eslint-disable-next-line react-you-might-not-need-an-effect/no-adjust-state-on-prop-change -- a DOM scroll
        if (selectedIndex >= 0) rowRefs.current[selectedIndex]?.scrollIntoView({ block: 'center' })
        // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening, when loaded
    }, [open, loading])

    // `aria-activedescendant` moves the virtual cursor but does not scroll; the row is already drawn.
    const moveCursorTo = (index: number | null): void => {
        setActiveIndex(index)
        if (index !== null && index >= 0) rowRefs.current[index]?.scrollIntoView({ block: 'nearest' })
    }

    // REQ-013: every change to the ticks is announced — the new count, or *Alle valg er fjernet*.
    const updateDraft = (next: T[], message = text.selectedCount(next.length)): void => {
        setDraft(next)
        announce(message)
    }

    const toggle = (option: T): void => {
        const exists = draft.some((chosen) => isEqual(option, chosen))
        updateDraft(exists ? draft.filter((chosen) => !isEqual(option, chosen)) : [...draft, option])
    }

    const allSelected = options.length > 0 && draft.length === options.length
    const toggleAll = (): void => updateDraft(allSelected ? [] : [...options])

    // Several choices only tick the draft, whatever the key: *Ferdig* applies it.
    const choose = (event: SyntheticEvent, option: T, close = true): void => {
        if (isOptionDisabled(option)) return
        if (multiple) toggle(option)
        else onSelect(event, option, close)
    }

    const activateCurrent = (event: SyntheticEvent, close: boolean): void => {
        if (activeIndex === -1) toggleAll()
        else if (activeIndex !== null && filtered[activeIndex] !== undefined) choose(event, filtered[activeIndex], close)
    }

    // Escape is left to `StyledDialog`, so close button, Escape and Back share one cancel path.
    const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            moveCursorTo(nextActiveIndex(activeIndexes, activeIndex, selectedIndex, event.key === 'ArrowDown' ? 1 : -1))
        } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault()
            moveCursorTo(activeIndexes[event.key === 'Home' ? 0 : activeIndexes.length - 1] ?? null)
        } else if (event.key === 'Enter') {
            event.preventDefault()
            activateCurrent(event, true)
        } else if (event.key === ' ' && query === '' && activeIndex !== null) {
            // Space types into the search unless the user is already on a row with nothing typed.
            event.preventDefault()
            activateCurrent(event, false)
        }
    }

    // The list is a Tab stop of its own (after the search and the header buttons), driven like the
    // attached list: arrows move the 3 px active-row marker; Enter chooses and closes, Space chooses
    // and stays. Space always chooses here — there is no text to type into.
    const handleListKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
        if (event.key !== ' ') {
            handleKeyDown(event)
            return
        }
        event.preventDefault()
        activateCurrent(event, false)
    }

    // Tabbing into the list lands the marker on the chosen row (or the first one), so it is visible.
    const placeCursorOnFocus = (): void => {
        if (activeIndex === null) moveCursorTo(selectedIndex >= 0 ? selectedIndex : (activeIndexes[0] ?? null))
    }

    const optionId = (index: number): string => `${dataTest}-option-${index}`
    let activeOptionId: string | undefined
    if (activeIndex === -1 && hasSelectAll) activeOptionId = `${dataTest}-select-all`
    else if (activeIndex !== null && filtered[activeIndex] !== undefined) activeOptionId = optionId(activeIndex)

    const renderRow = (option: T, index: number): ReactNode => {
        const disabled = isOptionDisabled(option)
        const selected = isSelected(option)
        const props: OptionLiProps = {
            key: getOptionKey ? String(getOptionKey(option)) : `${getLabel(option)}-${index}`,
            ref: (node: HTMLLIElement | null) => {
                rowRefs.current[index] = node
            },
            role: 'option',
            id: optionId(index),
            'aria-selected': selected,
            'aria-disabled': disabled || undefined,
            'data-active': activeIndex === index ? '' : undefined,
            className: optionRowClassName,
            // A tap must not move focus: after a search it would drop the on-screen keyboard mid-list.
            onMouseDown: (event) => event.preventDefault(),
            onClick: (event) => choose(event, option),
            onMouseMove: () => setActiveIndex(null),
            ...pressedStateHandlers({ enabled: !disabled }),
        }
        return renderOptionRow(props, option, { selected, index, inputValue: query, inPicker: true })
    }

    // Rows are built only while open: every select on a phone keeps a closed picker mounted.
    const renderListContent = (): ReactNode => {
        if (!open) return null
        if (loading) {
            return (
                <li role='presentation' className={emptyRowClassName}>
                    {loadingText}
                </li>
            )
        }
        if (filtered.length === 0) {
            const emptyText = query === '' ? noOptionsText : text.noMatches
            // The full-screen picker shows the Design System empty state, not the attached list's text row;
            // a node the caller built (often a `StyledEmptyPage` already) renders as given. The row fills the
            // rest of the sheet, so the empty state sits in its middle.
            return (
                <li role='presentation' data-testid={`${dataTest}-picker-empty`} className='ui:flex ui:grow'>
                    {typeof emptyText === 'string' ? <StyledEmptyPage emptyText={emptyText} /> : emptyText}
                </li>
            )
        }
        return filtered.map(renderRow)
    }
    // eslint-disable-next-line react-hooks/refs -- per-row ref callbacks feed scrollIntoView
    const listContent = renderListContent()
    const showsEmptyState = open && !loading && filtered.length === 0

    const search = (
        <StyledSearchField
            dataTest={`${dataTest}-picker-search`}
            label={text.search}
            value={query}
            fullWidth
            onChange={(event) => {
                setQuery(event.target.value)
                setActiveIndex(null)
            }}
            onClear={() => {
                setQuery('')
                setActiveIndex(null)
            }}
            onKeyDown={handleKeyDown}
            autoComplete='off'
            slotProps={{
                htmlInput: {
                    role: 'combobox',
                    'aria-controls': listboxId,
                    'aria-expanded': true,
                    'aria-activedescendant': activeOptionId,
                    'aria-autocomplete': 'list',
                },
            }}
        />
    )

    let headerRow: ReactNode
    if (multiple) {
        headerRow = (
            <SelectionRow
                dataTest={dataTest}
                count={text.selectedCount(draft.length)}
                clearAllLabel={clearable ? text.clearAll : undefined}
                clearAllShown={draft.length > 0}
                doneLabel={text.done}
                onClearAll={() => updateDraft([], text.clearedAll)}
                onDone={(event) => onApply(event, draft)}
            />
        )
    } else if (showClearRow) {
        headerRow = <ClearRow dataTest={dataTest} label={text.clearOne} onClear={onClear} />
    }

    return (
        <FullScreenPicker
            open={open}
            onClose={onCancel}
            dataTest={`${dataTest}-picker`}
            title={title}
            fallbackName={name}
            closeLabel={text.close}
            search={search}
            headerRow={headerRow}
            announcement={announcement}
        >
            <ul
                id={listboxId}
                role='listbox'
                aria-label={name}
                aria-multiselectable={multiple || undefined}
                // Without a Tab stop of its own, the browser makes the scrolling body focusable
                // instead: a plain outline and no arrow keys. The active row is the focus indicator;
                // with no rows (*No matches*) the list keeps the browser outline, so focus stays visible.
                tabIndex={0}
                aria-activedescendant={activeOptionId}
                onKeyDown={handleListKeyDown}
                onFocus={placeCursorOnFocus}
                className={cn(
                    // The 16 px side insets come from the `FullScreenPicker` body.
                    'ui:m-0 ui:list-none ui:p-0 ui:[&>li:not(:last-child)]:shadow-[inset_0_-1px_0_var(--colors-delta-200)]',
                    // Empty: the list fills the picker body's column so its empty state can centre in it.
                    showsEmptyState && 'ui:flex ui:grow ui:flex-col',
                    activeIndexes.length > 0 && 'ui:outline-none',
                    // Figma picker rows (set on the list, so custom `renderOption` rows follow too; the
                    // *No matches* / loading row keeps its own look): label `text-icon/body` (delta-700),
                    // 16 px after the label (row `pr-8` + label `pr-8`). A pressed row keeps its own
                    // gama-700 label (ASMA-9003), which this stronger selector would otherwise beat.
                    'ui:[&>li[role=option]:not([data-pressed])]:text-delta-700 ui:[&>li[role=option]]:pr-4',
                    // Several choices: a ticked row stays white, the checkbox carries the state.
                    // One choice: `pl-8 gap-4` around the 20 px check; selected row on `bg/selected`
                    // (#f3fafa = gama-25), also while hovered.
                    multiple
                        ? 'ui:[&>li[aria-selected=true]:not(:hover)]:bg-white'
                        : 'ui:[&>li[aria-selected=true]:not([aria-disabled=true])]:bg-gama-25 ui:[&>li[role=option]]:gap-x-1 ui:[&>li[role=option]]:pl-2',
                )}
            >
                {hasSelectAll && (
                    // Same contract as the attached list: the search keeps focus and drives this row
                    // through `aria-activedescendant`; the click is the pointer path.
                    // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                    <li
                        id={`${dataTest}-select-all`}
                        role='option'
                        aria-selected={allSelected}
                        data-active={activeIndex === -1 ? '' : undefined}
                        tabIndex={-1}
                        onMouseDown={(event) => event.preventDefault()}
                        {...pressedStateHandlers({ enabled: true })}
                        onClick={toggleAll}
                        className={optionRowClassName}
                    >
                        {activeIndex === -1 && (
                            <span
                                aria-hidden='true'
                                className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
                            />
                        )}
                        <StyledCheckbox
                            dataTest={`${dataTest}-picker-select-all`}
                            checked={allSelected}
                            indeterminate={draft.length > 0 && !allSelected}
                            size='medium'
                            checkboxClassName='ui:!h-4 ui:!w-4'
                            hideWrapper
                            decorative
                        />
                        <span className='ui:min-w-0 ui:flex-1 ui:wrap-break-word'>{selectAllLabel}</span>
                    </li>
                )}
                {listContent}
            </ul>
        </FullScreenPicker>
    )
}

interface SelectionRowProps {
    dataTest: string
    count: string
    /** *Clear all selections*, when the field may be emptied (not required). */
    clearAllLabel?: string
    /** Something is ticked: the clear button is visible and usable. */
    clearAllShown: boolean
    doneLabel: string
    onClearAll: () => void
    onDone: (event: SyntheticEvent) => void
}

/**
 * Figma "Selected row" (several choices): count + *Clear all selections* on the left, *Done* pinned
 * right; 24 px keep the clear button off *Done* (REQ-013, REQ-014). The left group wraps onto two
 * lines first. Only when *Done* does not fit beside even its narrowest form — a small screen with a
 * larger text size — does *Done* wrap onto a line of its own, still on the right, instead of
 * running over the count.
 *
 * With nothing ticked the clear button keeps its place, only invisible (`visibility: hidden` —
 * neither focusable nor read out). On a narrow screen the group wraps onto two lines, and the first
 * tick must not grow the row, push the list down or move *Done* (AC 10).
 */
const SelectionRow = ({ dataTest, count, clearAllLabel, clearAllShown, doneLabel, onClearAll, onDone }: SelectionRowProps): JSX.Element => (
    <div className='ui:flex ui:flex-wrap ui:items-center ui:gap-x-6 ui:gap-y-2 ui:px-4 ui:py-2' data-testid={`${dataTest}-picker-selection-row`}>
        {/* Basis 0 and a min-content floor: the row breaks before *Done* only when the group cannot
            shrink any further; otherwise the group takes the room left and wraps inside it. */}
        <div className='ui:flex ui:min-w-min ui:flex-[1_1_0%] ui:flex-wrap ui:items-center ui:gap-x-1'>
            <span className='ui:text-delta-600 ui:text-base' data-testid={`${dataTest}-picker-count`}>
                {count}
            </span>
            {clearAllLabel !== undefined && (
                <StyledButton
                    dataTest={`${dataTest}-picker-clear-all`}
                    variant='text'
                    className={cn(textButtonClassName, !clearAllShown && 'ui:invisible')}
                    onClick={onClearAll}
                >
                    {clearAllLabel}
                </StyledButton>
            )}
        </div>
        <StyledButton dataTest={`${dataTest}-picker-done`} variant='contained' className='ui:ml-auto ui:shrink-0 ui:whitespace-nowrap' onClick={onDone}>
            {doneLabel}
        </StyledButton>
    </div>
)

/** Figma clear row (one choice, optional field, value chosen): only *Clear selection* (REQ-011). */
const ClearRow = ({ dataTest, label, onClear }: { dataTest: string; label: string; onClear: (event: SyntheticEvent) => void }): JSX.Element => (
    <div className='ui:flex ui:px-4 ui:py-2' data-testid={`${dataTest}-picker-clear-row`}>
        <StyledButton dataTest={`${dataTest}-picker-clear`} variant='text' className={textButtonClassName} onClick={onClear}>
            {label}
        </StyledButton>
    </div>
)
