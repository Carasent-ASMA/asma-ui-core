import { forwardRef, type CSSProperties, type ReactNode } from 'react'
import { ErrorOutlineIcon } from 'src/components/icons'
import { cn } from './cn'

export interface HelperRowProps {
    id: string
    role: 'alert' | 'status'
    error?: boolean
    message?: ReactNode
    hideErrorIcon?: boolean
    className?: string
    style?: CSSProperties
}

/**
 * Shared helper-text row rendered beneath input components (Figma "Helper text" row,
 * 24 px min-height, pt 4 px, gap 4 px). Renders error icon + message text with proper
 * ARIA role. Consumers add layout tweaks (margin, alignment) via `className`.
 */
export const HelperRow = forwardRef<HTMLDivElement, HelperRowProps>(
    ({ id, role, error, message, hideErrorIcon, className, style }, ref) => (
        <div
            ref={ref}
            id={id}
            role={role}
            className={cn(
                'ui:flex ui:min-h-[24px] ui:gap-1 ui:pt-1 ui:text-sm ui:leading-5 ui:tracking-[0.03333em]',
                error ? 'ui:text-error-500' : 'ui:text-delta-600',
                className,
            )}
            style={style}
        >
            {/* The outer row keeps the component's own alignment: centring this one inner flex item
                leaves a single-line row pixel-identical, while `items-start` inside keeps the icon on
                the first line once the message wraps onto more lines. */}
            <span className='ui:flex ui:min-w-0 ui:flex-1 ui:items-start ui:gap-1'>
                {error && !hideErrorIcon && (
                    <ErrorOutlineIcon width={20} height={20} className='ui:min-w-5 ui:shrink-0' />
                )}
                <span className='ui:min-w-0 ui:wrap-break-word'>{message}</span>
            </span>
        </div>
    ),
)
