import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'

export interface ResolveFilterButtonStateOptions {
    label?: string
    activeCount?: number
    hideLabel: boolean
    locale?: UiCoreLocale
}

export interface FilterButtonState {
    label: string
    badgeCount?: number
    ariaLabel?: string
}

const CHANGED_WORDS: Record<UiCoreLocale, { one: string; other: string }> = {
    en: { one: 'filter changed', other: 'filters changed' },
    no: { one: 'filter er endret', other: 'filtre er endret' },
}

/**
 * Derives the Filter trigger's visible label, badge count and accessible name.
 *
 * `activeCount`: the number of filter controls that differ from the page default (the page computes it).
 * The badge caps its display at 99+, while the accessible name always carries the real count.
 *
 * @see asma-modules/_docs/ux/specs/spec-design-system-popover.md — Filter trigger
 * @see asma-modules/_docs/ux/patterns/pattern-filter-default-state.md:70 — what counts as changed
 */
export const resolveFilterButtonState = ({
    label,
    activeCount,
    hideLabel,
    locale = 'en',
}: ResolveFilterButtonStateOptions): FilterButtonState => {
    const text = label ?? 'Filter'
    const badgeCount = activeCount !== undefined && activeCount > 0 ? activeCount : undefined

    if (badgeCount === undefined) {
        return { label: text, ariaLabel: hideLabel ? text : undefined }
    }

    const words = CHANGED_WORDS[locale] ?? CHANGED_WORDS.en
    const changed = badgeCount === 1 ? words.one : words.other

    return { label: text, badgeCount, ariaLabel: `${text}, ${badgeCount} ${changed}` }
}
