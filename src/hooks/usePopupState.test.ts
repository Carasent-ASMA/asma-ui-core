import { describe, expect, it } from 'vitest'
import { bindTrigger, type PopupState } from './usePopupState'

const state = (overrides: Partial<PopupState>): PopupState => ({
    isOpen: false,
    anchorEl: undefined,
    popupId: 'popup-id',
    variant: 'popover',
    open: () => undefined,
    close: () => undefined,
    toggle: () => undefined,
    setAnchorEl: () => undefined,
    ...overrides,
})

describe('bindTrigger (ASMA-9294 U2)', () => {
    it('adds aria-expanded to a popover trigger, false and true with its state', () => {
        expect(bindTrigger(state({ variant: 'popover', isOpen: false }))).toMatchObject({
            'aria-haspopup': true,
            'aria-expanded': false,
            'aria-controls': undefined,
        })
        expect(bindTrigger(state({ variant: 'popover', isOpen: true }))).toMatchObject({
            'aria-haspopup': true,
            'aria-expanded': true,
            'aria-controls': 'popup-id',
        })
    })

    it('leaves the popper variant unchanged: no aria-expanded and no aria-haspopup', () => {
        const closed = bindTrigger(state({ variant: 'popper', isOpen: false }))
        const open = bindTrigger(state({ variant: 'popper', isOpen: true }))

        expect(closed).not.toHaveProperty('aria-expanded')
        expect(open).not.toHaveProperty('aria-expanded')
        expect(closed['aria-haspopup']).toBeUndefined()
        expect(open['aria-haspopup']).toBeUndefined()
        expect(open).toMatchObject({ 'aria-describedby': 'popup-id' })
    })
})
