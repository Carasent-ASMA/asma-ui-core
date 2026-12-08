import { enqueueSnackbar } from './snackbarHost'

export function processAlertSnackBar(message: string): void {
    enqueueSnackbar({
        message,
        variant: 'alert',
        severity: 'error',
        alertClassName: 'ui:min-w-[350px] ui:max-w-[350px]',
        alertVariant: 'filled',
        closeButton: true,
        autoHideDuration: 6000,
        anchorOrigin: {
            vertical: 'top',
            horizontal: 'right',
        },
    })
}
