import { afterEach, describe, it } from 'vitest'
import { useState } from 'react'
import { expect, fn, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { MinimizableDialog } from './MinimizableDialog'
import { StyledDialog } from 'src/components/feedback/dialog/StyledDialog'
import { StyledSelect, StyledSelectItem } from 'src/components/inputs/select'
import { getOverlayBackStackSize, requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { registerOpenModalDialog } from 'src/hooks/useTopLayer.hook'

describe('MinimizableDialog keyboard contract', () => {
    afterEach(cleanup)

    it('makes the visually hidden panel inert when minimized (2.1.1)', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={() => undefined}>
                <button type='button'>Content action</button>
            </MinimizableDialog>,
        )
        const minimizedPanel = (): HTMLElement => container.querySelector('[data-testid="dialog"]')!.parentElement!
        const maximizedPanel = (): HTMLElement => container.querySelectorAll<HTMLElement>('[data-testid="dialog"]')[1]!

        await expect(minimizedPanel()).toHaveAttribute('inert')
        await expect(maximizedPanel()).not.toHaveAttribute('inert')

        await userEvent.click(container.querySelectorAll<HTMLButtonElement>('[data-testid="minimize-button"]')[1]!)
        await waitFor(() => expect(minimizedPanel()).not.toHaveAttribute('inert'))
        await expect(maximizedPanel()).toHaveAttribute('inert')
    })

    it('keeps Expand and Close keyboard-operable in the visible minimized panel (2.1.1)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={onClose}>
                <button type='button'>Content action</button>
            </MinimizableDialog>,
        )
        const minimizeButtons = (): HTMLButtonElement[] =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="minimize-button"]'))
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

    it('traps focus only while fullscreen (2.1.2, 2.4.3)', async () => {
        const { container } = mount(
            <>
                <button type='button'>Before</button>
                <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={() => undefined}>
                    <button type='button'>Content action</button>
                </MinimizableDialog>
                <button type='button'>After</button>
            </>,
        )
        const dialog = container.querySelector<HTMLElement>('[role="dialog"]')!

        await waitFor(() => expect(document.activeElement).toBe(dialog))
        await userEvent.tab()
        await expect(dialog.contains(document.activeElement)).toBe(true)
        await userEvent.tab({ shift: true })
        await expect(dialog.contains(document.activeElement)).toBe(true)
    })

    it('keeps focus on the opener while docked and on Exit full screen after a pointer transition (2.4.3)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' onClick={() => setOpen(true)}>Open editor</button>
                    <MinimizableDialog dataTest='dialog' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button'>Content action</button>
                    </MinimizableDialog>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('button')!
        await userEvent.click(opener)
        await expect(document.activeElement).toBe(opener)

        await userEvent.tab()
        await expect(document.activeElement).toBe(container.querySelectorAll('[data-testid="minimize-button"]')[1])

        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!
        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit full screen'))
        await expect(document.activeElement).toBe(fullscreenButton)
    })

    it('keeps keyboard focus on Exit full screen after entering fullscreen (2.4.3)', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={() => undefined}>
                <button type='button'>Content action</button>
            </MinimizableDialog>,
        )
        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!

        fullscreenButton.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit full screen'))
        await expect(document.activeElement).toBe(fullscreenButton)
    })
})

