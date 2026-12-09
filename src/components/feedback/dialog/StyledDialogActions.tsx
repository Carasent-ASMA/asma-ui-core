import { type CSSProperties, type HTMLAttributes } from 'react'
import clsx from 'clsx'
import { resolveSx } from 'src/helpers/sx'

interface DialogActionsProps extends HTMLAttributes<HTMLDivElement> {
    sx?: unknown
    classes?: Record<string, string>
    disableSpacing?: boolean
}

/** MUI-free dialog actions: a right-aligned flex row of buttons. TASK-101. */
export const StyledDialogActions = ({
    children,
    className,
    sx,
    style,
    classes: _classes,
    disableSpacing: _disableSpacing,
    ...rest
}: DialogActionsProps): JSX.Element => {
    const mergedStyle: CSSProperties = { ...resolveSx(sx), ...style }
    return (
        <div
            data-testid='styled-dialog-actions'
            // Pinned to the bottom of the dialog body while header and content scroll (ASMA-8737).
            data-dialog-footer=''
            className='ui:m-0 ui:flex ui:shrink-0 ui:justify-center ui:p-0'
            style={mergedStyle}
            {...(rest)}
        >
            {/* Narrower than a phone: the buttons wrap instead of overflowing to the left (`justify-end`). */}
            <div className={clsx('ui:max-xs:flex-wrap ui:flex ui:w-full ui:justify-end ui:gap-2 ui:p-4', className)}>{children}</div>
        </div>
    )
}
