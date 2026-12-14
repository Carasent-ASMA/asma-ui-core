import { closeSnackbar, enqueueSnackbar } from '../snackbarHost'
import type { ReactNode } from 'react'

import type { MessageProps } from './types'

export function processMessageError(messageInfo: string | ReactNode, options?: MessageProps): () => void {
    enqueueSnackbar({
        variant: 'info',
        message: messageInfo,
        // ponytail: min-h + capped width so long wrapped text grows the toast instead of clipping (ASMA-9347).
        className: 'ui:flex ui:min-h-10 ui:items-center ui:gap-1 ui:rounded-lg ui:bg-red-700 ui:pl-2 ui:pr-1 ui:text-sm ui:text-white ui:min-w-[100px]! ui:max-w-[min(400px,calc(100vw-32px))]!',
        anchorOrigin: {
            vertical: 'bottom',
            horizontal: 'center',
        },
        ...options,
    })

    return () => closeSnackbar(options?.id)
}