describe('MinimizableDialog Escape closes overlays (ASMA-9446)', () => {
    afterEach(cleanup)

    it('closes a docked dialog on Escape when focus is inside it (AC 2)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={onClose}>
                <button type='button' data-testid='inside'>
                    Inside
                </button>
            </MinimizableDialog>,
        )

        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()
        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('closes a minimized dialog on Escape when focus is on its bar (AC 4)', async () => {
        const onClose = fn()
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open minimizedState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        const minimizedPanel = container.querySelector<HTMLElement>('[data-testid="dialog"]')!.parentElement!
        const closeButton = minimizedPanel.querySelector<HTMLButtonElement>('[data-testid="close-button"]')!

        // Tab onto Close, never .focus() it: the tooltip opens on focus only while `:focus-visible`
        // matches, which Chromium grants a programmatic focus only after keyboard input. A pointer test
        // earlier in a shuffled run would leave no tooltip to take the first Escape.
        minimizedPanel.querySelector<HTMLButtonElement>('[data-testid="minimize-button"]')!.focus()
        await userEvent.tab()
        await expect(document.activeElement).toBe(closeButton)
        await waitFor(() =>
            expect(document.querySelector('[role="tooltip"]')?.id).toBe(closeButton.getAttribute('aria-describedby')),
        )
        // The focused bar button's tooltip is the inner layer: it takes the first Escape.
        await userEvent.keyboard('{Escape}')
        await expect(onClose).not.toHaveBeenCalled()
        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('closes one dialog per Escape on the page: open before minimized, newest first (AC 3)', async () => {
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
                    <MinimizableDialog
                        dataTest='a'
                        open={openA}
                        title='A'
                        onClose={() => {
                            calls.push('A')
                            setOpenA(false)
                        }}
                    >
                        <p>A</p>
                    </MinimizableDialog>
                    <MinimizableDialog
                        dataTest='b'
                        open={openB}
                        title='B'
                        onClose={() => {
                            calls.push('B')
                            setOpenB(false)
                        }}
                    >
                        <p>B</p>
                    </MinimizableDialog>
                    <MinimizableDialog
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
                    </MinimizableDialog>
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
        const { container } = mount(
            <>
                <button type='button' data-testid='page-button'>
                    Page action
                </button>
                <MinimizableDialog
                    dataTest='busy'
                    open
                    title='Busy'
                    onClose={onBusyClose}
                    primaryButtonText='Save'
                    onPrimaryButtonClick={() => undefined}
                    primaryButtonLoading
                >
                    <button type='button' data-testid='busy-body'>
                        Busy body
                    </button>
                </MinimizableDialog>
                <MinimizableDialog dataTest='open' open title='Open' onClose={onOpenClose}>
                    <button type='button' data-testid='open-body'>
                        Open body
                    </button>
                </MinimizableDialog>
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
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onClose}>
                <SelectFixture />
            </MinimizableDialog>,
        )
        const dialog = container.querySelector<HTMLElement>('[role="dialog"]')!
        await waitFor(() => expect(document.activeElement).toBe(dialog))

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

    it('keeps focus on <body> when Escape on the page closes a docked dialog (AC 8)', async () => {
        const onClose = fn()
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialog
                        dataTest='dialog'
                        open={open}
                        title='Editor'
                        onClose={() => {
                            onClose()
                            setOpen(false)
                        }}
                    >
                        <button type='button'>Content action</button>
                    </MinimizableDialog>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const opener = container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!
        opener.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[data-testid="dialog"]')).not.toBeNull())
        ;(document.activeElement as HTMLElement).blur()
        await expect(document.activeElement).toBe(document.body)

        await userEvent.keyboard('{Escape}')
        await expect(onClose).toHaveBeenCalledTimes(1)
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        await expect(document.activeElement).toBe(document.body)
    })

    it('returns focus to the opener after Escape closes a docked dialog that had focus (AC 8)', async () => {
        const Fixture = (): JSX.Element => {
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button type='button' data-testid='opener' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <MinimizableDialog dataTest='dialog' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button' data-testid='inside'>
                            Inside
                        </button>
                    </MinimizableDialog>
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
                    <MinimizableDialog dataTest='other' open title='Other' onClose={() => undefined}>
                        <button type='button' data-testid='other-body'>
                            Other body
                        </button>
                    </MinimizableDialog>
                    <MinimizableDialog dataTest='dialog' open={open} title='Editor' onClose={() => setOpen(false)}>
                        <button type='button' data-testid='inside'>
                            Inside
                        </button>
                    </MinimizableDialog>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        container.querySelector<HTMLButtonElement>('[data-testid="opener"]')!.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(container.querySelector('[data-testid="inside"]')).not.toBeNull())
        container.querySelector<HTMLButtonElement>('[data-testid="inside"]')!.focus()

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.activeElement?.closest('[data-testid="other"]')).not.toBeNull())
    })
})

describe('MinimizableDialog busy and disabled footer (disabled-states DIS-8, R05-23)', () => {
    afterEach(cleanup)

    const byTest = (container: HTMLElement, id: string): HTMLButtonElement[] =>
        Array.from(container.querySelectorAll<HTMLButtonElement>(`[data-testid="${id}"]`))

    it('waits while the primary action runs: secondary soft-disabled, X ignored, primary busy', async () => {
        const onClose = fn()
        const onCancel = fn()
        const onSave = fn()
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                onClose={onClose}
                primaryButtonText='Save'
                secondaryButtonText='Cancel'
                onPrimaryButtonClick={onSave}
                onSecondaryButtonClick={onCancel}
                primaryButtonLoading
            >
                <p>Content</p>
            </MinimizableDialog>,
        )
        const [cancel] = byTest(container, 'cancel-button')
        const [save] = byTest(container, 'save-button')
        const close = byTest(container, 'close-button')[1]!

        await expect(cancel).toHaveAttribute('aria-disabled', 'true')
        await expect(cancel).not.toBeDisabled()
        await waitFor(() => expect(cancel).toHaveAccessibleDescription('Wait until saved'))
        await expect(save).toHaveAttribute('aria-busy', 'true')
        await expect(save).toHaveAccessibleName('Save')

        cancel!.click()
        cancel!.focus()
        await userEvent.keyboard('{Enter}')
        save!.click()
        close.click()

        await expect(onCancel).not.toHaveBeenCalled()
        await expect(onSave).not.toHaveBeenCalled()
        await expect(onClose).not.toHaveBeenCalled()
    })

    it('announces the busy state in the dialog locale', async () => {
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                locale='no'
                onClose={() => undefined}
                primaryButtonText='Lagre'
                secondaryButtonText='Avbryt'
                onPrimaryButtonClick={() => undefined}
                onSecondaryButtonClick={() => undefined}
                primaryButtonLoading
            />,
        )

        await expect(container.querySelector('[role="status"]')).toHaveTextContent('Pågår')
        await waitFor(() =>
            expect(byTest(container, 'cancel-button')[0]).toHaveAccessibleDescription('Vent til lagringen er ferdig'),
        )
    })

    it('keeps a disabled primary focusable with its reason', async () => {
        const onSave = fn()
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                onClose={() => undefined}
                primaryButtonText='Save'
                onPrimaryButtonClick={onSave}
                primaryButtonDisabled
                primaryButtonDisabledReason='Fill in the name first'
            />,
        )
        const [save] = byTest(container, 'save-button')

        save!.focus()
        await expect(document.activeElement).toBe(save)
        await expect(save).toHaveAttribute('aria-disabled', 'true')
        await waitFor(() => expect(save).toHaveAccessibleDescription('Fill in the name first'))
        save!.click()
        await expect(onSave).not.toHaveBeenCalled()
    })

    it('keeps the footer buttons enabled when idle', async () => {
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                onClose={() => undefined}
                primaryButtonText='Save'
                secondaryButtonText='Cancel'
                onPrimaryButtonClick={() => undefined}
                onSecondaryButtonClick={() => undefined}
            />,
        )

        await expect(byTest(container, 'cancel-button')[0]).not.toHaveAttribute('aria-disabled')
        await expect(byTest(container, 'save-button')[0]).not.toHaveAttribute('aria-busy')
    })
})

