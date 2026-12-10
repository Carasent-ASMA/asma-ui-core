import { useEffect, useState, type ReactNode } from 'react'
import { FloatingPortal } from '@floating-ui/react'
import { cn } from 'src/helpers/cn'
import { useTopmostOpenModalDialog } from 'src/hooks/useTopLayer.hook'

export interface SnackbarOrigin {
    vertical: 'top' | 'bottom'
    horizontal: 'left' | 'center' | 'right'
}

export interface SnackbarProps {
    open?: boolean
    autoHideDuration?: number | null
    onClose?: (event: Event | null, reason: 'timeout' | 'clickaway') => void
    anchorOrigin?: SnackbarOrigin
    message?: ReactNode
    action?: ReactNode
    children?: ReactNode
    className?: string
}

const POSITION_CLASS: Record<string, string> = {
    'top-left': 'ui:top-6 ui:left-6',
    'top-center': 'ui:top-6 ui:left-1/2 ui:-translate-x-1/2',
    'top-right': 'ui:top-6 ui:right-6',
    'bottom-left': 'ui:bottom-6 ui:left-6',
    'bottom-center': 'ui:bottom-6 ui:left-1/2 ui:-translate-x-1/2',
    'bottom-right': 'ui:bottom-6 ui:right-6',
}

/**
 * Positioned auto-hiding toast (replaces MUI `Snackbar`). Portalled, fixed to the `anchorOrigin`
 * corner; auto-hides after `autoHideDuration` (null disables). Public props preserved (DEC-003).
 * TASK-402.
 *
 * Positioning primitive — no standalone Figma node. The DS severity toast is
 * `StyledDefaultSnackbar` (Figma "System notification-toast"); consumers pass it via `children`.
 * The built-in dark pill is only a bare MUI-compat fallback; radius aligned to the DS 4px token.
 */
export const StyledSnackbar = ({
    open = false,
    autoHideDuration = 3000,
    onClose,
    anchorOrigin = { vertical: 'bottom', horizontal: 'left' },
    message,
    action,
    children,
    className,
}: SnackbarProps): JSX.Element | null => {
    // Anchorless overlay: portal into the topmost open modal `<dialog>` when there is one, so the
    // toast clears the dialog's top-layer entry instead of being painted behind it (see
    // useTopLayer.hook). `z-1400` below is what lifts it over the dialog's paper.
    const portalRoot = useTopmostOpenModalDialog()
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)

    useEffect(() => {
        if (!open || autoHideDuration == null || hovered || focused) return
        const timer = setTimeout(() => onClose?.(null, 'timeout'), autoHideDuration)
        return () => clearTimeout(timer)
    }, [open, autoHideDuration, onClose, hovered, focused])

    if (!open) {
        // The portal unmounts without mouse-leave/blur when externally closed.
        // Clear that interaction state so the next notification can time out.
        if (hovered) setHovered(false)
        if (focused) setFocused(false)
        return null
    }

    const position = POSITION_CLASS[`${anchorOrigin.vertical}-${anchorOrigin.horizontal}`]
    return (
        <FloatingPortal root={portalRoot}>
            <div
                className={cn('ui:fixed ui:z-1400 ui:flex ui:items-center ui:gap-2', position, className)}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onFocusCapture={() => setFocused(true)}
                onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
                }}
            >
                {children ?? (
                    <div
                        role='status'
                        aria-atomic='true'
                        className='ui:bg-delta-800 ui:flex ui:items-center ui:gap-2 ui:rounded-[4px] ui:px-4 ui:py-3 ui:text-sm ui:text-white ui:shadow-lg'
                    >
                        {message}
                        {action}
                    </div>
                )}
            </div>
        </FloatingPortal>
    )
}
