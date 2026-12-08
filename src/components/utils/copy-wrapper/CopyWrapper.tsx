import type { AlertColor } from 'src/components/feedback/snack-bar/StyledAlert'
import { ContentCopyIcon } from 'src/components/icons'
import type { SnackbarProviderProps } from 'notistack'
import { type FC, type PropsWithChildren, type ReactNode } from 'react'
import { StyledTooltip } from 'src/components/data-display/tooltip'
import { StyledButton } from 'src/components/inputs/button'
import { cn } from 'src/helpers/cn'

import style from './CopyWrapper.module.scss'

export type MessageProps = SnackbarProviderProps & {
    severity?: AlertColor
    persist?: boolean
    closeButton?: boolean
    className?: string
    id?: string
    type?: 'loading'
}

/**
 * @figmaNode none — bespoke copy affordance (no DS component). Wraps `children` with a copy button
 * that appears on hover; composes the aligned `StyledButton` (Tertiary/text, ContentCopyIcon 20) +
 * `StyledTooltip`. Only own styling = the `gama-500` hover accent (token). Token-clean/theme-safe.
 */
export const CopyWrapper: FC<
    PropsWithChildren<{
        className?: string
        contentToCopy: string
        locale: 'en' | 'no'
        messageInfo: (info: ReactNode, options?: MessageProps) => () => void
    }>
> = ({ className, contentToCopy, locale, messageInfo, children }) => {
    return (
        <div className={cn('ui:hover:text-gama-500 ui:flex ui:items-center', style['copy-wrapper'], className)}>
            {children}
            <StyledTooltip title={locale === 'no' ? 'Kopier' : 'Copy'}>
                {/* `hidden-copy` (invisible until `.copy-wrapper:hover`) must sit on the button's own
                    wrapper — a descendant of `.copy-wrapper`. Passing it to StyledTooltip's `className`
                    landed it on the portalled tooltip popup instead (outside `.copy-wrapper`, so the
                    hover selector never matched → button showed at all times). */}
                <div className={style['hidden-copy']}>
                    <StyledButton
                        dataTest='copy-button'
                        aria-label={locale === 'no' ? 'Kopier' : 'Copy'}
                        size='small'
                        variant='text'
                        className='ui:cursor-pointer'
                        onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            navigator.clipboard
                                .writeText(contentToCopy)
                                .then(() => {
                                    messageInfo(locale === 'no' ? 'Kopiert til utklippstavle' : 'Copied to clipboard')
                                })
                                .catch((e) => console.error('Copying failed with this: ', e))
                        }}
                        startIcon={<ContentCopyIcon width={20} height={20} />}
                    />
                </div>
            </StyledTooltip>
        </div>
    )
}