describe('MinimizableDialog minimized state for its opener (ASMA-9294 U6)', () => {
    afterEach(cleanup)

    it('follows a controlled minimizedState and reports toggles through handleMinimizedState', async () => {
        const handleMinimizedState = fn()
        const { container, rerender } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                minimizedState={false}
                handleMinimizedState={handleMinimizedState}
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialog>,
        )
        const minimizeButtons = (): HTMLButtonElement[] =>
            Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="minimize-button"]'))
        const minimizedPanel = (): HTMLElement => container.querySelector('[data-testid="dialog"]')!.parentElement!
        const maximizedPanel = (): HTMLElement => container.querySelectorAll<HTMLElement>('[data-testid="dialog"]')[1]!

        await expect(maximizedPanel()).not.toHaveAttribute('inert')

        await userEvent.click(minimizeButtons()[1]!)
        await expect(handleMinimizedState).toHaveBeenLastCalledWith(true)
        await expect(maximizedPanel()).not.toHaveAttribute('inert')

        rerender(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                minimizedState
                handleMinimizedState={handleMinimizedState}
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(maximizedPanel()).toHaveAttribute('inert'))
        await expect(minimizedPanel()).not.toHaveAttribute('inert')

        await userEvent.click(minimizeButtons()[0]!)
        await expect(handleMinimizedState).toHaveBeenLastCalledWith(false)

        rerender(
            <MinimizableDialog
                dataTest='dialog'
                open
                title='Editor'
                minimizedState={false}
                handleMinimizedState={handleMinimizedState}
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(maximizedPanel()).not.toHaveAttribute('inert'))
    })
})

