import clsx from 'clsx'
import { SnackbarContent, useSnackbar, type CustomContentProps } from 'notistack'
import { forwardRef } from 'react'
import type { AlertColor } from '../StyledAlert'

import { CloseIcon, LoadingIcon } from 'src/components/icons'
import { omit } from 'src/helpers'

interface StyledInfoSnackbarProps extends CustomContentProps {
    severity?: AlertColor
    alertClassName?: string
    alertVariant?: 'standard' | 'filled' | 'outlined'
    closeButton?: boolean
    type?: 'loading'
}

export const StyledInfoSnackbar = forwardRef<HTMLDivElement, StyledInfoSnackbarProps>((props, ref) => {
    const { id, message, closeButton, type, ...other } = omit(props, [
        'anchorOrigin',
        'autoHideDuration',
        'hideIconVariant',
        'iconVariant',
        'persist',
    ] as const)

    const { closeSnackbar } = useSnackbar()
    const isLoading = type === 'loading'

    return (
        <SnackbarContent ref={ref} role='alert' {...other}>
            <div
                className={clsx(
                    'ui:flex ui:w-full ui:items-center ui:justify-center ui:gap-1',
                )}
            >
                {isLoading ? (
                    <LoadingIcon width={24} height={24}/>
                ) : null}
                <div className={typeof message === 'string' || typeof message === 'number' ? 'ui:pr-2 ui:pl-1' : undefined}>
                    {message}
                </div>
                {closeButton ? (
                    <button
                        aria-label='Close'
                        // ASMA-8220 (TB-14): `active:bg-gama-500` is the designed press → touch-ready.
                        // No hit-area: a 44px overlay on a 32px button would spill over the snackbar
                        // message and swallow taps meant for its action.
                        className='asma-touch-ready ui:hover:bg-gama-500 ui:active:bg-gama-500 ui:grid ui:size-8 ui:cursor-pointer ui:place-items-center ui:rounded-[4px] ui:border-0 ui:bg-transparent ui:text-white ui:transition-colors ui:duration-300 ui:ease-in-out'
                        onClick={() => closeSnackbar(id)}
                        type='button'
                    >
                        <CloseIcon width={20} height={20} />
                    </button>
                ) : null}
            </div>
        </SnackbarContent>
    )
})
