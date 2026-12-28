import { afterEach, describe, it } from 'vitest'
import { useRef, useState } from 'react'
import { expect, fn, page, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { MinimizableDialogV2 } from './MinimizableDialogV2'
import { StyledDialog } from 'src/components/feedback/dialog/StyledDialog'
import { UnsavedChangesDialog } from 'src/components/feedback/unsaved-changes-dialog'
import { StyledSelect, StyledSelectItem } from 'src/components/inputs/select'
import { requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { useReportDialogBusy } from 'src/components/feedback/dialog/DialogBusyContext'

describe('MinimizableDialogV2 keyboard contract', () => {
    afterEach(cleanup)

    it('makes only the visible panel keyboard-operable after minimizing (2.1.1)', async () => {
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={() => undefined}>
                <button type='button'>Content action</button>
            </MinimizableDialogV2>,
        )
        const minimizedPanel = (): HTMLElement => container.querySelector('[data-testid="dialog-v2"]')!.parentElement!
        const maximizedPanel = (): HTMLElement => container.querySelectorAll<HTMLElement>('div[style*="z-index: 51"]')[1]!

        await expect(minimizedPanel()).toHaveAttribute('inert')
        await expect(maximizedPanel()).not.toHaveAttribute('inert')

        await userEvent.click(container.querySelectorAll<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]')[1]!)
        await waitFor(() => expect(minimizedPanel()).not.toHaveAttribute('inert'))
        await expect(maximizedPanel()).toHaveAttribute('inert')
    })

    it('keeps Expand and Close keyboard-operable in the visible minimized panel (2.1.1)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose}>
                <button type='button'>Content action</button>
            </MinimizableDialogV2>,
        )
        const minimizeButtons = (): HTMLButtonElement[] =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]'))
        const closeButtons = (): HTMLButtonElement[] =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="close-button"]'))

        minimizeButtons()[1]!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(minimizeButtons()[0]!.closest('[inert]')).toBeNull())
        await expect(document.activeElement).toBe(minimizeButtons()[0])

        minimizeButtons()[0]!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(minimizeButtons()[1]!.closest('[inert]')).toBeNull())
        await expect(document.activeElement).toBe(minimizeButtons()[1])

        minimizeButtons()[1]!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(closeButtons()[0]!.closest('[inert]')).toBeNull())
        closeButtons()[0]!.focus()
        await userEvent.keyboard('{Enter}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('still hands focus on when the counterpart toggle is not rendered (2.4.3)', async () => {
        // `showExpandIcon` (and mobile) can remove the toggle from the panel being revealed. Aiming
        // only at that button left focus in the panel that had just gone inert.
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' showExpandIcon={false} onClose={() => undefined}>
                <button type='button'>Content action</button>
            </MinimizableDialogV2>,
        )
        const minimize = container.querySelector<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]')!

        minimize.focus()
        await userEvent.keyboard('{Enter}')
        // Both panels stay mounted, so the flip to watch for is the pressed button going inert.
        await waitFor(() => expect(minimize.closest('[inert]')).not.toBeNull())

        // The revealed panel has no Expand button, so focus falls back to whatever it can reach —
        // never to <body>, and never into the panel that just became inert.
        const active = document.activeElement as HTMLElement
        await expect(active).not.toBe(document.body)
        await expect(active.closest('[inert]')).toBeNull()
    })

    it('keeps focus on the fullscreen toggle when leaving fullscreen (2.4.3)', async () => {
        // The reported case: close the dialog while fullscreen, reopen it from an outside button, then
        // leave fullscreen. The trap engages at that reopen while the opener holds focus, so restoring
        // "whatever preceded the trap" threw the user out of the dialog and back onto the opener.
        // Leaving fullscreen only drops modality — the panel stays, so focus belongs on the toggle.
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            const [fullScreen, setFullScreen] = useState(true)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    {open && (
                        <MinimizableDialogV2
                            dataTest='dialog-v2'
                            open
                            title='Editor'
                            fullScreenState={fullScreen}
                            handleFullScreenState={() => setFullScreen((value) => !value)}
                            onClose={() => setOpen(false)}
                        >
                            <button type='button'>Content action</button>
                        </MinimizableDialogV2>
                    )}
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!
        const toggle = (): HTMLButtonElement =>
            container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!

        // Reopen from the opener: the trap engages here and captures it.
        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[role="dialog"][aria-modal="true"]')).not.toBeNull())

        toggle().focus()
        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(container.querySelector('[role="dialog"][aria-modal="true"]')).toBeNull())
        await expect(document.activeElement).toBe(toggle())
        await expect(document.activeElement).not.toBe(opener)
    })

    it('traps focus only while fullscreen (2.1.2, 2.4.3)', async () => {
        const { container } = mount(
            <>
                <button type='button'>Before</button>
                <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={() => undefined}>
                    <button type='button'>Content action</button>
                </MinimizableDialogV2>
                <button type='button'>After</button>
            </>,
        )
        const dialog = container.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]')!
        const minimizedPanel = container.querySelector('[data-testid="dialog-v2"]')!.parentElement!
        const visibleCloseButton = (): HTMLButtonElement =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="close-button"]')).find(
                (button) => !minimizedPanel.contains(button),
            )!

        await waitFor(() => expect(document.activeElement).toBe(visibleCloseButton()))
        await userEvent.tab()
        await expect(dialog.contains(document.activeElement)).toBe(true)
        await userEvent.tab({ shift: true })
        await expect(dialog.contains(document.activeElement)).toBe(true)
    })

    it('moves focus to Close when opened and keeps Exit fullscreen focused after a pointer transition (2.4.3)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' onClick={() => setOpen(true)}>Open editor</button>
                    <MinimizableDialogV2 dataTest='dialog-v2' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button'>Content action</button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('button')!
        const visibleCloseButton = (): HTMLButtonElement => {
            const minimizedPanel = container.querySelector('[data-testid="dialog-v2"]')!.parentElement!
            const closeButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="close-button"]'))

            return closeButtons.find((button) => !minimizedPanel.contains(button))!
        }
        await userEvent.click(opener)
        await expect(document.activeElement).toBe(visibleCloseButton())

        await userEvent.tab()
        await expect(document.activeElement).toBe(
            Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find(
                (button) => button.textContent === 'Content action',
            ),
        )

        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!
        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit fullscreen'))
        await expect(document.activeElement).toBe(fullscreenButton)
    })

    it('moves focus to an explicitly supplied target when opening docked (2.4.3)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            const titleInputRef = useRef<HTMLInputElement>(null)

            return (
                <>
                    <button type='button' onClick={() => setOpen(true)}>Open editor</button>
                    <MinimizableDialogV2
                        dataTest='dialog-v2'
                        open={open}
                        title='Editor'
                        initialFocusRef={titleInputRef}
                        onClose={() => setOpen(false)}
                    >
                        <input ref={titleInputRef} aria-label='Editor title' />
                    </MinimizableDialogV2>
                </>
            )
        }

        const { container } = mount(<Fixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('button')!)

        await expect(document.activeElement).toBe(container.querySelector('[aria-label="Editor title"]'))
    })

    it('keeps keyboard focus on Exit fullscreen after entering fullscreen (2.4.3)', async () => {
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={() => undefined}>
                <button type='button'>Content action</button>
            </MinimizableDialogV2>,
        )
        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!

        fullscreenButton.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit fullscreen'))
        await expect(document.activeElement).toBe(fullscreenButton)
    })

    it('hands focus back to the opener when the docked dialog closes (2.4.3)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialogV2 dataTest='dialog-v2' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button'>Content action</button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!

        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(document.activeElement).toHaveAccessibleName('Close'))
        await userEvent.keyboard('{Enter}')

        await waitFor(() => expect(document.activeElement).toBe(opener))
    })

    it('announces the docked panel as a named non-modal dialog, and Escape closes it (4.1.2)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open label='Task' title={<h2>Weekly report</h2>} onClose={onClose}>
                <button type='button'>Content action</button>
            </MinimizableDialogV2>,
        )
        const dialog = container.querySelector<HTMLElement>('[role="dialog"]')!

        // Focus lands on Close at open, so a screen reader reads this name before the button.
        await expect(dialog).toHaveAccessibleName('Task Weekly report')
        await expect(dialog).not.toHaveAttribute('aria-modal')
        await expect(dialog.contains(document.activeElement)).toBe(true)

        // Docked is non-modal, but Escape follows ✕: focus inside the panel closes only this panel.
        Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
            .find((b) => b.textContent === 'Content action')!
            .focus()
        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })
})