describe('MinimizableDialog native Back (ASMA-8471)', () => {
    afterEach(cleanup)
    afterEach(() => {
        delete window.__ASMA__SHELL__
    })

    /** The window-scoped stack itself, not the module accessor — a component that registered into a
     *  per-bundle copy of the registry instead would still satisfy `getOverlayBackStackSize()`. */
    const backRegistryEntries = (): unknown[] => window.__asmaOverlayBackRegistry__?.entries ?? []

    /** Stand in for the `asma-core-helpers` adapter deferring a `history.push` behind the top
     *  overlay. No `register`, so nothing tries to drive a real guard from here. */
    const setPendingNavigation = (pendingNavigation: boolean): void => {
        window.__ASMA__SHELL__ = { overlayBack: { v: 1, enabled: true, pendingNavigation } }
    }

    it('closes through onClose while fullscreen', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        void requestCloseTopOverlayBack()

        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('ignores Back while windowed, so Back navigates (BACK-1, AC9)', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(document.querySelector('[data-testid="close-button"]')).not.toBeNull())

        await expect(backRegistryEntries()).toHaveLength(0)
        void requestCloseTopOverlayBack()
        await expect(onClose).not.toHaveBeenCalled()
    })

    it('does not register once minimized, even while fullscreen', async () => {
        const onClose = fn()
        // `minimized` has no external control on this (v1) component, so it has to be reached the
        // same way a user would: click Minimize (only visible outside fullscreen) first, THEN switch
        // to fullscreen via a re-render with `fullScreenState` — the internal `minimized` state
        // survives the re-render since it's the same component instance.
        const { container, rerender } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        await userEvent.click(container.querySelectorAll<HTMLButtonElement>('[data-testid="minimize-button"]')[1]!)
        await waitFor(() => expect(getOverlayBackStackSize()).toBe(0))

        rerender(
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )

        await expect(getOverlayBackStackSize()).toBe(0)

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
            <MinimizableDialog dataTest='dialog' open={panelOpen} fullScreenState title='Editor' onClose={onPanelClose}>
                <p>Content</p>
            </MinimizableDialog>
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
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onPanelClose}>
                <StyledDialog dataTest='confirm' dialogTitle='Confirm' open={dialogOpen} onClose={onDialogClose}>
                    <p>Dialog content</p>
                </StyledDialog>
            </MinimizableDialog>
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
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        setPendingNavigation(true)
        void requestCloseTopOverlayBack()

        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('consumes Back as a no-op, reported as false, when an unregistered modal covers every entry', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={onClose}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        // A modal <dialog> from a ui-core too old to register for Back — the only way the whole
        // stack ends up covered. It reaches the top-layer registry but never joins the Back stack.
        const legacyDialog = document.createElement('dialog')
        document.body.appendChild(legacyDialog)
        legacyDialog.showModal()
        const unregisterLegacyDialog = registerOpenModalDialog(legacyDialog)

        try {
            // Closing the panel here would close the WRONG layer and discard content the user
            // cannot see. `false` rather than `undefined` so a deferred push fails open at once
            // instead of waiting out a closer that is never going to run.
            await expect(requestCloseTopOverlayBack()).toBe(false)
            await expect(onClose).not.toHaveBeenCalled()
        } finally {
            unregisterLegacyDialog()
            legacyDialog.close()
            legacyDialog.remove()
        }

        // Nothing was lost: dismissing that dialog by its own path makes the panel the top again.
        void requestCloseTopOverlayBack()
        await expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('registers on entering fullscreen and unregisters on leaving it (BACK-1)', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        const fullscreenButton = container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!
        await expect(backRegistryEntries()).toHaveLength(0)

        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Exit full screen'))
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(1))

        await userEvent.click(fullscreenButton)
        await waitFor(() => expect(fullscreenButton).toHaveAccessibleName('Full screen'))
        await waitFor(() => expect(backRegistryEntries()).toHaveLength(0))
    })

    it('waits while the primary action runs, same as its ✕/Esc path', async () => {
        const onClose = fn()
        mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                fullScreenState
                title='Editor'
                onClose={onClose}
                primaryButtonText='Save'
                onPrimaryButtonClick={() => undefined}
                primaryButtonLoading
            >
                <p>Content</p>
            </MinimizableDialog>,
        )
        await waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull())

        const result = requestCloseTopOverlayBack()

        await expect(result).toBe(false)
        await expect(onClose).not.toHaveBeenCalled()
    })
})

