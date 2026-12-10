import type { ReactNode } from 'react'
import { cn } from 'src/helpers/cn'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { StyledEmptyValue } from '../empty-value/StyledEmptyValue'
import { StyledFormLabel } from '../form-label/components/StyledFormLabel'

export interface IStyledReadOnlyText {
    /** The label above the value; leave it out when the caller already renders its own title. */
    title?: ReactNode
    /** The value. An empty value (undefined, null, '' or only spaces) shows `emptyText`. */
    value?: ReactNode
    /** Shown for an empty value. Defaults to `StyledEmptyValue`: an em dash, read as "Not provided" / "Ikke oppgitt". */
    emptyText?: ReactNode
    /** The language of the default `emptyText`. */
    locale?: UiCoreLocale
    /** Keeps the line breaks of a multi-line value. */
    multiline?: boolean
    /** "Title: value" on one line instead of the value under the title. */
    horizontal?: boolean
    /** A 24px icon before the title. */
    titleIcon?: ReactNode
    /** A 20px icon after the title, for example an info icon with a tooltip. */
    titleInfo?: ReactNode
    /** A 24px icon before the value. */
    startIcon?: ReactNode
    /** A 24px icon after the value. */
    endIcon?: ReactNode
    /** Helper text under the value. */
    helperText?: ReactNode
    /** A 20px icon before the helper text. */
    helperIcon?: ReactNode
    id?: string
    className?: string
    dataTest?: string
}

const ICON_24 = 'ui:flex ui:h-6 ui:w-6 ui:shrink-0 ui:items-center ui:justify-center ui:[&>svg]:h-6 ui:[&>svg]:w-6'
const ICON_20 = 'ui:flex ui:h-5 ui:w-5 ui:shrink-0 ui:items-center ui:justify-center ui:[&>svg]:h-5 ui:[&>svg]:w-5'

const isEmpty = (value: ReactNode): boolean =>
    value === undefined || value === null || value === false || (typeof value === 'string' && value.trim() === '')

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#40253-187979
 * Figma `Title + data`: a value that cannot be changed, shown as text (disabled-states DIS-6, a
 * read-only view or a value nobody can change here). The title is Body Base Semibold 16/24 in
 * `text-icon/title-label` (delta-800) with the value right under it, or after "Title:" when
 * `horizontal`; the value is Body 16/24 in `text-icon/body` (delta-700) and the helper text is Helper
 * 14/20 in `text-icon/helper` (delta-600). Icons sit 4px from the text. No field, fill, border,
 * padding or reserved helper row. An empty value shows an em dash (`StyledEmptyValue`).
 */
export const StyledReadOnlyText: React.FC<IStyledReadOnlyText> = ({
    title,
    value,
    locale,
    emptyText = <StyledEmptyValue locale={locale} />,
    multiline,
    horizontal,
    titleIcon,
    titleInfo,
    startIcon,
    endIcon,
    helperText,
    helperIcon,
    id,
    className,
    dataTest,
}) => (
    <div className={cn('ui:flex ui:min-w-0', horizontal ? 'ui:items-center ui:gap-1' : 'ui:flex-col', className)}>
        {title !== undefined && title !== null && (
            <div className='ui:text-delta-800 ui:flex ui:shrink-0 ui:items-center ui:gap-1'>
                {titleIcon && <span className={ICON_24}>{titleIcon}</span>}
                <StyledFormLabel title={horizontal ? <>{title}:</> : title} className='ui:pb-0' />
                {titleInfo && <span className={ICON_20}>{titleInfo}</span>}
            </div>
        )}
        <div className='ui:flex ui:min-w-0 ui:flex-col'>
            <div className='ui:text-delta-700 ui:flex ui:items-center ui:gap-1'>
                {startIcon && <span className={ICON_24}>{startIcon}</span>}
                <span
                    id={id}
                    data-testid={dataTest}
                    className={cn('ui:min-w-0 ui:flex-1 ui:text-base ui:wrap-break-word', multiline && 'ui:whitespace-pre-wrap')}
                >
                    {isEmpty(value) ? emptyText : value}
                </span>
                {endIcon && <span className={ICON_24}>{endIcon}</span>}
            </div>
            {helperText !== undefined && helperText !== null && (
                <div className='ui:text-delta-600 ui:flex ui:items-start ui:gap-1 ui:py-0.5'>
                    {helperIcon && <span className={ICON_20}>{helperIcon}</span>}
                    <span className='ui:min-w-0 ui:text-sm'>{helperText}</span>
                </div>
            )}
        </div>
    </div>
)
