import { useEffect, useState, type SVGProps } from 'react'
import { CloudDoneOutlineIcon } from 'src/components/icons/cloud-done-outline-icon'
import { WarningAmberOutlineIcon } from 'src/components/icons/warning-icon'
import { cn } from 'src/helpers/cn'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { SAVE_STATUS_SAVING_DELAY_MS, SAVE_STATUS_TEXT, type SaveStatusValue } from './saveStatus'

/**
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#33977-231364
 * Figma "Saving status": 14/20, icon 20px 8px before the text. "Saved as draft" looks like "Saved".
 */
export interface StyledSaveStatusProps {
    /** @figmaProp Property 1 (Read-only is not a save status: read-only views show none) */
    status: SaveStatusValue
    locale?: UiCoreLocale
    className?: string
    dataTest?: string
}

/** Screen readers hear only the start and the result of a save, never "Unsaved changes" while typing. */
const ANNOUNCED: ReadonlySet<SaveStatusValue> = new Set(['saving', 'saved', 'saved-as-draft', 'not-saved'])
/** The announcement leaves the hidden region afterwards, so reading the page does not meet it twice. */
const ANNOUNCEMENT_MS = 3000

const SavingIcon = (props: SVGProps<SVGSVGElement>): JSX.Element => (
    <svg viewBox='0 0 20 20' fill='none' {...props}>
        <circle cx='10' cy='10' r='7.5' strokeWidth='1.66667' className='ui:stroke-delta-300' />
        <path
            d='M10 2.5C14.1422 2.5 17.5 5.85787 17.5 10'
            strokeWidth='1.66667'
            strokeLinecap='round'
            className='ui:stroke-delta-800'
        />
    </svg>
)

const CloudOffIcon = (props: SVGProps<SVGSVGElement>): JSX.Element => (
    <svg viewBox='0 0 20 20' {...props}>
        <path
            fill='currentColor'
            d='M16.5 18.8333L14.2917 16.6667H5.41667C4.13889 16.6667 3.05556 16.2222 2.16667 15.3333C1.27778 14.4444 0.833333 13.3611 0.833333 12.0833C0.833333 11.0139 1.16319 10.0625 1.82292 9.22917C2.48264 8.39583 3.33333 7.86111 4.375 7.625C4.41667 7.51389 4.45833 7.40625 4.5 7.30208C4.54167 7.19792 4.58333 7.08333 4.625 6.95833L1.16667 3.5L2.33333 2.33333L17.6667 17.6667L16.5 18.8333ZM5.41667 15H12.625L5.91667 8.29167C5.88889 8.44444 5.86806 8.59028 5.85417 8.72917C5.84028 8.86806 5.83333 9.01389 5.83333 9.16667H5.41667C4.61111 9.16667 3.92361 9.45139 3.35417 10.0208C2.78472 10.5903 2.5 11.2778 2.5 12.0833C2.5 12.8889 2.78472 13.5764 3.35417 14.1458C3.92361 14.7153 4.61111 15 5.41667 15ZM18.0833 15.625L16.875 14.4583C17.1111 14.2639 17.2882 14.0382 17.4062 13.7813C17.5243 13.5243 17.5833 13.2361 17.5833 12.9167C17.5833 12.3333 17.3819 11.8403 16.9792 11.4375C16.5764 11.0347 16.0833 10.8333 15.5 10.8333H14.25V9.16667C14.25 8.01389 13.8438 7.03125 13.0312 6.21875C12.2188 5.40625 11.2361 5 10.0833 5C9.70833 5 9.34722 5.04514 9 5.13542C8.65278 5.22569 8.31944 5.36806 8 5.5625L6.79167 4.35417C7.27778 4.02083 7.79514 3.76736 8.34375 3.59375C8.89236 3.42014 9.47222 3.33333 10.0833 3.33333C11.7083 3.33333 13.0868 3.89931 14.2188 5.03125C15.3507 6.16319 15.9167 7.54167 15.9167 9.16667C16.875 9.27778 17.6701 9.69097 18.3021 10.4062C18.934 11.1215 19.25 11.9583 19.25 12.9167C19.25 13.4583 19.1458 13.9618 18.9375 14.4271C18.7292 14.8924 18.4444 15.2917 18.0833 15.625Z'
        />
    </svg>
)