describe('MinimizableDialogV2 Escape closes overlays (ASMA-9446)', () => {
    afterEach(cleanup)

    it('closes a docked dialog on Escape when focus is inside it (AC 2)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose}>
                <button type='button' data-testid='inside'>
                    Inside
                </button>
            </MinimizableDialogV2>,
        )

        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('closes a minimized dialog on Escape when focus is on its bar (AC 4)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open minimizedState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )

        const expandButton = container.querySelector<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]')!

        // Tab onto Expand, never .focus() it: the tooltip opens on focus only while `:focus-visible`
        // matches, which Chromium grants a programmatic focus only after keyboard input. A pointer test
        // earlier in a shuffled run would leave no tooltip to take the first Escape.
        container.querySelector<HTMLElement>('[data-testid="minimized-title"]')!.focus()
        await userEvent.tab()
        await expect(document.activeElement).toBe(expandButton)
        await waitFor(() =>
            expect(document.querySelector('[role="tooltip"]')?.id).toBe(expandButton.getAttribute('aria-describedby')),
        )
        // The focused bar button's tooltip is the inner layer: it takes the first Escape.
        await userEvent.keyboard('{Escape}')
        await expect(onClose).not.toHaveBeenCalled()
        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('closes one dialog per Escape on the page: open before minimized, newest first, focus stays (AC 3, AC 8)', async () => {
        const calls: string[] = []
        const Fixture = (): JSX.Element => {
            const [openA, setOpenA] = useState(true)
            const [openB, setOpenB] = useState(true)
            const [openC, setOpenC] = useState(true)
            return (
                <>
                    <button type='button' data-testid='page-button'>
                        Page action
                    </button>
                    <MinimizableDialogV2
                        dataTest='a'
                        open={openA}
                        title='A'
                        onClose={() => {
                            calls.push('A')
                            setOpenA(false)
                        }}
                    >
                        <p>A</p>
                    </MinimizableDialogV2>
                    <MinimizableDialogV2
                        dataTest='b'
                        open={openB}
                        title='B'
                        onClose={() => {
                            calls.push('B')
                            setOpenB(false)
                        }}
                    >
                        <p>B</p>
                    </MinimizableDialogV2>
                    <MinimizableDialogV2
                        dataTest='c'
                        open={openC}
                        minimizedState
                        title='C'
                        onClose={() => {
                            calls.push('C')
                            setOpenC(false)
                        }}
                    >
                        <p>C</p>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const pageButton = container.querySelector<HTMLButtonElement>('[data-testid="page-button"]')!
        pageButton.focus()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(calls).toEqual(['B']))
        await expect(document.activeElement).toBe(pageButton)

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(calls).toEqual(['B', 'A']))
        await expect(document.activeElement).toBe(pageButton)

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(calls).toEqual(['B', 'A', 'C']))
        await expect(document.activeElement).toBe(pageButton)
    })

    it('skips a busy dialog on the page and closes nothing when focus is inside a busy dialog (AC 7)', async () => {
        const onBusyClose = fn()
        const onOpenClose = fn()
        const BusyMarker = (): null => {
            useReportDialogBusy(true)
            return null
        }
        const { container } = mount(
            <>
                <button type='button' data-testid='page-button'>
                    Page action
                </button>
                <MinimizableDialogV2 dataTest='busy' open title='Busy' onClose={onBusyClose}>
                    <BusyMarker />
                    <button type='button' data-testid='busy-body'>
                        Busy body
                    </button>
                </MinimizableDialogV2>
                <MinimizableDialogV2 dataTest='open' open title='Open' onClose={onOpenClose}>
                    <button type='button' data-testid='open-body'>
                        Open body
                    </button>
                </MinimizableDialogV2>
            </>,
        )

        container.querySelector<HTMLButtonElement>('[data-testid="page-button"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await expect(onOpenClose).toHaveBeenCalledTimes(1)
        await expect(onBusyClose).not.toHaveBeenCalled()

        container.querySelector<HTMLButtonElement>('[data-testid="busy-body"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await expect(onBusyClose).not.toHaveBeenCalled()
        await expect(onOpenClose).toHaveBeenCalledTimes(1)
    })

    it('closes an inner StyledSelect list before the full-screen dialog (AC 5)', async () => {
        const onClose = fn()
        const SelectFixture = (): JSX.Element => {
            const [value, setValue] = useState<unknown>('b')
            return (
                <StyledSelect
                    dataTest='status'
                    name='Status'
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                >
                    <StyledSelectItem value='a'>Active</StyledSelectItem>
                    <StyledSelectItem value='b'>Paused</StyledSelectItem>
                </StyledSelect>
            )
        }
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={onClose}>
                <SelectFixture />
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(container.querySelector('[role="dialog"]')).not.toBeNull())

        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="status"]')!
        trigger.focus()
        await userEvent.keyboard('{ArrowDown}')
        await waitFor(() => expect(document.querySelector('[role="listbox"]')).not.toBeNull())

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull())
        await expect(onClose).not.toHaveBeenCalled()

        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('keeps a docked dialog through UnsavedChangesDialog and closes it on Delete changes (AC 6)', async () => {
        const Fixture = (): JSX.Element => {
            const [dockedOpen, setDockedOpen] = useState(true)
            const [unsavedOpen, setUnsavedOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='page-button'>
                        Page action
                    </button>
                    <MinimizableDialogV2
                        dataTest='dialog-v2'
                        open={dockedOpen}
                        title='Editor'
                        onClose={() => setUnsavedOpen(true)}
                    >
                        <button type='button' data-testid='docked-action'>
                            Docked action
                        </button>
                    </MinimizableDialogV2>
                    <UnsavedChangesDialog
                        dataTest='unsaved'
                        open={unsavedOpen}
                        onKeepEditing={() => setUnsavedOpen(false)}
                        onDelete={() => {
                            setUnsavedOpen(false)
                            setDockedOpen(false)
                        }}
                    />
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const pageButton = container.querySelector<HTMLButtonElement>('[data-testid="page-button"]')!
        await waitFor(() => expect(container.querySelector('[data-testid="dialog-v2"]')).not.toBeNull())
        pageButton.focus()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[data-testid="unsaved"]')).not.toBeNull())
        await expect(container.querySelector('[data-testid="dialog-v2"]')).not.toBeNull()

        await waitFor(() => expect(document.activeElement?.textContent).toBe('Keep editing'))
        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[data-testid="unsaved"]')).toBeNull())
        await expect(container.querySelector('[data-testid="dialog-v2"]')).not.toBeNull()

        pageButton.focus()
        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[data-testid="unsaved"]')).not.toBeNull())
        await expect(container.querySelector('[data-testid="dialog-v2"]')).not.toBeNull()

        await userEvent.click(document.querySelector<HTMLButtonElement>('[data-testid="delete-changes-button"]')!)
        await waitFor(() => expect(document.querySelector('[data-testid="unsaved"]')).toBeNull())
        await waitFor(() => expect(container.querySelector('[data-testid="dialog-v2"]')).toBeNull())
    })

    it('closes only the docked dialog that has focus when two are open (AC 9)', async () => {
        const onOlderClose = fn()
        const onNewerClose = fn()
        const { container } = mount(
            <>
                <MinimizableDialogV2 dataTest='older' open title='Older' onClose={onOlderClose}>
                    <button type='button' data-testid='older-body'>
                        Older body
                    </button>
                </MinimizableDialogV2>
                <MinimizableDialogV2 dataTest='newer' open title='Newer' onClose={onNewerClose}>
                    <button type='button' data-testid='newer-body'>
                        Newer body
                    </button>
                </MinimizableDialogV2>
            </>,
        )

        container.querySelector<HTMLButtonElement>('[data-testid="older-body"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await expect(onOlderClose).toHaveBeenCalledTimes(1)
        await expect(onNewerClose).not.toHaveBeenCalled()
    })

    it('keeps focus on <body> when Escape on the page closes a docked dialog (AC 8)', async () => {
        const onClose = fn()
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialogV2
                        dataTest='dialog-v2'
                        open={open}
                        title='Editor'
                        onClose={() => {
                            onClose()
                            setOpen(false)
                        }}
                    >
                        <button type='button'>Content action</button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!
        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())
        ;(document.activeElement as HTMLElement).blur()
        await expect(document.activeElement).toBe(document.body)

        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        await expect(document.activeElement).toBe(document.body)
    })

    it('clears the page-close state when focus enters the panel again (AC 8)', async () => {
        let closes = 0
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialogV2
                        dataTest='dialog-v2'
                        open={open}
                        title='Editor'
                        onClose={() => {
                            closes += 1
                            if (closes > 1) setOpen(false)
                        }}
                    >
                        <button type='button' data-testid='inside'>
                            Inside
                        </button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!
        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[data-testid="inside"]')).not.toBeNull())
        ;(document.activeElement as HTMLElement).blur()
        await expect(document.activeElement).toBe(document.body)

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(closes).toBe(1))

        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.activeElement).toBe(opener))
    })

    it('returns focus to the opener after Escape closes a docked dialog that had focus (AC 8)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialogV2 dataTest='dialog-v2' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button' data-testid='inside'>
                            Inside
                        </button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!

        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[data-testid="inside"]')).not.toBeNull())
        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.activeElement).toBe(opener))
    })

    it('focuses another open docked dialog when the closed one had focus and its opener is gone (AC 8)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    {!open && (
                        <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                            Open
                        </button>
                    )}
                    <MinimizableDialogV2 dataTest='other' open title='Other' onClose={() => undefined}>
                        <button type='button' data-testid='other-body'>
                            Other body
                        </button>
                    </MinimizableDialogV2>
                    <MinimizableDialogV2 dataTest='dialog-v2' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button' data-testid='inside'>
                            Inside
                        </button>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[data-testid="inside"]')).not.toBeNull())
        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.activeElement?.closest('[role="dialog"]')).not.toBeNull())
    })

    it('keeps a docked dialog off the Back registry (AC 10)', async () => {
        const onClose = fn()
        mount(<MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose} />)
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        await expect(window.__asmaOverlayBackRegistry__?.entries ?? []).toHaveLength(0)
        void requestCloseTopOverlayBack()
        await expect(onClose).not.toHaveBeenCalled()
    })
})

