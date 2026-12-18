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

/**
 * Horizontal padding for the Filter trigger: 1px less than StyledButton's (8px, small 6px).
 *
 * Figma strokes the 1px border inside the 40×40 / 93×40 box ("Filter button" examples, node 48927:228368),
 * while StyledButton draws it outside its padding, which makes our trigger 2px wider (42 / 95). Only the
 * Filter trigger is corrected, so the count badge sits where Figma puts it. The utilities are `!important`
 * and so beat the button's module padding.
 *
 * A small labelled trigger takes 11px on the right, so its right edge is 16px after the label text, as on
 * Figma's Medium trigger: a one-digit badge then starts where the word ends (operator decision 2026-12-18;
 * Figma has no small filter example). It depends on the label, never on the badge, so the width does not
 * jump when a count appears.
 */
export const filterTriggerPaddingClass = (size: 'small' | 'medium' | 'large', labelled: boolean): string => {
    if (size !== 'small') return 'ui:px-[7px]'
    return labelled ? 'ui:pl-[5px] ui:pr-[11px]' : 'ui:px-[5px]'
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
