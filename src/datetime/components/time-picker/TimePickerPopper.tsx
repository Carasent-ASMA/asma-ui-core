import type { KeyboardEvent, MouseEvent } from 'react'
import { bindPopper, type PopupState } from 'src/hooks/usePopupState'
import { Fade, Paper, Popper } from 'src/components/mui-compat'
import type { StyledTimePickerProps } from './types'

import clsx from 'clsx'
import styles from './StyledTimePicker.module.scss'
import { TimePickerPanel } from './components/TimePickerPanel'

/** The panel's Tab stops in DOM order: each column's roving cell, then the enabled footer buttons. */
const tabStops = (root: HTMLElement): HTMLElement[] =>
    Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"])'))

export const TimePickerPopper: React.FC<
    StyledTimePickerProps & { popupState: PopupState; handleClear: () => void; autoFocusList?: boolean }
> = (props) => {
    const { popupState, dataTest, value, minTime, isTimeDisabled, disabledTimeReason, onSelect, handleClear } = props

    // ASMA-9128: closing from inside the panel by keyboard hands focus back to the field. The anchor is the field
    // root or, after a click on the clock icon, the icon itself — both sit in TimePickerInput's root.
    const closeToInput = (): void => {
        popupState.close()
        popupState.anchorEl?.closest('[data-helper-room-box]')?.querySelector<HTMLInputElement>('input')?.focus()
    }

    // Escape closes; Tab cycles hours → minutes → eraser → ✓ and stays inside the open panel.
    const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
        if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeToInput()
            return
        }
        if (event.key !== 'Tab') return
        const stops = tabStops(event.currentTarget)
        const index = stops.indexOf(document.activeElement as HTMLElement)
        const next = event.shiftKey
            ? index <= 0 ? stops[stops.length - 1] : undefined
            : index === stops.length - 1 || index < 0 ? stops[0] : undefined
        if (!next) return
        event.preventDefault()
        next.focus()
    }

    return (
        <Popper
            {...bindPopper(popupState)}
            transition
            // No `position` here: `Popper` picks the strategy itself (`fixed` when it has to join the
            // top layer above a modal dialog), and an override would place the popper off-anchor.
            style={{ zIndex: '1300' }}
        >
            {({ TransitionProps }) => (
                <Fade {...TransitionProps} timeout={350}>
                    {/* DS Menus dropdown surface (delta-300 border + Menus shadow), not the heavy MUI elevation. */}
                    <Paper
                        elevation={0}
                        className={clsx(styles['time-picker-surface'])}
                        style={{ paddingBottom: '1px' }}
                        onKeyDown={handleKeyDown}
                    >
                        <TimePickerPanel
                            autoFocusList={props.autoFocusList}
                            locale={props.locale}
                            dataTest={dataTest}
                            value={value}
                            minTime={minTime}
                            isTimeDisabled={isTimeDisabled}
                            disabledTimeReason={disabledTimeReason}
                            onSelect={onSelect}
                            handleClear={handleClear}
                            onConfirm={(event?: MouseEvent<HTMLButtonElement>) =>
                                event?.detail === 0 ? closeToInput() : popupState.close()
                            }
                        />
                    </Paper>
                </Fade>
            )}
        </Popper>
    )
}