describe('MinimizableDialogV2 minimized state for its opener (ASMA-9294 U6)', () => {
    afterEach(cleanup)

    it('lets the opener bind aria-expanded to open && !minimized with the controlled state', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            const [minimized, setMinimized] = useState(false)
            return (
                <>
                    <button
                        type='button'
                        data-testid='opener'
                        aria-haspopup='dialog'
                        aria-expanded={open && !minimized}
                        onClick={() => setOpen(true)}
                    >
                        Open
                    </button>
                    <MinimizableDialogV2
                        dataTest='dialog-v2'
                        open={open}
                        minimizedState={minimized}
                        handleMinimizedState={setMinimized}
                        title='Editor'
                        onClose={() => setOpen(false)}
                    >
                        <p>Content</p>
                    </MinimizableDialogV2>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!
        const minimizeButtons = (): HTMLButtonElement[] =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]'))

        await expect(opener).toHaveAttribute('aria-expanded', 'false')
        await userEvent.click(opener)
        await waitFor(() => expect(opener).toHaveAttribute('aria-expanded', 'true'))

        await userEvent.click(minimizeButtons()[1]!)
        await waitFor(() => expect(opener).toHaveAttribute('aria-expanded', 'false'))

        await userEvent.click(minimizeButtons()[0]!)
        await waitFor(() => expect(opener).toHaveAttribute('aria-expanded', 'true'))
    })
})

