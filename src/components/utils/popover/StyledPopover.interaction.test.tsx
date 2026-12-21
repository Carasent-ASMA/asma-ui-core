import { useState } from 'react'
import { afterEach, describe, it, vi } from 'vitest'
import { expect, fn, userEvent, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { requestCloseTopOverlayBack } from 'src/hooks/useBackCloses.hook'
import { StyledPopover } from './StyledPopover'
import { StyledMenu } from 'src/components/navigation/menu/StyledMenu'
import { StyledMenuItem } from 'src/components/navigation/menu/StyledMenuItem'

const PopoverFixture = (): JSX.Element => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
    const [open, setOpen] = useState(false)

    return (
        <>
            <button type='button' data-testid='before'>
                Before
            </button>
            <button ref={setAnchorEl} type='button' data-testid='trigger' onClick={() => setOpen(true)}>
                Open popover
            </button>
            <StyledPopover open={open} anchorEl={anchorEl} onClose={() => setOpen(false)}>
                <button type='button' data-testid='popover-action'>
                    Popover action
                </button>
                <button type='button' data-testid='popover-action-2'>
                    Popover action 2
                </button>
            </StyledPopover>
            <button type='button' data-testid='after'>
                After
            </button>
        </>
    )
}

const TextPopoverFixture = (): JSX.Element => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
    const [open, setOpen] = useState(false)

    return (
        <>
            <button ref={setAnchorEl} type='button' onClick={() => setOpen(true)}>
                Open text popover
            </button>
            <StyledPopover open={open} anchorEl={anchorEl} onClose={() => setOpen(false)}>
                <span data-testid='popover-text'>Popover text</span>
            </StyledPopover>
            <button type='button' data-testid='after-text-popover'>
                After
            </button>
        </>
    )
}