const ICON_CLASS = 'ui:size-5 ui:shrink-0'

const LOOK: Record<SaveStatusValue, { text: string; icon?: JSX.Element }> = {
    'no-changes': { text: 'ui:text-delta-600' },
    unsaved: {
        text: 'ui:text-delta-700',
        icon: <WarningAmberOutlineIcon aria-hidden className={cn(ICON_CLASS, 'ui:text-warning-700')} />,
    },
    saving: {
        text: 'ui:text-delta-600',
        icon: (
            <SavingIcon aria-hidden className={cn(ICON_CLASS, 'ui:animate-spin ui:motion-reduce:animate-none')} />
        ),
    },
    saved: {
        text: 'ui:text-success-700',
        icon: <CloudDoneOutlineIcon aria-hidden className={cn(ICON_CLASS, 'ui:text-success-700')} />,
    },
    'saved-as-draft': {
        text: 'ui:text-success-700',
        icon: <CloudDoneOutlineIcon aria-hidden className={cn(ICON_CLASS, 'ui:text-success-700')} />,
    },
    'not-saved': {
        text: 'ui:text-delta-700',
        icon: <CloudOffIcon aria-hidden className={cn(ICON_CLASS, 'ui:text-delta-700')} />,
    },
}

interface Shown {
    status: SaveStatusValue
    /** The status from before the save that is running now. */
    beforeSaving: SaveStatusValue
    savingShown: boolean
    announcement: string
}

const shownFor = (status: SaveStatusValue, previous: Shown | undefined, locale: UiCoreLocale): Shown => ({
    status,
    beforeSaving:
        status !== 'saving' ? status : previous?.status === 'saving' ? previous.beforeSaving : (previous?.status ?? 'no-changes'),
    // Mounted during a save there is no earlier status to keep.
    savingShown: !previous && status === 'saving',
    announcement: previous && ANNOUNCED.has(status) ? SAVE_STATUS_TEXT[locale][status] : '',
})

/**
 * Shows "Saving..." only once a save has run for 0.4 s; until then the status from before the save
 * stays, so a fast save goes straight to its result without a flash. Screen readers hear the start
 * at once.
 */
function useShown(status: SaveStatusValue, locale: UiCoreLocale): Shown {
    const [tracked, setTracked] = useState<Shown>(() => shownFor(status, undefined, locale))
    let current = tracked
    if (tracked.status !== status) {
        current = shownFor(status, tracked, locale)
        setTracked(current)
    }

    useEffect(() => {
        if (status !== 'saving') return
        const timer = setTimeout(
            () => setTracked((shown) => (shown.status === 'saving' ? { ...shown, savingShown: true } : shown)),
            SAVE_STATUS_SAVING_DELAY_MS,
        )
        return () => clearTimeout(timer)
    }, [status])

    useEffect(() => {
        if (!current.announcement) return
        const timer = setTimeout(
            () => setTracked((shown) => (shown.status === status ? { ...shown, announcement: '' } : shown)),
            ANNOUNCEMENT_MS,
        )
        return () => clearTimeout(timer)
    }, [current.announcement, status])

    return current
}

/**
 * The one save status every editor shows (ASMA-9880): always words, never only an icon or colour.
 * On a page it sits with Save in the header toolbar; in a dialog, in the header beside the item type.
 */
export function StyledSaveStatus({ status, locale = 'en', className, dataTest }: StyledSaveStatusProps): JSX.Element {
    const { status: current, beforeSaving, savingShown, announcement } = useShown(status, locale)
    const shown = current === 'saving' && !savingShown ? beforeSaving : current
    const look = LOOK[shown]

    return (
        <span
            className={cn('ui:inline-flex ui:min-w-0 ui:items-center ui:gap-2', className)}
            data-test={dataTest}
            data-testid={dataTest}
            data-status={shown}
        >
            {look.icon}
            <span className={cn('ui:text-sm ui:leading-5 ui:font-normal', look.text)}>
                {SAVE_STATUS_TEXT[locale][shown]}
            </span>
            <span className='ui:sr-only' role='status' aria-live='polite' aria-atomic='true'>
                {announcement}
            </span>
        </span>
    )
}
