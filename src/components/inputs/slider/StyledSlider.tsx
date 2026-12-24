import {
    useId,
    useState,
    type CSSProperties,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
    type SyntheticEvent,
    useRef,
    type MouseEvent,
} from 'react'
import { cn } from 'src/helpers/cn'
import { HelperRow } from 'src/helpers/HelperRow'
import { useHelperSlot } from 'src/helpers/useHelperSlot'
import styles from './StyledSlider.module.scss'
import { StyledButton } from '../button'
import { PlusIcon, RemoveIcon } from 'src/components/icons'
import { StyledSelectAutocomplete, type AutocompleteChangeReason } from '../select-autocomplete'
import { StyledInputField } from '../input-field'

export interface SliderMark {
    value: number
    label?: ReactNode
}

type SliderValue = number | number[]

interface SliderClasses {
    root?: string
    rail?: string
    track?: string
    thumb?: string
    mark?: string
    markActive?: string
    markLabel?: string
    markLabelActive?: string
}

interface SliderSlotProps {
    thumb?: { className?: string }
    rail?: { className?: string }
    markLabel?: { className?: string }
}

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#21289-39224 (Design-System · "Slider" / linear scale)
 *
 * DS slider: rail `delta-100` (4px), filled track + thumb + active dots `gama-500`, inactive dots
 * white/`delta-300`, scale numbers Body Base SemiBold 16/24 `delta-700`. Disabled → `delta-200`.
 */
export interface StyledSliderProps<T = unknown> {
    dataTest: string
    min?: number
    max?: number
    step?: number
    value?: SliderValue
    defaultValue?: SliderValue
    disabled?: boolean
    size?: 'small' | 'medium'
    orientation?: 'horizontal' | 'vertical'
    marks?: boolean | SliderMark[]
    name?: string
    className?: string
    classes?: SliderClasses
    slotProps?: SliderSlotProps
    error?: boolean
    errorText?: string
    helperText?: string
    reserveHelperText?: boolean
    fromLabel?: ReactNode
    toLabel?: ReactNode
    showButtons?: boolean
    /** Accessible name for the thumb input(s) — there is no visible label to derive it from
     * (axe `label`). A function receives the thumb index (0, or 0/1 for a two-thumb range) so each
     * thumb of a range slider can get a distinct name. */
    ariaLabel?: string | ((thumbIndex: number) => string)
    ariaLabelledBy?: string
    /**
     * What a screen reader says for a thumb's value (`aria-valuetext`), for a value the number alone
     * does not describe — e.g. the empty step a scale shows as "-". Without it, a mark's plain-text
     * label at that value is read, so the screen and the screen reader agree; otherwise the number.
     */
    getAriaValueText?: (value: number, thumbIndex: number) => string | undefined
    onChange?: (event: SyntheticEvent, value: SliderValue, activeThumb: number) => void
    onChangeCommitted?: (event: SyntheticEvent, value: SliderValue) => void

    // Autocomplete props
    /** Autocomplete options */
    options?: readonly T[]
    autocompleteClassName?: string
    autocompleteValue?: T | null
    getOptionLabel?: (option: T) => string
    isOptionEqualToValue?: (option: T, value: T) => boolean
    onAutocompleteChange?: (
        event: SyntheticEvent,
        value: T | null,
        reason: AutocompleteChangeReason,
        details?: { option: T },
    ) => void
}