describe('StyledPopover keyboard contract', () => {
    afterEach(cleanup)

    it('Back closes the popover through its own close path', async () => {
        const { container } = mount(<PopoverFixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!)
        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())

        void requestCloseTopOverlayBack()

        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
    })

    it('closes on Escape through its own close path', async () => {
        const { container } = mount(<PopoverFixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!)
        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())

        await userEvent.keyboard('{Escape}')

        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
    })

    it('Back refuses while Escape is disabled, as Escape does (BACK-3)', async () => {
        const onClose = fn()
        const anchor = document.createElement('button')
        document.body.appendChild(anchor)
        try {
            const { rerender } = mount(
                <StyledPopover open anchorEl={anchor} onClose={onClose} disableEscapeKeyDown>
                    <button type='button' data-testid='popover-action'>
                        Popover action
                    </button>
                </StyledPopover>,
            )
            await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())

            await expect(requestCloseTopOverlayBack()).toBe(false)
            await expect(onClose).not.toHaveBeenCalled()

            rerender(
                <StyledPopover open anchorEl={anchor} onClose={onClose}>
                    <button type='button' data-testid='popover-action'>
                        Popover action
                    </button>
                </StyledPopover>,
            )
            void requestCloseTopOverlayBack()
            await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
        } finally {
            anchor.remove()
        }
    })

    it('closes on Tab and preserves normal forward focus movement', async () => {
        const { container } = mount(<PopoverFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!

        await userEvent.click(trigger)
        const action = await waitFor(async () => {
            const button = document.querySelector<HTMLButtonElement>('[data-testid="popover-action"]')
            await expect(button).not.toBeNull()
            return button!
        })
        action.focus()
        await userEvent.tab()

        await userEvent.tab()

        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="after"]'))
    })

    it('closes a text-only popover when Tab leaves its anchor', async () => {
        const { container } = mount(<TextPopoverFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('button')!

        await userEvent.click(trigger)
        await waitFor(() => expect(document.querySelector('[data-testid="popover-text"]')).not.toBeNull())

        await userEvent.tab()

        await waitFor(() => expect(document.querySelector('[data-testid="popover-text"]')).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="after-text-popover"]'))
    })

    it('keeps Tab inside the panel until its last control', async () => {
        // Only the two ends leave. In between the panel is an ordinary sequence of controls, and
        // closing there would throw the user out mid-form.
        const { container } = mount(<PopoverFixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!)
        const first = await waitFor(async () => {
            const button = document.querySelector<HTMLButtonElement>('[data-testid="popover-action"]')
            await expect(button).not.toBeNull()
            return button!
        })
        first.focus()

        await userEvent.tab()

        await expect(document.activeElement).toBe(document.querySelector('[data-testid="popover-action-2"]'))
        await expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull()
    })

    it('closes on Shift+Tab out of the panel and retraces to the anchor by default', async () => {
        // The panel is portalled to <body>, but keyboard focus treats it as immediately after the
        // trigger. Backwards from its first control retraces that single step.
        const { container } = mount(<PopoverFixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!)
        const first = await waitFor(async () => {
            const button = document.querySelector<HTMLButtonElement>('[data-testid="popover-action"]')
            await expect(button).not.toBeNull()
            return button!
        })
        first.focus()

        await userEvent.tab({ shift: true })

        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
        await expect(document.activeElement).toBe(container.querySelector('[data-testid="trigger"]'))
    })

    it('leaves Tab alone once the content has handled it itself', async () => {
        // Content is free to own the keystroke — a nested composite widget, or `StyledFilterMenu`
        // routing Shift+Tab back to its trigger. A handled Tab must not also be read as leaving.
        const Fixture = (): JSX.Element => {
            const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button ref={setAnchorEl} type='button' data-testid='trigger' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <StyledPopover open={open} anchorEl={anchorEl} onClose={() => setOpen(false)}>
                        <button
                            type='button'
                            data-testid='own-tab'
                            onKeyDown={(event) => {
                                if (event.key === 'Tab') event.preventDefault()
                            }}
                        >
                            Handles Tab itself
                        </button>
                    </StyledPopover>
                    <button type='button' data-testid='after'>
                        After
                    </button>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!)
        const own = await waitFor(async () => {
            const button = document.querySelector<HTMLButtonElement>('[data-testid="own-tab"]')
            await expect(button).not.toBeNull()
            return button!
        })
        own.focus()

        await userEvent.tab()

        await expect(document.querySelector('[data-testid="own-tab"]')).not.toBeNull()
        await expect(document.activeElement).toBe(own)
    })

    describe('tabIntoContent', () => {
        const TabInFixture = ({ onClose }: { onClose?: () => void }): JSX.Element => {
            const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
            const [open, setOpen] = useState(false)
            const close = (): void => {
                onClose?.()
                setOpen(false)
            }
            return (
                <>
                    <button type='button' data-testid='before'>
                        Before
                    </button>
                    <button ref={setAnchorEl} type='button' data-testid='trigger' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <StyledPopover open={open} anchorEl={anchorEl} onClose={close}>
                        <button type='button' data-testid='inner-1'>
                            Inner 1
                        </button>
                        <button type='button' data-testid='inner-2'>
                            Inner 2
                        </button>
                    </StyledPopover>
                    <button type='button' data-testid='after'>
                        After
                    </button>
                </>
            )
        }
        const openPanel = async (container: HTMLElement): Promise<HTMLButtonElement> => {
            const trigger = container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!
            trigger.focus()
            await userEvent.keyboard('{Enter}')
            await waitFor(() => expect(document.querySelector('[data-testid="inner-1"]')).not.toBeNull())
            return trigger
        }

        it('walks trigger → panel → past the trigger, closing on the way out (2.1.1)', async () => {
            const { container } = mount(<TabInFixture />)
            await openPanel(container)

            await userEvent.tab()
            await expect(document.activeElement).toBe(document.querySelector('[data-testid="inner-1"]'))
            await userEvent.tab()
            await expect(document.activeElement).toBe(document.querySelector('[data-testid="inner-2"]'))
            await userEvent.tab()

            await waitFor(() => expect(document.querySelector('[data-testid="inner-1"]')).toBeNull())
            await expect(document.activeElement).toBe(container.querySelector('[data-testid="after"]'))
        })

        it('retraces to the trigger on Shift+Tab out of the first control (2.4.3)', async () => {
            const { container } = mount(<TabInFixture />)
            const trigger = await openPanel(container)
            await userEvent.tab()

            await userEvent.tab({ shift: true })

            await waitFor(() => expect(document.querySelector('[data-testid="inner-1"]')).toBeNull())
            // Not the control *before* the trigger: the panel was entered from here, so backwards
            // has to retrace the same step.
            await expect(document.activeElement).toBe(trigger)
        })

        it('reports the Tab-close transition only once', async () => {
            const onClose = fn()
            const { container } = mount(<TabInFixture onClose={onClose} />)
            await openPanel(container)

            await userEvent.tab()
            await userEvent.tab()
            await userEvent.tab()

            await waitFor(() => expect(document.querySelector('[data-testid="inner-1"]')).toBeNull())
            await expect(onClose).toHaveBeenCalledTimes(1)
        })

        it('can leave a trigger-owned popover out of the sequence (2.1.2)', async () => {
            // The date and time pickers depend on this: their panel is a requested exception that
            // closes on Tab instead of taking focus.
            const TriggerOwnedFixture = (): JSX.Element => {
                const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
                const [open, setOpen] = useState(false)
                return (
                    <>
                        <button ref={setAnchorEl} type='button' data-testid='trigger' onClick={() => setOpen(true)}>
                            Open popover
                        </button>
                        <StyledPopover
                            open={open}
                            anchorEl={anchorEl}
                            onClose={() => setOpen(false)}
                            tabIntoContent={false}
                        >
                            <button type='button' data-testid='popover-action'>
                                Popover action
                            </button>
                        </StyledPopover>
                        <button type='button' data-testid='after'>
                            After
                        </button>
                    </>
                )
            }
            const { container } = mount(<TriggerOwnedFixture />)
            const trigger = container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!
            trigger.focus()
            await userEvent.keyboard('{Enter}')
            await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())

            await userEvent.tab()

            await expect(document.activeElement).toBe(container.querySelector('[data-testid="after"]'))
            await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
        })
    })

    it('keeps focus on the anchor when there is nothing past it to move to (2.4.3)', async () => {
        // A trigger can be the last control on the page — the date-picker story's nested range
        // picker is. Leaving the panel then has nowhere to go, and focus must not fall to <body>.
        const Fixture = (): JSX.Element => {
            const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
            const [open, setOpen] = useState(false)
            return (
                <>
                    <button ref={setAnchorEl} type='button' data-testid='trigger' onClick={() => setOpen(true)}>
                        Open
                    </button>
                    <StyledPopover open={open} anchorEl={anchorEl} onClose={() => setOpen(false)} tabIntoContent>
                        <button type='button' data-testid='only'>
                            Only
                        </button>
                    </StyledPopover>
                </>
            )
        }
        const { container } = mount(<Fixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!
        trigger.focus()
        await userEvent.keyboard('{Enter}')
        await waitFor(() => expect(document.querySelector('[data-testid="only"]')).not.toBeNull())
        await userEvent.tab()
        await expect(document.activeElement).toBe(document.querySelector('[data-testid="only"]'))

        await userEvent.tab()

        await waitFor(() => expect(document.querySelector('[data-testid="only"]')).toBeNull())
        await expect(document.activeElement).toBe(trigger)
    })
})

