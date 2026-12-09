import { cn } from 'src/datetime/helpers/cn'
import type { ReactNode } from 'react'
import { OutlineErrorRounded } from 'src/datetime/shared-components/OutlineErrorRounded'

export interface TimePickerHelperMessages {
    invalid: { en: string; no: string }
    afterStartTime: { en: string; no: string }
    required?: { en: string; no: string }
}

export const defaultTimePickerHelperMessages: Required<TimePickerHelperMessages> = {
    invalid: { en: 'Enter a valid time in HH:mm format.', no: 'Skriv inn et gyldig klokkeslett i formatet TT:mm.' },
    afterStartTime: {
        en: 'Select a time at or after the start time.',
        no: 'Velg et klokkeslett på eller etter starttidspunktet.',
    },
    required: { en: 'Required', no: 'Obligatorisk' },
}

export const HelperText: React.FC<{
    isValidTime: boolean
    isValidEndTime: boolean
    isMissingTime?: boolean
    error?: boolean
    localization: 'en' | 'no'
    helperText?: ReactNode
    messages?: TimePickerHelperMessages
}> = ({
    isValidTime,
    isValidEndTime,
    isMissingTime,
    localization = 'en',
    error,
    helperText,
    messages = defaultTimePickerHelperMessages,
}) => {
    const hasError = !isValidTime || !isValidEndTime || !!isMissingTime || !!error
    const text = !isValidTime
        ? messages.invalid[localization]
        : !isValidEndTime
          ? messages.afterStartTime[localization]
          : error && helperText != null
            ? helperText
            : isMissingTime
              ? (messages.required ?? defaultTimePickerHelperMessages.required)[localization]
              : helperText

    return (
        <span className='ui:flex ui:min-w-0 ui:items-start ui:gap-1'>
            <span className={cn('ui:flex', 'ui:transform-gpu ui:transition-all ui:duration-300 ui:ease-in-out')}>
                {hasError && <OutlineErrorRounded width={20} height={20} color='var(--colors-error-500)' />}
            </span>

            <span
                className='ui:min-w-0 ui:flex-1 ui:truncate ui:pt-[2px] ui:text-left ui:leading-4'
                title={typeof text === 'string' ? text : undefined}
                style={{
                    fontFamily: 'roboto, sans-serif',
                    color: hasError ? 'var(--colors-error-500)' : 'var(--colors-delta-600)',
                    fontSize: 14,
                }}
            >
                {text}
            </span>
        </span>
    )
}
