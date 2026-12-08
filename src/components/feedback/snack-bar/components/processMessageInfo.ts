import { closeSnackbar, enqueueSnackbar } from '../snackbarHost'
import type { ReactNode } from 'react'

import type { MessageProps } from './types'

export function processMessageInfo(messageInfo: string | ReactNode, options?: MessageProps): () => void {
    enqueueSnackbar({
        variant: 'info',
        message: messageInfo,
        className: 'ui:flex ui:h-10 ui:items-center ui:gap-1 ui:rounded-lg ui:bg-gama-700 ui:pl-2 ui:pr-1 ui:text-sm ui:text-white ui:min-w-[100px]! ui:max-w-[400px]!',
        anchorOrigin: {
            vertical: 'bottom',
            horizontal: 'center',
        },
        ...options,
    })

    return () => closeSnackbar(options?.id)
}