const TallPopoverFixture = ({ rows, paperPadding }: { rows: number; paperPadding?: number }): JSX.Element => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
    const [open, setOpen] = useState(false)

    return (
        <>
            <button ref={setAnchorEl} type='button' data-testid='tall-trigger' onClick={() => setOpen(true)}>
                Open
            </button>
            <StyledPopover
                open={open}
                anchorEl={anchorEl}
                onClose={() => setOpen(false)}
                id='tall-popover'
                slotProps={{ paper: { style: { padding: paperPadding } } }}
            >
                {Array.from({ length: rows }, (_, index) => (
                    <label key={index} className='ui:block ui:h-10'>
                        <input type='checkbox' data-testid={`row-${index}`} /> Row {index}
                    </label>
                ))}
            </StyledPopover>
        </>
    )
}

const openTallPopover = async (rows: number, paperPadding?: number): Promise<HTMLElement> => {
    const { container } = mount(<TallPopoverFixture rows={rows} paperPadding={paperPadding} />)
    await userEvent.click(container.querySelector<HTMLButtonElement>('[data-testid="tall-trigger"]')!)
    return waitFor(async () => {
        const paper = document.getElementById('tall-popover')
        await expect(paper?.style.maxHeight).toMatch(/px$/)
        return paper!
    })
}

