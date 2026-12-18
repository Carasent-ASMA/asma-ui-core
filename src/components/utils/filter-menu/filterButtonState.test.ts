import { describe, expect, it } from 'vitest'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'
import { resolveFilterButtonState } from './filterButtonState'

describe('resolveFilterButtonState', () => {
    it('defaults the visible label to Filter and keeps a custom one', () => {
        expect(resolveFilterButtonState({ hideLabel: false })).toEqual({ label: 'Filter', ariaLabel: undefined })
        expect(resolveFilterButtonState({ label: 'Filtrer', hideLabel: false })).toEqual({
            label: 'Filtrer',
            ariaLabel: undefined,
        })
    })

    it('renders no badge and leaves a labelled button unnamed when the count is zero or missing', () => {
        for (const activeCount of [undefined, 0, -2]) {
            expect(resolveFilterButtonState({ label: 'Filtrer', activeCount, hideLabel: false })).toEqual({
                label: 'Filtrer',
                ariaLabel: undefined,
            })
        }
    })

    it('names an icon-only button with the plain label when the count is zero or missing', () => {
        for (const activeCount of [undefined, 0]) {
            expect(resolveFilterButtonState({ label: 'Filtrer', activeCount, hideLabel: true })).toEqual({
                label: 'Filtrer',
                ariaLabel: 'Filtrer',
            })
        }
    })

    it('keeps the visible label and names the count in English and Norwegian, singular and plural', () => {
        expect(resolveFilterButtonState({ label: 'Filter', activeCount: 1, hideLabel: false })).toEqual({
            label: 'Filter',
            badgeCount: 1,
            ariaLabel: 'Filter, 1 filter changed',
        })
        expect(resolveFilterButtonState({ label: 'Filter', activeCount: 2, hideLabel: false })).toEqual({
            label: 'Filter',
            badgeCount: 2,
            ariaLabel: 'Filter, 2 filters changed',
        })
        expect(
            resolveFilterButtonState({ label: 'Filtrer', activeCount: 1, hideLabel: false, locale: 'no' }),
        ).toEqual({
            label: 'Filtrer',
            badgeCount: 1,
            ariaLabel: 'Filtrer, 1 filter er endret',
        })
        expect(
            resolveFilterButtonState({ label: 'Filtrer', activeCount: 2, hideLabel: false, locale: 'no' }),
        ).toEqual({
            label: 'Filtrer',
            badgeCount: 2,
            ariaLabel: 'Filtrer, 2 filtre er endret',
        })
    })

    it('names an icon-only button with the count too and defaults the locale to English', () => {
        expect(resolveFilterButtonState({ activeCount: 4, hideLabel: true })).toEqual({
            label: 'Filter',
            badgeCount: 4,
            ariaLabel: 'Filter, 4 filters changed',
        })
        expect(resolveFilterButtonState({ activeCount: 4, hideLabel: true, locale: 'no' })).toEqual({
            label: 'Filter',
            badgeCount: 4,
            ariaLabel: 'Filter, 4 filtre er endret',
        })
    })

    it('falls back to English for an unknown runtime locale', () => {
        expect(
            resolveFilterButtonState({
                label: 'Filter',
                activeCount: 2,
                hideLabel: false,
                locale: 'nb' as UiCoreLocale,
            }),
        ).toEqual({
            label: 'Filter',
            badgeCount: 2,
            ariaLabel: 'Filter, 2 filters changed',
        })
    })

    it('keeps the real uncapped count for the badge and accessible name', () => {
        expect(resolveFilterButtonState({ label: 'Filter', activeCount: 120, hideLabel: false })).toEqual({
            label: 'Filter',
            badgeCount: 120,
            ariaLabel: 'Filter, 120 filters changed',
        })
        expect(resolveFilterButtonState({ label: 'Filter', activeCount: 99, hideLabel: false })).toEqual({
            label: 'Filter',
            badgeCount: 99,
            ariaLabel: 'Filter, 99 filters changed',
        })
    })
})
