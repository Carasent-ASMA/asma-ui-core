import type { AlertColor } from './StyledAlert'
import { SnackbarContent, type CustomContentProps, useSnackbar } from 'notistack'
import { forwardRef } from 'react'

import { cn } from 'src/helpers/cn'
import { omit } from 'src/helpers'

import { StyledAlert } from './StyledAlert'

interface StyledAlertSnackbarProps extends CustomContentProps {
    severity?: AlertColor
    alertClassName?: string
    alertVariant?: 'standard' | 'filled' | 'outlined'
    closeButton?: boolean
}

export const StyledAlertSnackbar = forwardRef<HTMLDivElement, StyledAlertSnackbarProps>((props, ref) => {
    const { id, message, severity, alertClassName, alertVariant, closeButton, ...other } = omit(props, [
        'anchorOrigin',
        'autoHideDuration',
        'hideIconVariant',
        'iconVariant',
        'persist',
    ] as const)

    const { closeSnackbar } = useSnackbar()

    return (
        <SnackbarContent ref={ref} role='alert' {...other}>
            <StyledAlert
                className={cn('ui:max-w-[calc(100vw-32px)]', alertClassName)}
                severity={severity}
                variant={alertVariant}
                onClose={closeButton ? () => closeSnackbar(id) : undefined}
            >
                {message}
            </StyledAlert>
        </SnackbarContent>
    )
})