const clampPercent = (value: number, min: number, max: number): number => {
    if (max === min) return 0
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

const asPair = (value: SliderValue | undefined): [number, number] | null =>
    Array.isArray(value) ? [value[0] ?? 0, value[1] ?? 0] : null

const AUTOCOMPLETE_THRESHOLD = 10

function shouldUseAutocomplete<T>(options?: readonly T[]): boolean {
    return (options?.length ?? 0) > AUTOCOMPLETE_THRESHOLD
}

/**
 * Native range-input slider (replaces MUI `Slider`). Single value uses one `<input type="range">`;
 * a two-element `value` renders two stacked inputs (each thumb independently grabbable via
 * pointer-events on the thumb only). Marks, vertical orientation, `classes`/`slotProps` slots and
 *
 * ponytail: exact-pixel parity with MUI's thumb travel/animation is a known ceiling — Chromatic in
 * CI is the visual gate. Upgrade path: tune the 8px thumb inset if a diff shows misalignment.
 * TASK-204.
 */
export function StyledSlider<T>({
    dataTest,
    min = 0,
    max = 100,
    step = 1,
    value,
    defaultValue,
    disabled,
    size = 'medium',
    orientation = 'horizontal',
    marks,
    name,
    className,
    classes,
    slotProps,
    error,
    errorText,
    helperText,
    reserveHelperText,
    fromLabel,
    toLabel,
    showButtons = true,
    ariaLabel,
    ariaLabelledBy,
    getAriaValueText,
    onChange,
    onChangeCommitted,

    options,
    autocompleteClassName,
    autocompleteValue,
    getOptionLabel,
    isOptionEqualToValue,
    onAutocompleteChange,
}: StyledSliderProps<T>): JSX.Element {
    const helperId = useId()
    const isVertical = orientation === 'vertical'
    // A native range thumb centers at T/2 … (length − T/2). The visual track + marks must be inset by
    // exactly half the thumb so 0%/100% land on the thumb-centre travel (else the thumb drifts left of
    // the marks, worst at max). Thumb is 16px (medium) / 12px (small) — see StyledSlider.module.scss.
    const halfThumb = size === 'small' ? 6 : 8
    const activeThumbRef = useRef<number | null>(null)
    const activePointerIdRef = useRef<number | null>(null)
    const [dragValue, setDragValue] = useState<SliderValue | null>(null)
    const [uncontrolledValue, setUncontrolledValue] = useState<SliderValue>(defaultValue ?? min)
    const resolvedValue = value ?? uncontrolledValue
    const current = dragValue ?? resolvedValue
    const pair = asPair(current)
    const isRange = pair !== null

    const message = error ? (errorText ?? helperText) : helperText
    const { show: showHelperSlot, role: helperAlertRole } = useHelperSlot(
        'StyledSlider',
        error,
        message,
        reserveHelperText,
    )

    if (options?.length && shouldUseAutocomplete(options)) {
        return (
            <StyledSelectAutocomplete
                dataTest={dataTest}
                disableClearable
                className={autocompleteClassName}
                size='small'
                disabled={disabled}
                error={error}
                helperText={showHelperSlot ? message : ''}
                options={options}
                getOptionLabel={getOptionLabel}
                isOptionEqualToValue={isOptionEqualToValue}
                value={autocompleteValue}
                onChange={onAutocompleteChange}
                renderInput={(params) => (
                    <StyledInputField
                        dataTest={dataTest}
                        {...params}
                        name={name}
                        slotProps={{
                            ...params.slotProps,
                            htmlInput: {
                                ...params.slotProps.htmlInput,
                                ...(ariaLabel
                                    ? {
                                          'aria-label': typeof ariaLabel === 'function' ? ariaLabel(0) : ariaLabel,
                                      }
                                    : {}),
                                ...(ariaLabelledBy ? { 'aria-labelledby': ariaLabelledBy } : {}),
                            },
                        }}
                    />
                )}
            />
        )
    }

    // Match MUI's mark resolution (pre-rewrite parity):
    // - `marks === true` auto-generates a dot at every step: min + step·i for i in 0…floor((max-min)/step).
    // - an explicit array is used as-is.
    // Either way, marks outside [min, max] are dropped (MUI filters before render) so raising `min` /
    // lowering `max` removes those dots instead of clamping them into a pile at the 0%/100% edges.
    const generatedMarks: SliderMark[] =
        marks === true && Number.isFinite(step) && step > 0 && max > min
            ? Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => ({ value: min + step * i }))
            : Array.isArray(marks)
              ? marks
              : []
    const markList: SliderMark[] = generatedMarks.filter((mark) => mark.value >= min && mark.value <= max)

    const lo = isRange ? Math.min(pair[0], pair[1]) : min
    const hi = isRange ? Math.max(pair[0], pair[1]) : (current as number)
    const isMarkActive = (markValue: number): boolean =>
        isRange ? markValue >= lo && markValue <= hi : markValue <= hi
    const isMinDisabled = isRange ? Math.min(pair[0], pair[1]) <= min : (current as number) <= min
    const isMaxDisabled = isRange ? Math.max(pair[0], pair[1]) >= max : (current as number) >= max

    // Filled portion of the rail (between the two thumbs, or 0→thumb for single value).
    const startPct = isRange ? clampPercent(lo, min, max) : 0
    const spanPct = clampPercent(hi, min, max) - startPct
    const fillStyle: CSSProperties = isVertical
        ? { bottom: `${startPct}%`, height: `${spanPct}%` }
        : { left: `${startPct}%`, width: `${spanPct}%` }

    const markPosStyle = (markValue: number): CSSProperties => {
        const pct = clampPercent(markValue, min, max)
        return isVertical ? { bottom: `${pct}%` } : { left: `${pct}%` }
    }

    const computeValueFromPointer = (event: ReactPointerEvent<HTMLDivElement>): number => {
        const rect = event.currentTarget.getBoundingClientRect()
        const ratio = isVertical
            ? 1 - (event.clientY - (rect.top + halfThumb)) / (rect.height - halfThumb * 2)
            : (event.clientX - (rect.left + halfThumb)) / (rect.width - halfThumb * 2)
        const stepped = min + Math.round(Math.min(1, Math.max(0, ratio)) * ((max - min) / step)) * step
        return Math.min(max, Math.max(min, stepped))
    }

    const pickThumbIndex = (nextValue: number): number =>
        isRange ? (Math.abs((pair?.[1] ?? min) - nextValue) < Math.abs((pair?.[0] ?? min) - nextValue) ? 1 : 0) : 0

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
        if (disabled) return
        const rawValue = computeValueFromPointer(event)
        const thumbIndex = pickThumbIndex(rawValue)
        activeThumbRef.current = thumbIndex
        activePointerIdRef.current = event.pointerId
        event.currentTarget.setPointerCapture(event.pointerId)
        const nextValue = computeNextValue(rawValue, thumbIndex)
        setDragValue(nextValue)
        onChange?.(event, nextValue, thumbIndex)
    }

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
        if (disabled || activeThumbRef.current === null || event.pointerId !== activePointerIdRef.current) return
        const thumbIndex = activeThumbRef.current
        const nextValue = computeNextValue(computeValueFromPointer(event), thumbIndex)
        setDragValue(nextValue)
        onChange?.(event, nextValue, thumbIndex)
    }

    const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
        if (disabled || activeThumbRef.current === null || event.pointerId !== activePointerIdRef.current) return
        const thumbIndex = activeThumbRef.current
        const nextValue = computeNextValue(computeValueFromPointer(event), thumbIndex)
        if (value === undefined) setUncontrolledValue(nextValue)
        onChangeCommitted?.(event, nextValue)
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
        }
        setDragValue(null)
        activeThumbRef.current = null
        activePointerIdRef.current = null
    }

    const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>): void => {
        if (activeThumbRef.current === null || event.pointerId !== activePointerIdRef.current) return
        setDragValue(null)
        activeThumbRef.current = null
        activePointerIdRef.current = null
    }

    const handleButtonClick = (direction: 'increment' | 'decrement') => (event: MouseEvent<HTMLButtonElement>) => {
        if (disabled) return
        const stepDelta = direction === 'increment' ? step || 1 : -(step || 1)

        let thumbIndex = 0
        let currentVal: number

        if (isRange) {
            thumbIndex = direction === 'increment' ? 1 : 0
            currentVal = direction === 'increment' ? Math.max(pair[0], pair[1]) : Math.min(pair[0], pair[1])
        } else {
            currentVal = current as number
        }

        const rawValue = Math.min(max, Math.max(min, currentVal + stepDelta))

        emit(onChange, event, rawValue, thumbIndex)
        emit(onChangeCommitted, event, rawValue, thumbIndex)
    }

    const computeNextValue = (rawValue: number, thumbIndex: number): SliderValue => {
        if (!isRange) return rawValue
        const next: [number, number] = [pair?.[0] ?? 0, pair?.[1] ?? 0]
        next[thumbIndex] = rawValue
        if (thumbIndex === 0 && next[0] > next[1]) next[0] = next[1]
        if (thumbIndex === 1 && next[1] < next[0]) next[1] = next[0]
        return next
    }

    const emit = (
        handler: StyledSliderProps<T>['onChange'] | StyledSliderProps<T>['onChangeCommitted'],
        event: SyntheticEvent,
        rawValue: number,
        thumbIndex: number,
    ): void => {
        const nextValue = computeNextValue(rawValue, thumbIndex)
        if (value === undefined) setUncontrolledValue(nextValue)
        if (!handler) return
        handler(event, nextValue, thumbIndex)
    }

    // WCAG 4.1.2: a range input announces its number, so a step drawn as "-" (an unanswered scale) was
    // read as "0". The consumer's text wins; else the visible mark label at that value, when it is text.
    const valueTextOf = (thumbValue: number, thumbIndex: number): string | undefined => {
        const custom = getAriaValueText?.(thumbValue, thumbIndex)
        if (custom) return custom

        const label = markList.find((mark) => mark.value === thumbValue)?.label
        const text = typeof label === 'string' || typeof label === 'number' ? String(label).trim() : ''
        return text && text !== String(thumbValue) ? text : undefined
    }

    const renderInput = (thumbIndex: number, thumbValue: number): JSX.Element => (
        <input
            key={thumbIndex}
            type='range'
            data-testid={isRange ? `${dataTest}-thumb-${thumbIndex}` : dataTest}
            name={name}
            min={min}
            max={max}
            step={step}
            value={thumbValue}
            disabled={disabled}
            aria-orientation={orientation}
            aria-label={typeof ariaLabel === 'function' ? ariaLabel(thumbIndex) : ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-valuetext={valueTextOf(thumbValue, thumbIndex)}
            aria-invalid={error ? true : undefined}
            aria-describedby={showHelperSlot ? helperId : undefined}
            className={cn(
                styles['SliderInput'],
                isVertical ? styles['Vertical'] : styles['Horizontal'],
                !isVertical && 'ui:z-0',
                size === 'small' && styles['Small'],
                disabled && styles['Disabled'],
                classes?.thumb,
                slotProps?.thumb?.className,
            )}
            onChange={(e) => emit(onChange, e, Number(e.currentTarget.value), thumbIndex)}
            onKeyUp={(e) => emit(onChangeCommitted, e, Number(e.currentTarget.value), thumbIndex)}
        />
    )

    return (
        <div className={cn('ui:max-w-form-column ui:flex ui:flex-col ui:gap-3', isVertical && 'ui:h-full')}>
            {!isVertical && (fromLabel ?? toLabel) && (
                <div className='ui:grid ui:w-full ui:grid-cols-2 ui:gap-4'>
                    {!isVertical && fromLabel && (
                        <span className='ui:text-delta-800 ui:min-w-0 ui:text-left ui:font-normal ui:wrap-break-word'>{fromLabel}</span>
                    )}

                    {!isVertical && toLabel && (
                        <span className='ui:text-delta-800 ui:min-w-0 ui:text-right ui:font-normal ui:wrap-break-word'>{toLabel}</span>
                    )}
                </div>
            )}

            <div
                className={cn(
                    'ui:flex',
                    !isVertical && 'ui:w-full ui:items-start ui:gap-3',
                    isVertical && 'ui:h-full ui:flex-col ui:items-center',
                )}
            >
                {!isVertical && showButtons && (
                    <StyledButton
                        dataTest='slider-from-button'
                        aria-label='Decrease value'
                        className='ui:-mt-0.5 ui:w-8'
                        variant='outlined'
                        disabled={disabled ?? isMinDisabled}
                        startIcon={<RemoveIcon width={24} height={24} />}
                        onClick={handleButtonClick('decrement')}
                    />
                )}

                <div
                    className={cn(
                        'ui:relative ui:flex',
                        isVertical ? 'ui:h-full ui:w-8 ui:flex-col ui:items-center' : 'ui:mt-px ui:w-full ui:flex-col',
                        classes?.root,
                        className,
                    )}
                >
                    <div
                        className={cn(
                            'ui:relative',
                            isVertical ? 'ui:h-full ui:w-8' : 'ui:h-4 ui:w-full',
                            disabled ? 'ui:cursor-default' : 'ui:cursor-pointer',
                        )}
                        style={{ touchAction: 'none' }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerCancel}
                    >
                        {/* Inset the visual track by half a thumb so marks align with the thumb-centre travel.
                    Setting both edges (no width/height) auto-sizes the track to length − 2·halfThumb. */}
                        <div
                            className={cn(
                                'ui:absolute',
                                isVertical
                                    ? 'ui:left-1/2 ui:w-1 ui:-translate-x-1/2'
                                    : 'ui:top-[calc(50%+6px)] ui:h-1 ui:-translate-y-1/2',
                            )}
                            style={
                                isVertical
                                    ? { top: halfThumb, bottom: halfThumb }
                                    : { left: halfThumb, right: halfThumb }
                            }
                        >
                            {/* Rail — Figma unfilled track = delta-100 (#e7eaee), 4px. */}
                            <div
                                className={cn(
                                    'ui:bg-delta-100 ui:absolute ui:inset-0 ui:rounded-full',
                                    classes?.rail,
                                    slotProps?.rail?.className,
                                )}
                            />
                            {/* Filled track */}
                            <div
                                className={cn(
                                    'ui:absolute ui:rounded-full',
                                    isVertical ? 'ui:left-0 ui:w-full' : 'ui:top-0 ui:h-full',
                                    disabled ? 'ui:bg-delta-200' : 'ui:bg-gama-500',
                                    classes?.track,
                                )}
                                style={fillStyle}
                            />
                            {/* Marks */}
                            {markList.map((mark) => {
                                const active = isMarkActive(mark.value)
                                return (
                                    <span
                                        key={mark.value}
                                        className={cn(
                                            'ui:absolute ui:z-10 ui:box-border ui:size-2 ui:-translate-x-1/2 ui:rounded-full ui:border ui:border-solid',
                                            isVertical ? 'ui:left-1/2 ui:translate-y-1/2' : 'ui:top-1/2 ui:-translate-y-1/2',
                                            active
                                                ? cn(
                                                      disabled
                                                          ? 'ui:border-delta-200 ui:bg-delta-200'
                                                          : 'ui:border-gama-500 ui:bg-gama-500',
                                                      classes?.markActive,
                                                  )
                                                : cn('ui:border-delta-300 ui:bg-white', classes?.mark),
                                        )}
                                        style={markPosStyle(mark.value)}
                                    />
                                )
                            })}
                        </div>
                        {/* Native thumb input(s) span the full length; their built-in 8px inset matches the track. */}
                        {isRange
                            ? [renderInput(0, pair[0]), renderInput(1, pair[1])]
                            : renderInput(0, current as number)}
                    </div>

                    {/* Mark labels */}
                    {markList.some((m) => m.label != null) && (
                        <div
                            // Inset the label track by half the thumb so labels share the mark coordinate
                            // system (marks live inside the half-thumb-inset track); else labels drift from
                            // their dots — worst at the extremes.
                            className={cn(
                                isVertical ? 'ui:pointer-events-none ui:absolute ui:inset-x-0' : 'ui:relative ui:mt-[14px] ui:h-6',
                            )}
                            style={
                                isVertical
                                    ? { top: halfThumb, bottom: halfThumb }
                                    : { marginLeft: halfThumb, marginRight: halfThumb }
                            }
                        >
                            {markList.map((mark) =>
                                mark.label == null ? null : (
                                    <span
                                        key={mark.value}
                                        className={cn(
                                            // Figma scale numbers = Body Base SemiBold 16/24, text-icon/body
                                            // (delta-700), uniform (no active/inactive color split).
                                            // vertical: translate-y-1/2 centres the label on its tick (matches dots).
                                            'ui:text-delta-700 ui:absolute ui:text-base ui:font-semibold',
                                            isVertical ? 'ui:left-[37px] ui:translate-y-1/2' : 'ui:-translate-x-1/2',
                                            isMarkActive(mark.value) && classes?.markLabelActive,
                                            classes?.markLabel,
                                            slotProps?.markLabel?.className,
                                        )}
                                        style={markPosStyle(mark.value)}
                                    >
                                        {mark.label}
                                    </span>
                                ),
                            )}
                        </div>
                    )}
                </div>

                {!isVertical && showButtons && (
                    <StyledButton
                        dataTest='slider-to-button'
                        aria-label='Increase value'
                        className='ui:-mt-0.5 ui:w-8'
                        variant='outlined'
                        disabled={disabled ?? isMaxDisabled}
                        startIcon={<PlusIcon width={24} height={24} />}
                        onClick={handleButtonClick('increment')}
                    />
                )}
            </div>

            {showHelperSlot && (
                <HelperRow
                    id={helperId}
                    role={helperAlertRole}
                    error={error}
                    message={message}
                    className='ui:m-0 ui:items-center'
                />
            )}
        </div>
    )
}
