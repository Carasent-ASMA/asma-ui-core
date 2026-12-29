import { describe, expect, it } from 'vitest'
import { resolveSaveStatus, SAVE_STATUS_TEXT, saveStatusNeedsLeaveConfirm } from './saveStatus'

describe('resolveSaveStatus', () => {
    it('reads "No changes" on an editor just opened, and "Unsaved changes" after a change', () => {
        expect(resolveSaveStatus({ isDirty: false, phase: 'idle' })).toBe('no-changes')
        expect(resolveSaveStatus({ isDirty: true, phase: 'idle' })).toBe('unsaved')
    })

    it('reads "Saving..." while a save runs, also with changes made during it', () => {
        expect(resolveSaveStatus({ isDirty: false, phase: 'saving' })).toBe('saving')
        expect(resolveSaveStatus({ isDirty: true, phase: 'saving' })).toBe('saving')
    })

    it('reads "Saved" or "Saved as draft" after a save, and "Unsaved changes" after a later change', () => {
        expect(resolveSaveStatus({ isDirty: false, phase: 'saved' })).toBe('saved')
        expect(resolveSaveStatus({ isDirty: false, phase: 'saved', savedAsDraft: true })).toBe('saved-as-draft')
        expect(resolveSaveStatus({ isDirty: true, phase: 'saved', savedAsDraft: true })).toBe('unsaved')
    })

    it('keeps "Not saved" after a failed save until the next save, whatever changes', () => {
        expect(resolveSaveStatus({ isDirty: true, phase: 'failed' })).toBe('not-saved')
        expect(resolveSaveStatus({ isDirty: false, phase: 'failed' })).toBe('not-saved')
    })
})

describe('saveStatusNeedsLeaveConfirm', () => {
    it('asks before leaving only with unsaved changes or after a failed save', () => {
        expect(saveStatusNeedsLeaveConfirm('unsaved')).toBe(true)
        expect(saveStatusNeedsLeaveConfirm('not-saved')).toBe(true)
        for (const status of ['no-changes', 'saving', 'saved', 'saved-as-draft'] as const) {
            expect(saveStatusNeedsLeaveConfirm(status)).toBe(false)
        }
    })
})

describe('SAVE_STATUS_TEXT', () => {
    it('has the agreed English and Norwegian words', () => {
        expect(SAVE_STATUS_TEXT.en).toEqual({
            'no-changes': 'No changes',
            unsaved: 'Unsaved changes',
            saving: 'Saving...',
            saved: 'Saved',
            'saved-as-draft': 'Saved as draft',
            'not-saved': 'Not saved',
        })
        expect(SAVE_STATUS_TEXT.no).toEqual({
            'no-changes': 'Ingen endringer',
            unsaved: 'Ulagrede endringer',
            saving: 'Lagrer...',
            saved: 'Lagret',
            'saved-as-draft': 'Lagret som utkast',
            'not-saved': 'Ikke lagret',
        })
    })
})
