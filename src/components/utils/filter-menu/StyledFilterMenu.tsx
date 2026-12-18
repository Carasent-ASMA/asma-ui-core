import React, { useState, type ReactNode } from 'react'
import { StyledButton } from '../../inputs/button'
import { StyledBadge } from '../../data-display/badge'
import { FilterIcon } from '../../icons'
import { StyledPopover, type StyledPopoverProps } from '../popover'
import { useDynamicToolbarLayout } from '../../custom/module/header-layout/DynamicToolbarLayoutContext'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { filterTriggerPaddingClass, resolveFilterButtonState } from './filterButtonState'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#16741-35884 (Design-System · "Filter button")
 *
 * Composes the aligned `StyledButton` (Secondary/Outlined, filter icon 24/20) + `StyledPopover`
 * (Menus surface) + the filter count badge (gama-500 pill at top-right, top:-4px right:-4px).
 *
 * Custom props:
 * @param filterIsActive - deprecated and inert; pass `activeCount` instead
 * @param activeCount - the number of filter controls that differ from the page default (the page computes it)
 * @param locale - language of the accessible count name; falls back to the surrounding DynamicToolbar, then "en"
 * @param popoverContent
 * @param hideLabel - icon-only mode. When omitted, follows the surrounding DynamicToolbar layout (filterIconOnly).
 */

interface StyledFilterMenuProps {
    dataTest: string
    /** @deprecated No longer draws anything. Pass `activeCount` instead. */
    filterIsActive?: boolean
    activeCount?: number
    popoverContent: ((props: { isOpen: boolean; onClose: () => void }) => ReactNode) | ReactNode
    disabled?: boolean
    size?: 'small' | 'large' | 'medium'
    variant?: 'contained' | 'outlined' | 'text' | 'textGray'
    popoverProps?: Omit<StyledPopoverProps, 'open' | 'anchorEl' | 'onClose' | 'children'>
    anchorNode?: (props: { isOpen: boolean; onClose: () => void }) => ReactNode
    label?: string
    locale?: UiCoreLocale
    hideLabel?: boolean
}

const useAnchor = () => {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

    const onOpen = (e: React.MouseEvent<HTMLElement>) => {
        /* Capture the element before setState: React nulls `e.currentTarget`
         * once the handler returns, so reading it lazily (inside an updater)
         * can yield null and the popover silently fails to open. */
        const anchor = e.currentTarget
        setAnchorEl(anchor)
    }

    const onClose = () => {
        setAnchorEl(null)
    }

    const onAnchorClick = (e: React.MouseEvent<HTMLElement>) => {
        if (!anchorEl) {
            onOpen(e)
        } else {
            onClose()
        }
    }

    return { anchorEl, onClose, onAnchorClick }
}

const isReactNode = (element: unknown): element is ReactNode => {
    return (
        React.isValidElement(element) ||
        typeof element === 'string' ||
        typeof element === 'number' ||
        element === null ||
        Array.isArray(element)
    )
}

export const StyledFilterMenu: React.FC<StyledFilterMenuProps> = ({
    filterIsActive: _filterIsActive,
    activeCount,
    popoverContent,
    dataTest,
    disabled,
    size = 'large',
    variant = 'outlined',
    popoverProps,
    anchorNode,
    label,
    locale,
    hideLabel,
}) => {
    const { onAnchorClick, onClose, anchorEl } = useAnchor()
    const { filterIconOnly, locale: contextLocale } = useDynamicToolbarLayout()
    const isLabelHidden = hideLabel ?? filterIconOnly
    const state = resolveFilterButtonState({
        label,
        activeCount,
        hideLabel: isLabelHidden,
        locale: locale ?? contextLocale ?? 'en',
    })
    const popoverId = React.useId()
    const isOpen = !!anchorEl
    const customAnchor = anchorNode?.({ isOpen, onClose })

    return (
        <>
            <div className='ui:relative ui:size-fit'>
                {anchorNode &&
                React.isValidElement<{
                    onClick?: (e: React.MouseEvent<HTMLElement>) => void
                    'aria-haspopup'?: 'true'
                    'aria-expanded'?: boolean
                    'aria-controls'?: string
                }>(customAnchor) ? (
                    React.cloneElement(customAnchor, {
                        onClick: onAnchorClick,
                        'aria-haspopup': 'true',
                        'aria-expanded': isOpen,
                        'aria-controls': isOpen ? popoverId : undefined,
                    })
                ) : (
                    <StyledButton
                        type='button'
                        className={filterTriggerPaddingClass(size, !isLabelHidden)}
                        disabled={disabled}
                        variant={variant}
                        startIcon={
                            <FilterIcon width={size === 'large' ? 24 : 20} height={size === 'large' ? 24 : 20} />
                        }
                        onClick={onAnchorClick}
                        size={size}
                        dataTest={dataTest}
                        {...(state.ariaLabel === undefined ? {} : { 'aria-label': state.ariaLabel })}
                        aria-haspopup='true'
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? popoverId : undefined}
                    >
                        {!isLabelHidden && state.label}
                    </StyledButton>
                )}
                {state.badgeCount !== undefined && (
                    <StyledBadge
                        dataTest={`${dataTest}-count`}
                        variant='standard'
                        purpose='filter'
                        badgeContent={state.badgeCount}
                        aria-hidden='true'
                        style={{ position: 'absolute', top: '-4px', right: '-4px' }}
                    />
                )}
            </div>
            <StyledPopover
                {...popoverProps}
                id={popoverId}
                open={!!anchorEl}
                anchorEl={anchorEl}
                onClose={onClose}
                anchorOrigin={
                    popoverProps?.anchorOrigin ?? {
                        vertical: 'bottom',
                        horizontal: 'right',
                    }
                }
                transformOrigin={
                    popoverProps?.transformOrigin ?? {
                        vertical: 'top',
                        horizontal: 'right',
                    }
                }
                className={popoverProps?.className ?? 'ui:my-1'}
            >
                {isReactNode(popoverContent) ? popoverContent : popoverContent({ isOpen: !!anchorEl, onClose })}
            </StyledPopover>
        </>
    )
}
