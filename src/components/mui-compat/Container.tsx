import { createElement, type CSSProperties } from 'react'
import type { ContainerProps } from './types'
import clsx from 'clsx'
import { consumerOverrides } from 'src/helpers/classOverride'
import { resolveSx } from 'src/helpers/sx'

// MUI default breakpoint max-widths (px).
const MAX_WIDTH: Record<string, number> = { xs: 444, sm: 600, md: 900, lg: 1200, xl: 1536 }

/**
 * MUI-free `Container`: full-width, horizontally centred, with default 16px gutters and a
 * breakpoint `maxWidth` (default `lg`). `fixed` is not reproduced (rare). TASK-102.
 */
export const Container = ({
    maxWidth = 'lg',
    disableGutters,
    className,
    sx,
    style,
    component = 'div',
    children,
    fixed: _fixed,
    ...rest
}: ContainerProps): JSX.Element => {
    const mergedStyle: CSSProperties = {
        ...(maxWidth && maxWidth in MAX_WIDTH ? { maxWidth: MAX_WIDTH[maxWidth] } : {}),
        ...resolveSx(sx),
        ...style,
    }

    // ASMA-9277: a consumer `flex px-6` replaces the display and the gutters. The 16px gutter is set
    // per side, so a one-sided `pl-0` keeps the right gutter.
    return createElement(
        component as string,
        {
            className: clsx(
                'ui:mx-auto ui:box-border ui:w-full',
                !consumerOverrides(className, 'display') && 'ui:block',
                !disableGutters && !consumerOverrides(className, 'padding-left') && 'ui:pl-4',
                !disableGutters && !consumerOverrides(className, 'padding-right') && 'ui:pr-4',
                className,
            ),
            style: mergedStyle,
            ...rest,
        },
        children,
    )
}
