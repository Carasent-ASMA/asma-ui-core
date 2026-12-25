import { StyledButton, type StyledButtonProps } from '../../inputs/button'
import { StyledBadge } from '../../data-display/badge'
import { FilterIcon } from '../../icons'
import { useDynamicToolbarLayout } from '../../custom/module/header-layout/DynamicToolbarLayoutContext'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import clsx from 'clsx'
import { useReportFilterTriggerCount } from '../popover/filterTriggerCount'
import { filterTriggerPaddingClass, resolveFilterButtonState } from './filterButtonState'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#16741-35884 (Design-System · "Filter button") — button-only variant
 * of `StyledFilterMenu` (no popover). Aligned `StyledButton` (Outlined) + the filter count badge
 * (gama-500 pill at top-right, top:-4px right:-4px).
 *
 * Custom props:
 * @param filterIsActive - deprecated and inert; pass `activeCount` instead
 * @param activeCount - the number of filter controls that differ from the page default (the page computes it)
 * @param label - visible trigger label; defaults to "Filter"
 * @param locale - language of the accessible count name; falls back to the surrounding DynamicToolbar, then "en"
 * @param hideLabel - icon-only mode. When omitted, follows the surrounding DynamicToolbar layout (filterIconOnly).
 */

interface StyledFilterMenuProps {
    /** @deprecated No longer draws anything. Pass `activeCount` instead. */
    filterIsActive?: boolean
    activeCount?: number
    label?: string
    locale?: UiCoreLocale
    hideLabel?: boolean
}

type StyledFilterButtonProps = Omit<StyledButtonProps, 'dataTest'> & StyledFilterMenuProps & { dataTest?: string }

export const StyledFilterButton: React.FC<StyledFilterButtonProps> = ({
    filterIsActive: _filterIsActive,
    activeCount,
    label,
    hideLabel,
    locale,
    dataTest,
    size = 'large',
    variant = 'outlined',
    className,
    ...props
}) => {
    const { filterIconOnly, locale: contextLocale } = useDynamicToolbarLayout()
    useReportFilterTriggerCount(activeCount)
    const isLabelHidden = hideLabel ?? filterIconOnly
    const resolvedDataTest = dataTest ?? 'filter-button'
    const state = resolveFilterButtonState({
        label,
        activeCount,
        hideLabel: isLabelHidden,
        locale: locale ?? contextLocale ?? 'en',
    })

    return (
        <div className='ui:relative ui:size-fit'>
            <StyledButton
                {...props}
                className={clsx(filterTriggerPaddingClass(size, !isLabelHidden), className)}
                dataTest={resolvedDataTest}
                type='button'
                {...(state.ariaLabel === undefined ? {} : { 'aria-label': state.ariaLabel })}
                startIcon={<FilterIcon width={size === 'large' ? 24 : 20} height={size === 'large' ? 24 : 20} />}
                variant={variant}
                size={size}
            >
                {!isLabelHidden && state.label}
            </StyledButton>
            {state.badgeCount !== undefined && (
                <StyledBadge
                    dataTest={`${resolvedDataTest}-count`}
                    variant='standard'
                    purpose='filter'
                    badgeContent={state.badgeCount}
                    aria-hidden='true'
                    style={{ position: 'absolute', top: '-4px', right: '-4px' }}
                />
            )}
        </div>
    )
}
