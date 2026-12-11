import {
    autoUpdate,
    flip,
    FloatingPortal,
    offset,
    shift,
    size as sizeMiddleware,
    useDismiss,
    useFloating,
    useInteractions,
    useMergeRefs,
    useRole,
} from '@floating-ui/react'
import {
    startTransition,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type HTMLAttributes,
    type KeyboardEvent,
    type ReactNode,
    type SyntheticEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { StyledChip } from 'src/components/data-display/chip'
import { CheckIcon, ChevronDownIcon, CloseIcon, PlusIconCircle } from 'src/components/icons'
import { StyledCheckbox } from 'src/components/inputs/checkbox/base-ui/StyledCheckbox'
import { consumerSizesField, fieldWidthStyle, type FieldWidth } from 'src/components/inputs/field-styles'
import { cn } from 'src/helpers/cn'
import { pressedStateHandlers } from 'src/helpers/pressedState'
import { useBackCloses } from 'src/hooks/useBackCloses.hook'
import {
    getOpenModalDialogAncestor,
    shouldUsePopoverTopLayer,
    TOP_LAYER_PROPS,
    TOP_LAYER_RESET_STYLE,
    useTopLayerRef,
} from 'src/hooks/useTopLayer.hook'
import { LoadingIcon } from 'src/table/shared-components/LoadingIcon'
import { useFullScreenPickerMediaQuery } from 'src/hooks/useMediaQuery.hook'
import { PickerLiveRegion, useAnnouncer } from 'src/components/inputs/full-screen-picker/PickerLiveRegion'
import { getPickerText, type PickerText } from 'src/components/inputs/full-screen-picker/pickerCopy'
import { readFieldName, type FieldName } from './readFieldName'
import { getDraftChanges } from './draftChanges'
import { nextActiveIndex } from './listboxCursor'
import { SelectAutocompletePicker } from './SelectAutocompletePicker'
import style from './StyledSelectAutocomplete.module.scss'

export type AutocompleteChangeReason = 'createOption' | 'selectOption' | 'removeOption' | 'clear' | 'blur'
export type AutocompleteInputChangeReason = 'input' | 'reset' | 'clear'

export interface AutocompleteRenderOptionState {
    selected: boolean
    index: number
    inputValue: string
    /** The row is drawn in the full-screen picker (ASMA-8468): show the full label, no line clamp. */
    inPicker?: boolean
}

/** Props the combobox hands to `renderInput`; spread straight onto `StyledInputField`. */
export interface AutocompleteRenderInputParams {
    disabled?: boolean
    size?: 'small' | 'medium'
    fullWidth?: boolean
    error?: boolean
    helperText?: ReactNode
    value: string
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    onFocus?: () => void
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
    slotProps: {
        htmlInput: Record<string, unknown> & { ref?: React.Ref<HTMLInputElement> }
        input: {
            ref: React.Ref<HTMLDivElement>
            startAdornment?: ReactNode
            endAdornment?: ReactNode
            onClick?: (event: React.MouseEvent<HTMLElement>) => void
        }
    }
}

export type OptionLiProps = HTMLAttributes<HTMLLIElement> & {
    key?: string
    ref?: React.Ref<HTMLLIElement>
    [dataAttr: `data-${string}`]: unknown
}

type SingleValue<T> = T | null
type MultiValue<T> = T[]

// Value shape mirrors MUI Autocomplete's generic resolution (used to keep the generic params live).
type AutocompleteValue<T, Multiple, DisableClearable, FreeSolo> = Multiple extends true
    ? MultiValue<T>
    : FreeSolo extends true
      ? T | string | null
      : DisableClearable extends true
        ? T
        : SingleValue<T>

// The generic signature (T, Multiple, DisableClearable, FreeSolo) is preserved for call-site
// compatibility; the runtime only branches on `multiple`.
/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#20474-29075
 * Figma "Autocomplete". The trigger is the outlined **Input field** (shared `field-styles`: 40px,
 * border enabled delta-500/`#7a899e`, hover gama-300, focus 3px `color.focus.ring`, error error-500,
 * error + focus 3px error-500),
 * so the field **State** (Enabled/Hovered/Focused/Error/Read-only) ← focus/open + `error`/`readOnly`/
 * `disabled`. **Filled** ← selected value(s): single fills the input text, multiple renders **Tag
 * chips** (`StyledChip`: h32, radius25, label 16/delta-700 — node 20475-29954). The dropdown is the
 * **Menus** surface (node 16073-19226): radius 4 (Figma `menus` token), border delta-300, Menus shadow. Popup indicator =
 * `+` (`PlusIconCircle`, multiple) or chevron (single); clear = `CloseIcon`. Non-annotated props are
 */
export interface StyledSelectAutocompleteProps<
    T,
    Multiple extends boolean | undefined = false,
    DisableClearable extends boolean | undefined = false,
    FreeSolo extends boolean | undefined = false,
> {
    /** @figmaProp none — test hook */
    dataTest: string
    /** @figmaProp options → dropdown list rows (Menus items / Recipient list items) */
    options: readonly T[]
    /** @figmaProp none — renders the Figma "Input field" trigger (field State/Filled live here) */
    renderInput: (params: AutocompleteRenderInputParams) => ReactNode
    // Input value is a loose union (the runtime accepts any shape); onChange stays precise via the
    // conditional AutocompleteValue, which also keeps the Multiple/DisableClearable/FreeSolo generics live.
    /** @figmaProp Filled — single: input text; multiple: Tag chips (StyledChip) */
    value?: SingleValue<T> | MultiValue<T> | string | undefined
    defaultValue?: SingleValue<T> | MultiValue<T> | string | undefined
    onChange?: (
        event: SyntheticEvent,
        value: AutocompleteValue<T, Multiple, DisableClearable, FreeSolo>,
        reason: AutocompleteChangeReason,
        details?: { option: T },
    ) => void
    getOptionLabel?: (option: T) => string
    /** Stable React key per option, independent of the label — required when labels can collide. */
    getOptionKey?: (option: T) => string | number
    isOptionEqualToValue?: (option: T, value: T) => boolean
    renderOption?: (props: OptionLiProps, option: T, state: AutocompleteRenderOptionState) => ReactNode
    renderValue?: (value: MultiValue<T>, getItemProps: (opts: { index: number }) => OptionLiProps) => ReactNode
    filterOptions?: (options: T[], state: { inputValue: string }) => T[]
    groupBy?: (option: T) => string
    loading?: boolean
    loadingText?: ReactNode
    noOptionsText?: ReactNode
    /** @figmaProp State = true→"Disabled" */
    disabled?: boolean
    /** @figmaProp State = true→"Read-only" (chips lose their delete button; no popup/clear icons) */
    readOnly?: boolean
    error?: boolean
    helperText?: ReactNode
    /** @figmaProp none — FieldSize (both render the 40px field) */
    size?: 'small' | 'medium'
    /**
     * Option-row density in the popover. `'compact'` (default) matches the Figma Menus item at 40px
     * (`min-h-10`); `'regular'` gives a roomier 48px row (`min-h-12`). Rows still grow taller when a
     * label wraps to a second line — this only sets the minimum. Does not affect the 32px select-all
     * header, the input field, or single-select rows' left check column.
     */
    rowSize?: 'compact' | 'regular'
    /** @figmaProp Clear (trigger clear button) */
    disableClearable?: boolean
    freeSolo?: boolean
    open?: boolean
    onOpen?: (event?: SyntheticEvent) => void
    onClose?: (event?: SyntheticEvent, reason?: string) => void
    disableCloseOnSelect?: boolean
    inputValue?: string
    onInputChange?: (event: SyntheticEvent | null, value: string, reason: AutocompleteInputChangeReason) => void
    /** @figmaProp popup indicator — defaults to `+` (PlusIconCircle) when multiple, else chevron */
    popupIcon?: ReactNode
    autoHeight?: boolean
    /** Cap on the attached list's height in px (it still shrinks to the room left in the viewport). Defaults to 320. */
    maxListHeight?: number
    /** @figmaProp Filled shape — true renders Tag chips + `+` indicator (Figma "multiple select") */
    multiple?: Multiple
    allowSelectAll?: boolean
    selectAllLabel?: string
    /**
     * Field width pattern step; Full by default. A width or max-width class in `className` or
     * `wrapperClassName` takes precedence over it.
     */
    width?: FieldWidth
    /** @deprecated Fields are Full by default; use `width`. */
    fullWidth?: boolean
    /** Accepted for MUI parity; single-select already omits selected options via filtering. */
    filterSelectedOptions?: boolean
    getOptionDisabled?: (option: T) => boolean
    classes?: { root?: string; paper?: string; listbox?: string }
    className?: string
    wrapperClassName?: string
    /** Style/class the portalled listbox (MUI `slotProps.popper` parity); e.g. raise its z-index above an overlay. */
    slotProps?: { popper?: { className?: string; style?: CSSProperties } }
    sx?: unknown
    /**
     * Title of the full-screen picker on a small viewport (ASMA-8468). Defaults to the field's label,
     * read when the picker opens from the input's `<label>`, `aria-labelledby` or `aria-label`. With
     * none, there is no title and the dialog and list are named by the placeholder, else by
     * `pickerText.search`.
     */
    pickerTitle?: ReactNode
    /** Overrides for any picker string (*Ferdig*, *Fjern valget*, counts, …). */
    pickerText?: Partial<PickerText>
    /** Language of the default picker copy and of the clear and popup buttons' names. Defaults to English, like the rest of ui-core. */
    locale?: 'no' | 'en'
    /**
     * Keep the attached list on every viewport. By default the list opens as a full-screen picker
     * below 744 CSS px wide or at most 480 CSS px high (ASMA-8468).
     */
    disableFullScreenPicker?: boolean
}

const objectLabel = <T,>(option: T): string => {
    if (typeof option === 'object' && option !== null && 'label' in option) return String((option as { label: unknown }).label)
    return String(option)
}
const isOptionObjectDisabled = <T,>(option: T): boolean =>
    typeof option === 'object' && option !== null && 'disabled' in option && Boolean((option as { disabled?: unknown }).disabled)

/**
 * Rows the attached list draws with a keystroke. Every option is listed (long-lists pattern LIST-4): the rows
 * past these follow once the query has stayed still for DRAW_REST_AFTER_MS, in a transition that the next
 * keystroke interrupts, so typing stays quick in a list of thousands. They come at once for a cursor past the
 * first rows and for a list that opens at a choice further down (LIST-10). Until ASMA-9087 the list stopped at
 * FIRST_ROWS and hid every later option.
 */
const FIRST_ROWS = 100
const DRAW_REST_AFTER_MS = 150

/**
 * single + multiple selection (with tag chips + optional select-all), type-ahead filtering,
 * async `loading`, grouping, and the MUI `renderInput`/`renderOption`/`renderValue` callback
 *
 * ponytail: `freeSolo` is accepted (arbitrary input is emitted via onInputChange) but not turned
 * into option values; exact keyboard-parity edge cases are Chromatic/axe-gated.
 */
export function StyledSelectAutocomplete<
    T,
    Multiple extends boolean | undefined = false,
    DisableClearable extends boolean | undefined = false,
    FreeSolo extends boolean | undefined = false,
>({
    dataTest,
    options,
    renderInput,
    value,
    onChange,
    getOptionLabel,
    getOptionKey,
    isOptionEqualToValue,
    renderOption,
    renderValue,
    filterOptions,
    loading,
    loadingText = 'Loading…',
    noOptionsText = 'No options',
    disabled,
    readOnly,
    error,
    helperText,
    size = 'small',
    rowSize = 'compact',
    disableClearable,
    disableCloseOnSelect,
    popupIcon,
    autoHeight,
    maxListHeight = 320,
    multiple,
    allowSelectAll,
    selectAllLabel = 'Select all',
    width = 'full',
    fullWidth: _fullWidth,
    classes,
    inputValue: controlledInput,
    onInputChange,
    open: controlledOpen,
    onOpen,
    onClose,
    className,
    wrapperClassName,
    getOptionDisabled,
    slotProps,
    pickerTitle,
    pickerText,
    locale = 'en',
    disableFullScreenPicker,
}: StyledSelectAutocompleteProps<T, Multiple, DisableClearable, FreeSolo>): JSX.Element {
    const isMultiple = multiple === true
    const isPicker = useFullScreenPickerMediaQuery() && !disableFullScreenPicker
    const [fieldName, setFieldName] = useState<FieldName>({ label: '', name: '' })
    const [fieldAnnouncement, announceToField] = useAnnouncer()
    const resolvedPickerText = getPickerText(locale, pickerText)
    const getLabel = getOptionLabel ?? objectLabel
    const isEqual = (a: T, b: T): boolean => (isOptionEqualToValue ? isOptionEqualToValue(a, b) : a === b)

    const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
    const open = controlledOpen ?? uncontrolledOpen
    // Whether the attached list draws only its first FIRST_ROWS rows: a new query and a closed list start there.
    const [firstRowsOnly, setFirstRowsOnly] = useState(true)
    // LIST-10: the list opens at the first chosen option. Once the user types or chooses, it stays where it is.
    const [scrollToChoice, setScrollToChoice] = useState(true)
    const setOpen = (next: boolean): void => {
        // Read-only / disabled fields are display-only: no path (click, keyboard, icon, typing) may
        // open the popup. Closing is always allowed. Gating here is the single root cause — the input's
        // onClick and ArrowDown handler both call setOpen(true) and previously ignored readOnly.
        if (next && (readOnly || disabled)) return
        if (controlledOpen === undefined) setUncontrolledOpen(next)
        // Read on every opening, not only in picker mode: the viewport can cross into picker mode
        // while the attached list is open.
        if (next) setFieldName(readFieldName(inputRef.current))
        if (next) onOpen?.()
        else {
            setActiveIndex(null)
            setFirstRowsOnly(true)
            onClose?.()
        }
    }

    const [uncontrolledInput, setUncontrolledInput] = useState('')
    const inputValue = controlledInput ?? uncontrolledInput
    const setInputValue = (event: SyntheticEvent | null, next: string, reason: AutocompleteInputChangeReason): void => {
        // A typed, cleared or emptied query starts from the first rows again. The label the list writes after a
        // choice keeps the rows it has, and the cursor with them.
        if (next !== inputValue && (reason !== 'reset' || next === '')) {
            setFirstRowsOnly(true)
            setScrollToChoice(false)
        }
        if (controlledInput === undefined) setUncontrolledInput(next)
        onInputChange?.(event, next, reason)
    }

    const [activeIndex, setActiveIndex] = useState<number | null>(null)
    const listboxId = `${dataTest}-listbox`
    const listRef = useRef<(HTMLElement | null)[]>([])
    const inputRef = useRef<HTMLInputElement>(null)
    // Popup box sizing driven off the reference (input) rect via the `size` middleware. Kept in state
    // (not written imperatively) so React owns the style and can't clobber it between position updates.
    const [popperWidth, setPopperWidth] = useState<number | null>(null)
    const [popperMaxHeight, setPopperMaxHeight] = useState<number | null>(null)

    const selectedArray: T[] = isMultiple ? (Array.isArray(value) ? (value) : []) : []
    const singleValue = !isMultiple ? ((value as SingleValue<T>) ?? null) : null
    const singleValueInput = !isMultiple && singleValue !== null ? getLabel(singleValue) : ''

    useEffect(() => {
        if (controlledInput !== undefined || isMultiple) return

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUncontrolledInput(singleValueInput)
    }, [controlledInput, isMultiple, singleValueInput])

    const isSelected = (option: T): boolean =>
        isMultiple ? selectedArray.some((v) => isEqual(option, v)) : singleValue !== null && isEqual(option, singleValue)
    const isOptionDisabled = (option: T): boolean => getOptionDisabled?.(option) ?? isOptionObjectDisabled(option)

    const filtered = useMemo(() => {
        const base = [...options]
        if (filterOptions) return filterOptions(base, { inputValue })
        const selectedLabel = !isMultiple && singleValue !== null ? getLabel(singleValue).toLowerCase() : null
        if (!inputValue || inputValue.toLowerCase() === selectedLabel) return base
        const needle = inputValue.toLowerCase()
        return base.filter((option) => getLabel(option).toLowerCase().includes(needle))
        // getLabel is stable enough for this memo; options/inputValue are the real inputs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [options, inputValue, filterOptions, value])
    // LIST-4: every option is listed, as in the phone picker. The first FIRST_ROWS rows come with the keystroke
    // and the rest once the query stays still (ASMA-9087). The cursor and every index below count over all the
    // options.
    const allRowsDrawn = !firstRowsOnly || filtered.length <= FIRST_ROWS
    const visibleOptions = useMemo(
        () => (allRowsDrawn ? filtered : filtered.slice(0, FIRST_ROWS)),
        [allRowsDrawn, filtered],
    )
    useEffect(() => {
        if (!open || isPicker || allRowsDrawn) return
        const timer = setTimeout(() => startTransition(() => setFirstRowsOnly(false)), DRAW_REST_AFTER_MS)
        return () => clearTimeout(timer)
    }, [allRowsDrawn, inputValue, isPicker, open])
    const enabledOptionIndexes = filtered.flatMap((option, index) => (!isOptionDisabled(option) ? [index] : []))
    const enabledActiveIndexes =
        allowSelectAll && isMultiple ? [-1, ...enabledOptionIndexes] : enabledOptionIndexes
    // Arrow keys, Home and End visit disabled options too (WAI-ARIA APG listbox; disabled-states
    // DIS-3), so a keyboard or screen-reader user finds an option that cannot be chosen, and why.
    // Enter and Space still refuse it; opening still lands on the selected or first enabled option.
    const navigableOptionIndexes = filtered.map((_option, index) => index)
    const activeIndexes = allowSelectAll && isMultiple ? [-1, ...navigableOptionIndexes] : navigableOptionIndexes
    const selectedOptionIndex = filtered.findIndex(isSelected)
    // A cursor past the drawn rows draws the rest first, so its row and `aria-activedescendant` exist.
    const moveCursorTo = (index: number | null): void => {
        if (index !== null && index >= visibleOptions.length) flushSync(() => setFirstRowsOnly(false))
        setActiveIndex(index)
    }

    // Each opening starts at the choice (LIST-10). A choice past the first rows draws every row before the first
    // paint, so the list opens there rather than jumping to it once the rest are drawn.
    useLayoutEffect(() => {
        if (!open) return
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setScrollToChoice(true)
        if (!isPicker && selectedOptionIndex >= FIRST_ROWS) setFirstRowsOnly(false)
        // Only on opening: the choice of that moment decides where the list opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    useEffect(() => {
        if (!open) return
        const index = activeIndex ?? (scrollToChoice ? selectedOptionIndex : -1)
        if (index < 0) return
        const id = requestAnimationFrame(() => listRef.current[index]?.scrollIntoView({ block: 'nearest' }))
        return () => cancelAnimationFrame(id)
    }, [activeIndex, open, popperMaxHeight, scrollToChoice, selectedOptionIndex])

    const { refs, floatingStyles, context } = useFloating({
        open,
        onOpenChange: setOpen,
        placement: 'bottom-start',
        strategy: 'fixed',
        whileElementsMounted: autoUpdate,
        middleware: [
            // Figma Menus attaches flush to the field: in every cell of the Dynamic-select
            // reference (node 34523-166798) the Menus frame's top edge equals the input box's
            // bottom edge (Select 35046-160161: field h68 → Menus y68; Autocomplete 35046-161691:
            // same; multiple 34634-153389 h92 → y92). The 4px gap was a MUI-removal artefact
            // (ASMA-7573) — MUI's Popper/Autocomplete sat flush too. Keep the middleware at 0
            // rather than dropping it, so a flip to `top-start` also lands flush (ASMA-8080).
            offset(0),
            flip({ padding: 8 }),
            shift({ padding: 8 }),
            sizeMiddleware({
                apply({ rects, availableHeight }) {
                    // Match the popup width to the input exactly (not min-width — no wider, no narrower).
                    setPopperWidth(rects.reference.width)
                    setPopperMaxHeight(autoHeight ? availableHeight - 8 : Math.min(availableHeight - 8, maxListHeight))
                },
            }),
        ],
    })
    // The picker is a modal dialog outside the floating element: an outside-press here would close it.
    const dismiss = useDismiss(context, { enabled: !isPicker })
    const role = useRole(context, { role: 'listbox' })
    const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([dismiss, role])
    // In picker mode the picker's `StyledDialog` is the one Back entry (TASK-014 e).
    useBackCloses({ active: open && !isPicker, requestClose: () => setOpen(false) })
    const referenceRef = useMergeRefs([refs.setReference])
    // Portal INTO the trigger's modal <dialog> when present (inertness). Popover API only for body portal.
    const portalRoot = useMemo(() => (open ? getOpenModalDialogAncestor(refs.reference.current) : undefined), [open, refs])
    const usePopoverLayer = shouldUsePopoverTopLayer(portalRoot)
    const floatingRef = useMergeRefs([useTopLayerRef(refs.setFloating, usePopoverLayer)])

    const getInitialActiveIndex = (direction: -1 | 1): number | null => {
        if (enabledActiveIndexes.includes(selectedOptionIndex)) return selectedOptionIndex
        return enabledActiveIndexes[direction === 1 ? 0 : enabledActiveIndexes.length - 1] ?? null
    }

    const moveActiveOption = (direction: -1 | 1): void => {
        if (activeIndexes.length === 0) return
        moveCursorTo(nextActiveIndex(activeIndexes, activeIndex, selectedOptionIndex, direction))
    }

    const emitChange = (event: SyntheticEvent, option: T, close = !isMultiple || !disableCloseOnSelect): void => {
        setScrollToChoice(false)
        if (isMultiple) {
            const exists = selectedArray.some((v) => isEqual(option, v))
            const next = exists ? selectedArray.filter((v) => !isEqual(option, v)) : [...selectedArray, option]
            onChange?.(
                event,
                next as never,
                exists ? 'removeOption' : 'selectOption',
                { option },
            )
            setInputValue(event, '', 'reset')
            if (close) setOpen(false)
        } else {
            onChange?.(event, option as never, 'selectOption', { option })
            setInputValue(event, getLabel(option), 'reset')
            if (close) setOpen(false)
        }
    }

    const clearValue = (event: SyntheticEvent): void => {
        setScrollToChoice(false)
        onChange?.(event, (isMultiple ? [] : null) as never, 'clear', undefined)
        setInputValue(event, '', 'clear')
    }

    // Picker *Fjern valget*: the announcement goes to the field's live region, which is still there
    // once the dialog has closed.
    const clearFromPicker = (event: SyntheticEvent): void => {
        clearValue(event)
        setOpen(false)
        announceToField(resolvedPickerText.cleared)
    }

    // Picker *Ferdig*: replay the draft as the per-tick events the attached list sends (D-007).
    const applyPickerDraft = (event: SyntheticEvent, draft: T[]): void => {
        for (const { value: next, reason, option } of getDraftChanges(selectedArray, draft, isEqual)) {
            onChange?.(event, next as never, reason, option === undefined ? undefined : { option })
        }
        setInputValue(event, '', 'reset')
        setOpen(false)
    }

    const toggleSelectAll = (event: SyntheticEvent): void => {
        setScrollToChoice(false)
        const allSelected = options.length > 0 && selectedArray.length === options.length
        onChange?.(event, (allSelected ? [] : options) as never, allSelected ? 'clear' : 'selectOption', undefined)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
        if (event.key === 'Backspace' && inputValue === '' && showClear) {
            const lastSelected = selectedArray[selectedArray.length - 1]
            if (!isMultiple) clearValue(event)
            else if (lastSelected !== undefined) emitChange(event, lastSelected, false)
        } else if (event.key === 'Enter' && !open) {
            event.preventDefault()
            setOpen(true)
        } else if (event.key === 'Enter' && activeIndex === -1) {
            event.preventDefault()
            toggleSelectAll(event)
        } else if (event.key === 'Enter' && activeIndex != null && visibleOptions[activeIndex] != null) {
            event.preventDefault()
            const option = visibleOptions[activeIndex]
            if (!isOptionDisabled(option)) emitChange(event, option, true)
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) {
                moveCursorTo(getInitialActiveIndex(event.key === 'ArrowDown' ? 1 : -1))
                setOpen(true)
                return
            }
            moveActiveOption(event.key === 'ArrowDown' ? 1 : -1)
        } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault()
            moveCursorTo(activeIndexes[event.key === 'Home' ? 0 : activeIndexes.length - 1] ?? null)
        } else if (event.key === ' ' && activeIndex === -1) {
            event.preventDefault()
            toggleSelectAll(event)
        } else if (event.key === ' ' && activeIndex != null && visibleOptions[activeIndex] != null) {
            event.preventDefault()
            const option = visibleOptions[activeIndex]
            if (!isOptionDisabled(option)) emitChange(event, option, false)
        } else if (event.key === 'Escape' && open) {
            event.preventDefault()
            event.stopPropagation()
            setOpen(false)
        } else if (event.key === 'Tab') {
            setOpen(false)
        }
    }

    const showClear = !disableClearable && !readOnly && !disabled && (isMultiple ? selectedArray.length > 0 : singleValue !== null)
    let activeOptionId: string | undefined
    if (open && activeIndex != null && (activeIndex === -1 || visibleOptions[activeIndex] !== undefined)) {
        activeOptionId = activeIndex === -1 ? `${dataTest}-select-all` : `${dataTest}-option-${activeIndex}`
    }

    // Activate on click so a pointer press can be cancelled and keyboard clicks work.
    // Mouse-down only preserves input focus; it must not change the value or popup.
    const togglePopupFromIcon = (event: React.MouseEvent): void => {
        event.preventDefault()
        if (disabled || readOnly) return
        inputRef.current?.focus()
        setOpen(!open)
    }

    const tags = isMultiple
        ? (renderValue
              ? renderValue(selectedArray, ({ index }) => ({ 'data-index': index }))
              : selectedArray.map((option, index) => (
                    <StyledChip
                        key={getOptionKey ? getOptionKey(option) : `${getLabel(option)}-${index}`}
                        dataTest={`selected-chip-${getLabel(option)}`}
                        label={getLabel(option)}
                        readOnly={readOnly}
                        deleteButtonTabIndex={-1}
                        onDelete={readOnly ? undefined : (event) => emitChange(event, option)}
                    />
                )))
        : undefined

    const endAdornment = (
        <span className='ui:flex ui:items-center ui:gap-1'>
            {loading && <LoadingIcon width={20} height={20} className='ui:animate-spin' />}
            {showClear && (
                <button
                    type='button'
                    tabIndex={-1}
                    aria-label={locale === 'no' ? (isMultiple ? 'Fjern alle valg' : 'Fjern valget') : 'Clear'}
                    data-testid={`${dataTest}-clear`}
                    className='ui:bg-delta-50 ui:invisible ui:flex ui:min-h-6 ui:min-w-6 ui:cursor-pointer ui:items-center ui:justify-center ui:rounded-full ui:border-0 ui:group-focus-within:visible'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={clearValue}
                >
                    <CloseIcon width={20} height={20} className='ui:text-delta-700' />
                </button>
            )}
            {readOnly ? null : (
                <button
                    type='button'
                    tabIndex={-1}
                    aria-label={locale === 'no' ? 'Vis eller skjul valg' : 'Toggle options'}
                    aria-expanded={open}
                    data-testid={`${dataTest}-popup-indicator`}
                    className='ui:flex ui:cursor-pointer ui:items-center ui:border-0 ui:bg-transparent'
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={togglePopupFromIcon}
                >
                    {popupIcon ?? (isMultiple ? <PlusIconCircle width={24} height={24} className='ui:text-delta-700' /> : (
                        <ChevronDownIcon
                            width={24}
                            height={24}
                            className={cn(
                                style['select-custom-icon'],
                                open && style['select-custom-icon-open'],
                                'ui:text-delta-700',
                            )}
                        />
                    ))}
                </button>
            )}
        </span>
    )

    // The whole field box opens the list (the picker on a phone), not only the text line under the
    // chips — except its own controls: the chips, their ×, and the clear and popup buttons.
    const openFromFieldBox = (event: React.MouseEvent<HTMLElement>): void => {
        if (disabled || readOnly || !(event.target instanceof Element)) return
        // Only controls inside the box count: the field itself may sit in a clickable card or a link.
        const control = event.target.closest('button, a, [role="button"], [data-chip]')
        if (control && event.currentTarget.contains(control)) return
        inputRef.current?.focus()
        setOpen(true)
    }

    const renderInputParams: AutocompleteRenderInputParams = {
        disabled,
        size,
        fullWidth: true,
        error,
        helperText,
        value: inputValue,
        onChange: (event) => {
            // Picker mode: the field is a trigger, search happens in the picker.
            if (isPicker) return
            setActiveIndex(null)
            setInputValue(event, event.target.value, 'input')
            if (!open) setOpen(true)
        },
        onKeyDown: handleKeyDown,
        slotProps: {
            htmlInput: {
                ...getReferenceProps(),
                ref: inputRef,
                onClick: () => setOpen(true),
                role: 'combobox',
                'aria-autocomplete': 'list',
                'aria-expanded': open,
                'aria-controls': open ? listboxId : undefined,
                'aria-activedescendant': activeOptionId,
                autoComplete: 'off',
                readOnly,
                // Picker mode: tapping the field opens the picker, never the on-screen keyboard —
                // also when focus comes back to it on close (REQ-006) — and the popup it opens is a
                // dialog, which screen readers announce instead of "list".
                ...(isPicker ? { inputMode: 'none', 'aria-haspopup': 'dialog' } : {}),
            },
            input: { ref: referenceRef, startAdornment: tags, endAdornment, onClick: openFromFieldBox },
        },
    }

    // MUI Autocomplete put option chrome on the `li` props (`className` / `MuiAutocomplete-option`).
    // Custom `renderOption` callers spread `{...props}` onto their `<li>` and expect flex, cursor,
    // hover, and selected backgrounds from that — not only from `defaultRenderOption`.
    const optionRowClassName = cn(
        // ASMA-8220 (TB-14) touch fixes. They ride the shared row class, so custom `renderOption`
        // callers spreading `{...props}` inherit them too. No
        // `asma-touch-target`: the rows already declare their min-height, and the mobile override would
        // also grow `aria-disabled` rows, which are not pressable at all.
        'asma-touch-ready',
        // Figma Menus item (Autocomplete section 20474:27966): Body Base 16/lh24 in text-icon/body (delta-700), a 1px
        // border/separator between rows; Check mark rows 8px / gap 4, Checkbox rows a 12px box inset / gap 12.
        // A custom `renderOption` keeps its own spacing.
        'ui:group/option ui:text-delta-700 ui:relative ui:box-border ui:flex ui:cursor-pointer ui:items-center ui:py-2 ui:text-base ui:not-last:shadow-[inset_0_-1px_0_0_var(--colors-delta-200)]',
        renderOption ? 'ui:gap-x-3 ui:px-3' : isMultiple ? 'ui:gap-x-3 ui:pr-4 ui:pl-3' : 'ui:gap-x-1 ui:pr-4 ui:pl-2',
        // Row density: 'compact' = 40px (Figma Menus item); 'regular' = roomier 48px. min-height only,
        // so a wrapped 2-line label still grows the row past this.
        rowSize === 'regular' ? 'ui:min-h-12' : 'ui:min-h-10',
        // Figma Menus item: hover bg/hover-default; selected bg/selected, hovered bg/hover-selected.
        'ui:aria-selected:bg-gama-25 ui:hover:bg-delta-50 ui:aria-selected:hover:bg-gama-50',
        // Disabled options never take a highlight (hover, selected or keyboard) and read as muted.
        'ui:aria-disabled:text-delta-300 ui:aria-disabled:cursor-default ui:aria-disabled:bg-transparent! ui:aria-disabled:hover:bg-transparent!',
        // ASMA-9003: the menu item's pressed look; the booster beats `aria-selected:hover:`.
        // @see asma-modules/_docs/ux/patterns/pattern-pressed-state.md
        'ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role][aria-selected]]:bg-gama-200 ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!',
    )

    const defaultRenderOption = (props: OptionLiProps, option: T, state: AutocompleteRenderOptionState): ReactNode => {
        const { key, ...optionProps } = props
        return (
            <li key={key} {...optionProps}>
                {props['data-active'] !== undefined && (
                    <span
                        aria-hidden='true'
                        className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
                    />
                )}
                {isMultiple ? (
                    // Pure state indicator: this <li> owns selection and carries the real accessible
                    // state via `aria-selected` (optionProps above). `decorative` renders no <input> at
                    // all — a real one (even inert-ed) is still a genuine axe `nested-interactive`
                    // violation. See DynamicSelectAutocomplete's equivalent fix (this exact pattern).
                    <StyledCheckbox
                        dataTest={`${dataTest}-${getLabel(option)}-checkbox`}
                        checked={state.selected}
                        size='medium'
                        // Figma Reports table checkbox draws a 16px visible box (Bg) inside its 20px
                        // component frame — 4px smaller than the design-system `medium` box. There is
                        // no 16px size on StyledCheckbox, so pin this instance's box to 16px. The even
                        // box keeps the checked/indeterminate glyph centred on integer pixels.
                        checkboxClassName='ui:!h-4 ui:!w-4'
                        hideWrapper
                        decorative
                    />
                ) : (
                    // `flex`: an inline 20 px icon sits on the text baseline and grows the selected row to 43 px,
                    // off Figma's 40.
                    <span className='ui:flex ui:w-5'>
                        {state.selected && (
                            <CheckIcon
                                width={20}
                                height={20}
                                className='ui:text-gama-500 ui:group-data-[pressed]/option:text-gama-700 ui:group-data-press-released/option:transition-colors ui:group-data-press-released/option:duration-150 ui:group-data-press-released/option:ease-[ease-out]'
                            />
                        )}
                    </span>
                )}
                {/* Long labels wrap to a second line and only then ellipsise (ASMA-7847): one
                    clipped line hid which organisation a row actually was. `wrap-break-word` mirrors
                    Figma's `word-break: break-word`, so an unbroken name still wraps. */}
                <span className={cn(!state.inPicker && 'ui:line-clamp-2', 'ui:min-w-0 ui:flex-1 ui:wrap-break-word')}>{getLabel(option)}</span>
            </li>
        )
    }

    const renderRow = (option: T, index: number): ReactNode => {
        const optionDisabled = isOptionDisabled(option)
        const props: OptionLiProps = {
            ...getItemProps({
                // MUI parity: keep the field focused on option click (otherwise the outline drops
                // from the focused state to the grey resting border).
                onMouseDown: (event) => event.preventDefault(),
                onClick: (event) => {
                    if (!optionDisabled) emitChange(event, option)
                },
                // Hover is a grey mouse state; the left focus border is reserved for keyboard navigation.
                onMouseMove: () => setActiveIndex(null),
                ...pressedStateHandlers({ enabled: !optionDisabled }),
            }),
            key: getOptionKey ? String(getOptionKey(option)) : `${getLabel(option)}-${index}`,
            ref: (node: HTMLLIElement | null) => {
                listRef.current[index] = node
            },
            role: 'option',
            id: `${dataTest}-option-${index}`,
            'aria-selected': isSelected(option),
            'aria-disabled': optionDisabled || undefined,
            'data-active': activeIndex === index ? '' : undefined,
            className: optionRowClassName,
        }
        const state: AutocompleteRenderOptionState = { selected: isSelected(option), index, inputValue }
        return renderOption ? renderOption(props, option, state) : defaultRenderOption(props, option, state)
    }

    // Group-header ("select all") state, shared by the row's `aria-selected` and its checkbox.
    // Figma checkbox Type: all selected → Checked, some (but not all) → Indeterminate, none → blank.
    const hasSelectAllHeader = Boolean(allowSelectAll && isMultiple)
    const allSelected = options.length > 0 && selectedArray.length === options.length
    const someSelected = selectedArray.length > 0 && !allSelected

    return (
        <div
            className={cn(style['styledSelectAutocompleteWrapper'], wrapperClassName, className)}
            data-field-width={width}
            // ASMA-9277: a consumer width class (`w-full`) replaces the width step.
            style={consumerSizesField(cn(wrapperClassName, className)) ? undefined : fieldWidthStyle(width)}
        >
            {renderInput(renderInputParams)}
            {isPicker && (
                <>
                    <PickerLiveRegion announcement={fieldAnnouncement} dataTest={`${dataTest}-live`} />
                    <SelectAutocompletePicker<T>
                        open={open}
                        dataTest={dataTest}
                        listboxId={listboxId}
                        title={pickerTitle ?? (fieldName.label || undefined)}
                        name={typeof pickerTitle === 'string' ? pickerTitle : fieldName.name || resolvedPickerText.search}
                        text={resolvedPickerText}
                        options={options}
                        multiple={isMultiple}
                        value={isMultiple ? selectedArray : singleValue}
                        clearable={!disableClearable && !readOnly}
                        isEqual={isEqual}
                        isOptionDisabled={isOptionDisabled}
                        getLabel={getLabel}
                        getOptionKey={getOptionKey}
                        filterOptions={filterOptions}
                        renderOptionRow={renderOption ?? defaultRenderOption}
                        optionRowClassName={optionRowClassName}
                        loading={loading}
                        loadingText={loadingText}
                        noOptionsText={noOptionsText}
                        allowSelectAll={allowSelectAll}
                        selectAllLabel={selectAllLabel}
                        onSelect={emitChange}
                        onClear={clearFromPicker}
                        onApply={applyPickerDraft}
                        onCancel={() => setOpen(false)}
                    />
                </>
            )}
            {open && !isPicker && (
                <FloatingPortal root={portalRoot}>
                    <ul
                        ref={floatingRef}
                        {...(usePopoverLayer ? TOP_LAYER_PROPS : {})}
                        style={{
                            ...(usePopoverLayer ? TOP_LAYER_RESET_STYLE : {}),
                            ...floatingStyles,
                            // Exact input-matched width (overrides the UA `[popover]{width:fit-content}`).
                            width: popperWidth ?? undefined,
                            maxHeight: popperMaxHeight ?? undefined,
                            fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
                            ...slotProps?.popper?.style,
                        }}
                        {...getFloatingProps()}
                        id={listboxId}
                        role='listbox'
                        aria-multiselectable={isMultiple ? true : undefined}
                        className={cn(
                            // Figma Autocomplete dropdown = the Menus surface (node 16073-19226): radius 4,
                            // border/outline delta-300 (#bdc4cf), Menus shadow. Matches StyledSelect/StyledMenu.
                            // Figma Menus (node 34522-151497) pads the list `8px 0` — the rows run
                            // edge to edge horizontally, with 8px of breathing room top and bottom.
                            'ui:border-delta-300 ui:z-1300 ui:m-0 ui:list-none ui:overflow-auto ui:rounded-[4px] ui:border ui:border-solid ui:bg-white ui:px-0 ui:py-2 ui:shadow-[0px_2px_4px_0px_rgba(34,33,51,0.15)]',
                            // With a group-select header the Figma popover has no vertical padding:
                            // the grey header bar sits flush against the top edge and the last option
                            // against the bottom, so drop both `py-2` paddings.
                            hasSelectAllHeader && 'ui:py-0',
                            // Figma Menus (node 34522-151497) separates the rows and leaves the last
                            // one clean. Owned by the LISTBOX, not the row, for two reasons: a custom
                            // `renderOption` that replaces `props.className` (a real pattern in
                            // consumers) silently dropped the row-level rule, and — because the
                            // separator and its last-row exclusion were two separate utilities — a page
                            // that loaded a generic `.border-b` from one bundle without the
                            // `last:border-b-0` rule from ours drew a stray line under the final
                            // option. One structural rule cannot come apart like that: no stylesheet,
                            // no separators at all, which still reads correctly.
                            // Painted as an inset shadow, not a border: a border adds 1px to the row,
                            // and every Figma Menus item is exactly 40px (8px + 24px + 8px).
                            'ui:[&>li:not(:last-child)]:shadow-[inset_0_-1px_0_var(--colors-delta-200)]',
                            classes?.listbox,
                            slotProps?.popper?.className,
                        )}
                    >
                            {allowSelectAll && isMultiple && (
                                // The input keeps DOM focus and drives this row through
                                // `aria-activedescendant`, so the row is `tabIndex={-1}` and carries no key
                                // handler of its own — Space/Enter are handled on the combobox. Pointer
                                // selection still needs the click. Same call `StyledSelectItem` makes.
                                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                                <li
                                    id={`${dataTest}-select-all`}
                                    role='option'
                                    aria-selected={allSelected}
                                    data-active={activeIndex === -1 ? '' : undefined}
                                    tabIndex={-1}
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={toggleSelectAll}
                                    onMouseMove={() => setActiveIndex(null)}
                                    {...pressedStateHandlers({ enabled: true })}
                                    // Styled as the list's table header (Figma Reports table-header row):
                                    // a `--table-bg-header` (#F9FAFB = colors-gray-10) bar, fixed 32px
                                    // tall, carrying its own checkbox column and a Semibold uppercase
                                    // category label. Its checkbox column and horizontal padding match
                                    // the option rows below (px-3/gap-x-3, 16px checkbox box) so the
                                    // checkboxes line up in a single column. It stays clickable to toggle
                                    // select-all, so hover deepens the grey rather than turning the header
                                    // green like a selected option.
                                    // ASMA-9003: pressed like the option rows (optionRowClassName).
                                    className='asma-touch-ready ui:text-delta-600 ui:data-[pressed]:text-gama-700 ui:[&[data-pressed][role]]:bg-gama-200 ui:hover:bg-delta-50 ui:relative ui:box-border ui:flex ui:h-8 ui:cursor-pointer ui:items-center ui:gap-x-3 ui:bg-(--colors-gray-10) ui:px-3 ui:text-xs ui:font-semibold ui:tracking-[0.2px] ui:uppercase ui:data-press-released:transition-colors ui:data-press-released:duration-150 ui:data-press-released:ease-[ease-out] ui:data-pressed:[--control-pressed-accent:var(--colors-gama-700)] ui:forced-colors:data-pressed:[outline:2px_solid_Highlight]! ui:forced-colors:data-pressed:-outline-offset-2!'
                                >
                                    {activeIndex === -1 && (
                                        <span
                                            aria-hidden='true'
                                            className='ui:border-l-solid ui:border-focus-ring ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-0 ui:border-l-[3px]'
                                        />
                                    )}
                                    <StyledCheckbox
                                        dataTest={`${dataTest}-select-all`}
                                        checked={allSelected}
                                        indeterminate={someSelected}
                                        size='medium'
                                        // 16px visible box to match the Figma Reports table checkbox
                                        // (see the option-row checkbox above); keeps the indeterminate
                                        // dash centred on integer pixels and aligned with the options.
                                        checkboxClassName='ui:!h-4 ui:!w-4'
                                        hideWrapper
                                        decorative
                                    />
                                    <span className='ui:flex-1 ui:truncate'>{selectAllLabel}</span>
                                </li>
                            )}
                            {loading ? (
                                // Placeholder text, not a selectable option — `role='presentation'`
                                // exempts it from `role='listbox'`'s required-children check (axe
                                // `aria-required-children`), which a bare, roleless <li> doesn't satisfy.
                                <li role='presentation' className='ui:text-delta-600 ui:px-3 ui:py-2 ui:text-sm'>
                                    {loadingText}
                                </li>
                            ) : visibleOptions.length === 0 ? (
                                <li role='presentation' className='ui:text-delta-600 ui:px-3 ui:py-2 ui:text-sm'>
                                    {noOptionsText}
                                </li>
                            ) : (
                                // Per-item ref callbacks populate the Floating UI listRef for keyboard nav;
                                // the react-compiler ref rule false-positives on the callback in map.
                                // eslint-disable-next-line react-hooks/refs
                                visibleOptions.map(renderRow)
                            )}
                    </ul>
                </FloatingPortal>
            )}
        </div>
    )
}