describe('StyledPopover height', () => {
    afterEach(cleanup)

    it('stays inside the viewport and scrolls when its content is taller', async () => {
        const paper = await openTallPopover(40)

        await expect(paper.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
        await expect(paper.scrollHeight).toBeGreaterThan(paper.clientHeight)

        const last = document.querySelector<HTMLInputElement>('[data-testid="row-39"]')!
        last.focus()
        await waitFor(() => expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight))
        await userEvent.keyboard(' ')
        await expect(last.checked).toBe(true)
    })

    it('keeps a padded paper inside the viewport too', async () => {
        const paper = await openTallPopover(40, 16)

        await expect(getComputedStyle(paper).boxSizing).toBe('content-box')
        await expect(paper.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight)
    })

    it('keeps short content at its natural height, without a scrollbar', async () => {
        const paper = await openTallPopover(3)

        await expect(paper.scrollHeight).toBe(paper.clientHeight)
    })
})

describe('missing aria-expanded trigger warning (ASMA-9294 U8)', () => {
    afterEach(() => {
        cleanup()
        vi.restoreAllMocks()
    })

    const missingWarnings = (spy: { mock: { calls: unknown[][] } }): unknown[][] =>
        spy.mock.calls.filter((call) => typeof call[0] === 'string' && call[0].includes('aria-expanded'))

    it('warns once per button anchor without aria-expanded, across close and reopen', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const { container } = mount(<PopoverFixture />)
        const trigger = container.querySelector<HTMLButtonElement>('[data-testid="trigger"]')!

        await userEvent.click(trigger)
        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())
        await expect(missingWarnings(warn)).toHaveLength(1)

        await userEvent.keyboard('{Escape}')
        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).toBeNull())
        await userEvent.click(trigger)
        await waitFor(() => expect(document.querySelector('[data-testid="popover-action"]')).not.toBeNull())
        await expect(missingWarnings(warn)).toHaveLength(1)
        await expect(String(missingWarnings(warn)[0]?.[0])).toContain('pattern-open-state.md')
    })

    const mountOn = (anchor: HTMLElement): ReturnType<typeof mount> =>
        mount(
            <StyledPopover open anchorEl={anchor} onClose={() => undefined}>
                <span data-testid='guard-body'>Body</span>
            </StyledPopover>,
        )

    const buttonAnchor = (attrs: Record<string, string> = {}): HTMLButtonElement => {
        const anchor = document.createElement('button')
        anchor.type = 'button'
        for (const [name, value] of Object.entries(attrs)) anchor.setAttribute(name, value)
        document.body.append(anchor)
        return anchor
    }

    it.each([
        ['aria-haspopup', { 'aria-haspopup': 'menu' }],
        ['data-popover-trigger', { 'data-popover-trigger': 'true' }],
    ] as const)('does not warn when the button carries aria-expanded and %s', async (_name, attrs) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const anchor = buttonAnchor({ 'aria-expanded': 'true', ...attrs })
        try {
            mountOn(anchor)
            await waitFor(() => expect(document.querySelector('[data-testid="guard-body"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(0)
        } finally {
            anchor.remove()
        }
    })

    it('warns once when aria-expanded has no popup attribute, so the open look silently fails', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const anchor = buttonAnchor({ 'aria-expanded': 'true' })
        try {
            const first = mountOn(anchor)
            await waitFor(() => expect(document.querySelector('[data-testid="guard-body"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(1)
            await expect(String(missingWarnings(warn)[0]?.[0])).toContain('open look')
            await expect(String(missingWarnings(warn)[0]?.[0])).toContain('pattern-open-state.md')

            first.unmount()
            mountOn(anchor)
            await waitFor(() => expect(document.querySelector('[data-testid="guard-body"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(1)
        } finally {
            anchor.remove()
        }
    })

    it('treats aria-haspopup=false as no popup attribute', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const anchor = buttonAnchor({ 'aria-expanded': 'true', 'aria-haspopup': 'false' })
        try {
            mountOn(anchor)
            await waitFor(() => expect(document.querySelector('[data-testid="guard-body"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(1)
        } finally {
            anchor.remove()
        }
    })

    it.each([
        ['role=combobox', { role: 'combobox' }],
        ['aria-haspopup=listbox', { 'aria-haspopup': 'listbox' }],
    ] as const)('skips select anchors (%s)', async (_name, attrs) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const anchor = buttonAnchor({ 'aria-expanded': 'true', ...attrs })
        try {
            mountOn(anchor)
            await waitFor(() => expect(document.querySelector('[data-testid="guard-body"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(0)
        } finally {
            anchor.remove()
        }
    })

    it('covers StyledMenu and role=button anchors too', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
        const anchor = document.createElement('div')
        anchor.setAttribute('role', 'button')
        anchor.tabIndex = 0
        document.body.append(anchor)
        try {
            mount(
                <StyledMenu open anchorEl={anchor} onClose={() => undefined}>
                    <StyledMenuItem>Action</StyledMenuItem>
                </StyledMenu>,
            )
            await waitFor(() => expect(document.querySelector('[role="menu"]')).not.toBeNull())
            await expect(missingWarnings(warn)).toHaveLength(1)
        } finally {
            anchor.remove()
        }
    })
})

/**
 * ASMA-9687. The paper sits 8px off its anchor (Figma), on whichever side it lands. The gap used to be a 4px offset
 * plus a `my-1` margin on the paper: 8px below the anchor, but 0px above it — the top margin pushed an upward paper
 * back onto its trigger — and 4px for any caller passing a `className`, which replaced the margin. Measured in a real
 * browser, because the bug was in layout: jsdom has none.
 */
const ABOVE = { anchorOrigin: { vertical: 'top', horizontal: 'left' }, transformOrigin: { vertical: 'bottom', horizontal: 'left' } } as const

const TRIGGER_STYLE = { height: 32, boxSizing: 'border-box' } as const

const GapFixture = ({
    anchorTop,
    above = false,
    className,
}: {
    anchorTop: number
    above?: boolean
    className?: string
}): JSX.Element => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
    const [open, setOpen] = useState(false)

    return (
        <div style={{ position: 'fixed', top: anchorTop, left: 120 }}>
            <button
                ref={setAnchorEl}
                type='button'
                data-testid='gap-trigger'
                // A whole-pixel height, like a real 32px button: a bare one is ~21.4px tall, and the paper lands on a
                // whole pixel, so the measured gap would read 7.6 for reasons that have nothing to do with the gap.
                style={TRIGGER_STYLE}
                aria-haspopup='dialog'
                aria-expanded={open}
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <StyledPopover
                id='gap-popover'
                open={open}
                anchorEl={anchorEl}
                onClose={() => setOpen(false)}
                className={className}
                {...(above ? ABOVE : {})}
            >
                {/* Whole-pixel too: above the anchor, a fractional paper height moves its bottom edge off the pixel grid. */}
                <p style={{ margin: 0, padding: 8, width: 200, height: 48, boxSizing: 'border-box' }}>Help text</p>
            </StyledPopover>
        </div>
    )
}

/** The paper's side of the anchor and the space between them, once Floating UI has placed it. */
const measureGap = (anchor: Element, paper: Element): { side: 'above' | 'below'; gap: number } => {
    const a = anchor.getBoundingClientRect()
    const p = paper.getBoundingClientRect()
    return p.top >= a.bottom ? { side: 'below', gap: p.top - a.bottom } : { side: 'above', gap: a.top - p.bottom }
}

const openGapFixture = async (props: Parameters<typeof GapFixture>[0]) => {
    const { container } = mount(<GapFixture {...props} />)
    const trigger = container.querySelector<HTMLButtonElement>('[data-testid="gap-trigger"]')!
    await userEvent.click(trigger)
    const paper = await waitFor(async () => {
        const element = document.getElementById('gap-popover')
        await expect(element).not.toBeNull()
        return element!
    })
    return { trigger, paper }
}

describe('StyledPopover gap to its anchor (ASMA-9687)', () => {
    afterEach(cleanup)

    it('sits 8px below its anchor by default', async () => {
        const { trigger, paper } = await openGapFixture({ anchorTop: 200 })

        await waitFor(() => expect(measureGap(trigger, paper)).toEqual({ side: 'below', gap: 8 }))
    })

    // The regression: the paper's top margin pushed an upward popover back down onto its trigger.
    it('sits 8px above its anchor when it opens upwards, not flush on it', async () => {
        const { trigger, paper } = await openGapFixture({ anchorTop: 400, above: true })

        await waitFor(() => expect(measureGap(trigger, paper)).toEqual({ side: 'above', gap: 8 }))
    })

    it('keeps the 8px when it asks for above but has no room and flips below', async () => {
        const { trigger, paper } = await openGapFixture({ anchorTop: 4, above: true })

        await waitFor(() => expect(measureGap(trigger, paper)).toEqual({ side: 'below', gap: 8 }))
    })

    // A `className` used to replace the margin that made up half the gap, leaving such popovers 4px off.
    it.each([false, true])('keeps the 8px when the caller passes its own className (above: %s)', async (above) => {
        const { trigger, paper } = await openGapFixture({ anchorTop: 400, above, className: 'caller-class' })

        await waitFor(() => expect(measureGap(trigger, paper).gap).toBe(8))
        await expect(paper.classList.contains('caller-class')).toBe(true)
    })

    it('has no vertical margin of its own, so nothing can add to or cancel the gap', async () => {
        const { paper } = await openGapFixture({ anchorTop: 200 })

        await expect(getComputedStyle(paper).marginTop).toBe('0px')
        await expect(getComputedStyle(paper).marginBottom).toBe('0px')
    })
})

const MenuGapFixture = ({ className }: { className?: string }): JSX.Element => {
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)

    return (
        <div style={{ position: 'fixed', top: 200, left: 120 }}>
            <button
                ref={setAnchorEl}
                type='button'
                data-testid='menu-gap-trigger'
                style={TRIGGER_STYLE}
                aria-haspopup='menu'
                aria-expanded={false}
            >
                Menu
            </button>
            <StyledMenu id='menu-gap-popover' open={!!anchorEl} anchorEl={anchorEl} className={className}>
                <StyledMenuItem>One</StyledMenuItem>
                <StyledMenuItem>Two</StyledMenuItem>
            </StyledMenu>
        </div>
    )
}

describe('StyledMenu gap to its anchor (ASMA-9687)', () => {
    afterEach(cleanup)

    it.each([undefined, 'caller-class'])('opens 8px below its trigger (className: %s)', async (className) => {
        const { container } = mount(<MenuGapFixture className={className} />)
        const trigger = container.querySelector('[data-testid="menu-gap-trigger"]')!

        await waitFor(async () => {
            const paper = document.getElementById('menu-gap-popover')
            await expect(paper).not.toBeNull()
            await expect(measureGap(trigger, paper!)).toEqual({ side: 'below', gap: 8 })
        })
    })
})
