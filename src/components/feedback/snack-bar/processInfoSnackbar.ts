import { enqueueSnackbar } from './snackbarHost'

export function processInfoSnackbar(message: string): void {
    enqueueSnackbar({
        variant: 'alert',
        message,
        severity: 'success',
        alertClassName:
            'ui:min-w-[350px] ui:bg-theta-700 ui:flex ui:w-full ui:text-center ui:justify-center ui:items-center ui:text-(--colors-link-text-standart)!',
        alertVariant: 'filled',
        autoHideDuration: 6000,
        closeButton: true,
        anchorOrigin: {
            vertical: 'top',
            horizontal: 'right',
        },
    })
}
