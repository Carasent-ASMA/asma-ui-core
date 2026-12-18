import { StyledBadge } from '../../data-display/badge'

/**
 * Title of a filter dialog, sheet or popover: the label, then the same filter count badge as the
 * trigger when `count` > 0. The badge is `aria-hidden`; the trigger's accessible name carries the count.
 */
export interface StyledFilterTitleProps {
    label: string
    count: number
    dataTest?: string
}

export const StyledFilterTitle: React.FC<StyledFilterTitleProps> = ({ label, count, dataTest }) => (
    <span className='ui:inline-flex ui:items-center ui:gap-2'>
        <span>{label}</span>
        {count > 0 && (
            <StyledBadge
                dataTest={`${dataTest ?? 'filter-title'}-count`}
                purpose='filter'
                badgeContent={count}
                aria-hidden='true'
            />
        )}
    </span>
)
