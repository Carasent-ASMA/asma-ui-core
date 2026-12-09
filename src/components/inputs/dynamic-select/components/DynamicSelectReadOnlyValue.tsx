import type { DynamicSelectOption, StyledDynamicSelectProps } from '../types'
import { fieldWidthStyle } from 'src/components/inputs/field-styles'
import { StyledEmptyValue } from 'src/components/data-display/empty-value/StyledEmptyValue'
import { DynamicSelectTitle } from './DynamicSelectTitle'

type DynamicSelectReadOnlyValueProps<TOption extends DynamicSelectOption> = Pick<
    StyledDynamicSelectProps<TOption>,
    'dataTest' | 'options' | 'title' | 'titleSize' | 'width' | 'valueKey' | 'labelKey' | 'renderLabel' | 'locale'
> & {
    value: TOption | null
}

/**
 * Read-only **single** select: the selected option as plain text under the title — no chip, no
 * input field, no helper/error row (there is nothing to validate). Applies whatever the option
 * count, so the ≤5 chip variant and the 6+ autocomplete variant read the same.
 *
 * Text = Body Base 16/24 `text-icon/body` (delta-700) at every `size`: `size` scales chips and
 * buttons, and read-only draws neither. No value → an em dash (`StyledEmptyValue`), as the chip variant shows.
 * Multiple selects never reach this component.
 */
export const DynamicSelectReadOnlyValue = <TOption extends DynamicSelectOption>({
    dataTest,
    options,
    value,
    title,
    titleSize,
    width = 'full',
    valueKey = 'value' as DynamicSelectReadOnlyValueProps<TOption>['valueKey'],
    labelKey = 'label' as DynamicSelectReadOnlyValueProps<TOption>['labelKey'],
    renderLabel,
    locale,
}: DynamicSelectReadOnlyValueProps<TOption>): JSX.Element => {
    const getOptionValue = (option: TOption | null) => {
        if (typeof option === 'object') return option?.[valueKey as keyof TOption]
        return option
    }

    const getOptionLabel = (option: TOption): string => {
        if (typeof option === 'object') return option?.[labelKey as keyof TOption]?.toString() ?? ''
        return option?.toString() ?? ''
    }

    // Prefer the matching entry from `options`, as the chip variant does — a value object may carry
    // only its identity key, while the option holds the label.
    const selected =
        value === null || value === undefined
            ? null
            : (options.find((option) => getOptionValue(option) === getOptionValue(value)) ?? value)

    return (
        <div
            data-testid={`${dataTest}-read-only`}
            className='ui:flex ui:flex-col ui:gap-y-1'
            data-field-width={width}
            style={fieldWidthStyle(width)}
        >
            <DynamicSelectTitle title={title} titleSize={titleSize} />
            <div
                data-testid={`${dataTest}-read-only-value`}
                className='ui:text-delta-700 ui:text-base/6'
            >
                {selected === null ? (
                    <StyledEmptyValue locale={locale} />
                ) : renderLabel ? renderLabel(selected) : getOptionLabel(selected)}
            </div>
        </div>
    )
}
