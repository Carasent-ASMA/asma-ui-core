import { type CSSProperties } from 'react'
import type { AvatarProps } from './types'
import clsx from 'clsx'
import { consumerOverrides } from 'src/helpers/classOverride'
import { resolveSx } from 'src/helpers/sx'

const VARIANT_CLASS: Record<string, string> = {
    circular: 'ui:rounded-full',
    rounded: 'ui:rounded-[4px]',
    square: 'ui:rounded-none',
}

/**
 * MUI-free `Avatar`: 40×40 flex box showing an image (`src`) or fallback children/initials on a
 * grey background. Reproduces MUI default metrics + `variant`. TASK-102.
 */
export const Avatar = ({
    src,
    srcSet,
    alt,
    variant = 'circular',
    sizes,
    className,
    sx,
    style,
    children,
    classes: _classes,
    component: _component,
    ...rest
}: AvatarProps): JSX.Element => {
    // Defaults (size, font-size, background AND text colour) live in `style`, NOT as `w-/h-/text-/bg-`
    // utility classes, so a caller's inline `style`/`sx` can override them. As Tailwind classes they WIN
    // over inline styles in any consumer whose build marks utilities `!important`, forcing every avatar to
    // 40px / 1.25rem / grey #bdbdbd and ignoring per-instance values (e.g. InitialsAvatar's 24px box, 10px
    // initials and its computed type colour — which is why all avatars rendered grey) — a regression vs
    // MUI's Avatar, whose defaults were overridable. DEC-003.
    // ASMA-9277: a caller's class can override them too. Inline, they beat a non-important class, so
    // the size and background keys the class sets (`size-6`, `bg-white`) are left out; the rest stay.
    const mergedStyle: CSSProperties = {
        ...(consumerOverrides(className, 'width') ? {} : { width: 40 }),
        ...(consumerOverrides(className, 'height') ? {} : { height: 40 }),
        fontSize: '1.25rem',
        ...(consumerOverrides(className, 'background') ? {} : { backgroundColor: '#bdbdbd' }),
        color: '#fff',
        ...resolveSx(sx),
        ...style,
    }

    return (
        <div
            className={clsx(
                'ui:font-roboto ui:relative ui:flex ui:shrink-0 ui:items-center ui:justify-center ui:overflow-hidden',
                VARIANT_CLASS[variant] ?? VARIANT_CLASS['circular'],
                className,
            )}
            style={mergedStyle}
            {...rest}
        >
            {src || srcSet ? (
                <img
                    className='ui:size-full ui:object-cover ui:text-transparent'
                    src={src}
                    srcSet={srcSet}
                    alt={alt}
                    sizes={sizes}
                />
            ) : (
                children
            )}
        </div>
    )
}