/**
 * Same contract as `MinimizableDialogV2`: the header's minimize / fullscreen / close triad is a
 * place people have learned, so a control is disabled with its reason rather than taken out of it
 * (hide-or-disable HOD-4, disabled-states DIS-1/2/3).
 */
describe('MinimizableDialog header controls stay in place', () => {
    afterEach(cleanup)

    const minimizeButtons = (container: HTMLElement): HTMLButtonElement[] =>
        Array.from(container.querySelectorAll<HTMLButtonElement>('[data-testid="minimize-button"]'))

    it('offers Minimize in fullscreen, not only when docked', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialog>,
        )

        // Two toggles are mounted at all times, one per panel; the maximized panel's is the second.
        await expect(minimizeButtons(container)).toHaveLength(2)
    })

    it('minimizes out of fullscreen into the docked bar', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open fullScreenState title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialog>,
        )
        const maximized = minimizeButtons(container)[1]!

        await userEvent.click(maximized)

        await waitFor(() => expect(maximized.closest('[inert]')).not.toBeNull())
    })

    it('shows the fullscreen toggle disabled, with its reason, when fullscreen cannot be left', async () => {
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                fullScreenState
                enableFullscreen={false}
                fullscreenLockedReason='This editor only opens fullscreen'
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialog>,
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

    it('leaves the toggle hidden when the dialog simply has no fullscreen', async () => {
        const { container } = mount(
            <MinimizableDialog dataTest='dialog' open enableFullscreen={false} title='Editor' onClose={() => undefined}>
                <p>Content</p>
            </MinimizableDialog>,
        )

        await expect(container.querySelector('[data-testid="fullscreen-button"]')).toBeNull()
    })

    it('tells a controlled consumer which fullscreen state was asked for', async () => {
        const handleFullScreenState = fn()
        const { container } = mount(
            <MinimizableDialog
                dataTest='dialog'
                open
                fullScreenState={false}
                handleFullScreenState={handleFullScreenState}
                title='Editor'
                onClose={() => undefined}
            >
                <p>Content</p>
            </MinimizableDialog>,
        )

        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="fullscreen-button"]')!)

        // The argument is the state being requested, not a bare toggle ping.
        await expect(handleFullScreenState).toHaveBeenCalledWith(true)
    })
})
