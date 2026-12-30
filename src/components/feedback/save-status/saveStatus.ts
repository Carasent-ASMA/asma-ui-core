import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'

/** One editor's save status (ASMA-9880). Only these six exist; apps never word their own. */
export type SaveStatusValue = 'no-changes' | 'unsaved' | 'saving' | 'saved' | 'saved-as-draft' | 'not-saved'

export const SAVE_STATUS_TEXT: Record<UiCoreLocale, Record<SaveStatusValue, string>> = {
    no: {
        'no-changes': 'Ingen endringer',
        unsaved: 'Ulagrede endringer',
        saving: 'Lagrer...',
        saved: 'Lagret',
        'saved-as-draft': 'Lagret som utkast',
        'not-saved': 'Ikke lagret',
    },
    en: {
        'no-changes': 'No changes',
        unsaved: 'Unsaved changes',
        saving: 'Saving...',
        saved: 'Saved',
        'saved-as-draft': 'Saved as draft',
        'not-saved': 'Not saved',
    },
}

/** How long a save runs before "Saving..." shows. A faster save goes straight to its result. */
export const SAVE_STATUS_SAVING_DELAY_MS = 400

export type SavePhase = 'idle' | 'saving' | 'saved' | 'failed'

export interface ResolveSaveStatusInput {
    /** Something differs from the last saved version (or, before any save, from what was opened). */
    isDirty: boolean
    /** The last save of this visit: none yet, running, worked or failed. */
    phase: SavePhase
    /** The last successful save kept the item as a draft. */
    savedAsDraft?: boolean
}

/**
 * The status rules, for an editor that keeps its save state outside React (an MST store).
 * A failed save wins until the next save starts; a change after a save brings back "Unsaved changes".
 */
export function resolveSaveStatus({ isDirty, phase, savedAsDraft = false }: ResolveSaveStatusInput): SaveStatusValue {
    if (phase === 'saving') return 'saving'
    if (phase === 'failed') return 'not-saved'
    if (isDirty) return 'unsaved'
    if (phase === 'saved') return savedAsDraft ? 'saved-as-draft' : 'saved'
    return 'no-changes'
}

/** Leaving asks first only with unsaved changes or after a failed save. */
export const saveStatusNeedsLeaveConfirm = (status: SaveStatusValue): boolean =>
    status === 'unsaved' || status === 'not-saved'