describe('MinimizableDialogV2 native Back (ASMA-8471)', () => {
    afterEach(cleanup)
    afterEach(() => {
        delete window.__ASMA__SHELL__
    })

    /** The window-scoped stack itself, not the module's own accessor — a component that registered
     *  into a per-bundle copy of the registry instead would still satisfy that accessor. */
    const backRegistryEntries = (): unknown[] => window.__asmaOverlayBackRegistry__?.entries ?? []

    /** Stand in for the `asma-core-helpers` adapter deferring a `history.push` behind the top
     *  overlay. No `register`, so nothing tries to drive a real guard from here. */
    const setPendingNavigation = (pendingNavigation: boolean): void => {
        window.__ASMA__SHELL__ = { overlayBack: { v: 1, enabled: true, pendingNavigation } }
    }

    it('closes through handleClose while fullscreen', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        void requestCloseTopOverlayBack()

        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('ignores Back while windowed on a wide screen, so Back navigates (BACK-1, AC9)', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        await expect(backRegistryEntries()).toHaveLength(0)
        void requestCloseTopOverlayBack()
        await expect(onClose).not.toHaveBeenCalled()
    })

    it.each([390, 639])('closes through handleClose while windowed at %i px, where it fills the screen', async (width) => {
        await page.viewport(width, 844)
        try {
            const onClose = fn()
            mount(
                <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose}>
                    <p>Content</p>
                </MinimizableDialogV2>,
            )
            await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

            void requestCloseTopOverlayBack()
            await expect(onClose).toHaveBeenCalledTimes(1)
        } finally {
            // The desktop viewport every other test in this project assumes (vite.config.ts).
            await page.viewport(1280, 720)
        }
    })

    it.each([640, 743, 744])('ignores Back while windowed at %i px, where it floats over the page', async (width) => {
        await page.viewport(width, 844)
        try {
            const onClose = fn()
            mount(
                <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={onClose}>
                    <p>Content</p>
                </MinimizableDialogV2>,
            )
            await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

            await expect(backRegistryEntries()).toHaveLength(0)
            void requestCloseTopOverlayBack()
            await expect(onClose).not.toHaveBeenCalled()
        } finally {
            await page.viewport(1280, 720)
        }
    })

    it('does not register while minimized', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open minimizedState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(document.querySelectorAll('[data-testid="dialog-v2"]')).not.toHaveLength(0))
        await expect(backRegistryEntries()).toHaveLength(0)

        void requestCloseTopOverlayBack()
        await expect(onClose).not.toHaveBeenCalled()
    })

    it('does not register once minimized, even while fullscreen', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState minimizedState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(document.querySelectorAll('[data-testid="dialog-v2"]')).not.toHaveLength(0))
        await expect(backRegistryEntries()).toHaveLength(0)

        void requestCloseTopOverlayBack()
        await expect(onClose).not.toHaveBeenCalled()
    })

    /** A fullscreen panel and a modal `StyledDialog`, each opened independently of the other. */
    const PanelUnderDialogFixture = ({
        dialogOpen,
        panelOpen,
        onDialogClose,
        onPanelClose,
    }: {
        dialogOpen: boolean
        panelOpen: boolean
        onDialogClose: () => void
        onPanelClose: () => void
    }): JSX.Element => (
        <>
            <StyledDialog dataTest='confirm' dialogTitle='Confirm' open={dialogOpen} onClose={onDialogClose}>
                <p>Dialog content</p>
            </StyledDialog>
            <MinimizableDialogV2 dataTest='dialog-v2' open={panelOpen} fullScreenState title='Editor' onClose={onPanelClose}>
                <p>Content</p>
            </MinimizableDialogV2>
        </>
    )

    it('closes a StyledDialog opened over a fullscreen panel first, and the panel second (BACK-2)', async () => {
        const onDialogClose = fn()
        const onPanelClose = fn()
        const { rerender } = mount(
            <PanelUnderDialogFixture
                dialogOpen={false}
                panelOpen
                onDialogClose={onDialogClose}
                onPanelClose={onPanelClose}
            />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        rerender(
            <PanelUnderDialogFixture dialogOpen panelOpen onDialogClose={onDialogClose} onPanelClose={onPanelClose} />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(2))

        void requestCloseTopOverlayBack()
        await expect(onDialogClose).toHaveBeenCalledTimes(1)
        await expect(onPanelClose).not.toHaveBeenCalled()

        rerender(
            <PanelUnderDialogFixture
                dialogOpen={false}
                panelOpen
                onDialogClose={onDialogClose}
                onPanelClose={onPanelClose}
            />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        void requestCloseTopOverlayBack()
        await expect(onPanelClose).toHaveBeenCalledTimes(1)
    })

    it('keeps a StyledDialog on top when the fullscreen panel opens UNDER it (RISK-010)', async () => {
        const onDialogClose = fn()
        const onPanelClose = fn()
        // The inverse order: the panel registers LAST, so plain registration order would hand it the
        // Back press even though the modal <dialog> covers it and makes it inert.
        const { rerender } = mount(
            <PanelUnderDialogFixture
                dialogOpen
                panelOpen={false}
                onDialogClose={onDialogClose}
                onPanelClose={onPanelClose}
            />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        rerender(
            <PanelUnderDialogFixture dialogOpen panelOpen onDialogClose={onDialogClose} onPanelClose={onPanelClose} />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(2))

        void requestCloseTopOverlayBack()
        await expect(onDialogClose).toHaveBeenCalledTimes(1)
        await expect(onPanelClose).not.toHaveBeenCalled()

        rerender(
            <PanelUnderDialogFixture
                dialogOpen={false}
                panelOpen
                onDialogClose={onDialogClose}
                onPanelClose={onPanelClose}
            />,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        void requestCloseTopOverlayBack()
        await expect(onPanelClose).toHaveBeenCalledTimes(1)
    })

    it('closes a StyledDialog opened from inside a fullscreen panel first, then the panel', async () => {
        const onDialogClose = fn()
        const onPanelClose = fn()
        const PanelWithInnerDialog = ({ dialogOpen }: { dialogOpen: boolean }): JSX.Element => (
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={onPanelClose}>
                <StyledDialog dataTest='confirm' dialogTitle='Confirm' open={dialogOpen} onClose={onDialogClose}>
                    <p>Dialog content</p>
                </StyledDialog>
            </MinimizableDialogV2>
        )
        const { rerender } = mount(<PanelWithInnerDialog dialogOpen={false} />)
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        rerender(<PanelWithInnerDialog dialogOpen />)
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(2))

        void requestCloseTopOverlayBack()
        await expect(onDialogClose).toHaveBeenCalledTimes(1)
        await expect(onPanelClose).not.toHaveBeenCalled()

        rerender(<PanelWithInnerDialog dialogOpen={false} />)
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        void requestCloseTopOverlayBack()
        await expect(onPanelClose).toHaveBeenCalledTimes(1)
    })

    it('closes on a deferred route change while fullscreen', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        setPendingNavigation(true)
        void requestCloseTopOverlayBack()

        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('registers on entering fullscreen and unregisters on leaving it (BACK-1)', async () => {
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!
        await expect(backRegistryEntries()).toHaveLength(0)

        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit fullscreen'))
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Fullscreen'))
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(0))
    })

    it('waits while busy, same as its ✕ path', async () => {
        const onClose = fn()
        const BusyMarker = (): null => {
            useReportDialogBusy(true)
            return null
        }
        mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={onClose}>
                <BusyMarker />
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        const result = requestCloseTopOverlayBack()

        await expect(result).toBe(false)
        await expect(onClose).not.toHaveBeenCalled()
    })
})

/**
 * The header's minimize / fullscreen / close triad is a place people have learned, so a control is
 * disabled with its reason rather than taken out of it (hide-or-disable HOD-4, disabled-states
 * DIS-1/2/3).
 */
describe('MinimizableDialogV2 header controls stay in place', () => {
    afterEach(cleanup)

    const minimizeButtons = (container: HTMLElement): HTMLButtonElement[] =>
        Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="toggle-minimize-btn"]'))

    it('offers Minimize in fullscreen, not only when docked', async () => {
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )

        // Two toggles are mounted at all times, one per panel; the maximized panel's is the second.
        await expect(minimizeButtons(container)).toHaveLength(2)
    })

    it('minimizes out of fullscreen into the docked bar', async () => {
        const { container } = mount(
            <MinimizableDialogV2 dataTest='dialog-v2' open fullScreenState title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        const maximized = minimizeButtons(container)[1]!

        await userEvent.click(maximized)

        // The backdrop belongs to fullscreen alone, so minimizing must take it away.
        await waitFor(() => expect(maximized.closest('[inert]')).not.toBeNull())
        await expect(document.querySelector('[aria-modal="true"]')).toBeNull()
    })

    it('shows the fullscreen toggle disabled, with its reason, when fullscreen cannot be left', async () => {
        const { container } = mount(
            <MinimizableDialogV2
                dataTest='dialog-v2'
                open
                fullScreenState
                enableFullscreen={false}
                fullscreenLockedReason='This editor only opens fullscreen'
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        const toggle = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!

        // In place, not gone; focusable, not natively disabled (DIS-3).
        await expect(toggle).not.toBeNull()
        await expect(toggle).toHaveAttribute('aria-disabled', 'true')
        await expect(toggle).not.toHaveAttribute('disabled')

        toggle.focus()
        await expect(document.activeElement).toBe(toggle)
        // The reason reaches keyboard users, not hover only (DIS-2).
        await waitFor(() => expect(document.body.textContent).toContain('This editor only opens fullscreen'))
    })

    it('does not let the backdrop go around the disabled toggle', async () => {
        const { container } = mount(
            <MinimizableDialogV2
                dataTest='dialog-v2'
                open
                fullScreenState
                enableFullscreen={false}
                fullscreenLockedReason='This editor only opens fullscreen'
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialogV2>,
        )
        const backdrop = container.querySelector<HTMLElement>('div[class*="bg-[rgb(98,110,126)]/70"]')!

        // Dispatched rather than driven: the panel sits above the backdrop, so a real pointer
        // cannot reach it. The handler under test is the same one either way.
        backdrop.click()

        // Still modal, so still fullscreen — the lock holds on the mouse path too.
        await expect(document.querySelector('[aria-modal="true"]')).not.toBeNull()
    })

    it('tells a controlled consumer which fullscreen state was asked for', async () => {
        const handleFullScreenState = fn()
        const { container } = mount(
            <MinimizableDialogV2
                dataTest='dialog-v2'
                open
                fullScreenState={false}
                handleFullScreenState={handleFullScreenState}
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialogV2>,
        )

        // The argument is the state being requested, not a bare toggle ping.
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!)

        await expect(handleFullScreenState).toHaveBeenCalledWith(true)
    })

    it('leaves the toggle hidden when the dialog simply has no fullscreen', async () => {
        const { container } = mount(
            <MinimizableDialogV2
                dataTest='dialog-v2'
                open
                enableFullscreen={false}
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialogV2>,
        )

        await expect(container.querySelector('[data-testid="fullscreen-button"]')).toBeNull()
    })
})
