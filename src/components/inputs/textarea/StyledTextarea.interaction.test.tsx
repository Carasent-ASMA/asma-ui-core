import { useState, type ReactElement } from 'react'
import { afterEach, describe, expect as vitestExpect, it, vi } from 'vitest'
import { expect, userEvent } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTextarea } from './StyledTextarea'

const TextareaFixture = (): JSX.Element => {
    const [value, setValue] = useState('')
    return (
        <StyledTextarea
            dataTest='notes'
            label='Notes'
            description='Add any relevant details'
            value={value}
            onChange={event => setValue(event.target.value)}
        />
    )
}

describe('StyledTextarea keyboard contract', () => {
    afterEach(cleanup)

    it('is reached by Tab, named by its visible label, and describes its helper text (2.1.1, 4.1.2)', async () => {
        const { container } = mount(<TextareaFixture />)
        const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!

        await expect(textarea).toHaveAccessibleName('Notes')
        await expect(textarea).toHaveAttribute('aria-describedby')
        await expect(document.getElementById(textarea.getAttribute('aria-describedby')!)).toHaveTextContent(
            'Add any relevant details',
        )
        await userEvent.tab()
        await expect(document.activeElement).toBe(textarea)
        await userEvent.keyboard('Keyboard entry')
        await expect(textarea).toHaveValue('Keyboard entry')
    })

    it('skips a disabled textarea in the Tab order (2.1.1)', async () => {
        const { container } = mount(
            <>
                <StyledTextarea label='Disabled notes' value='' disabled />
                <button type='button'>After</button>
            </>,
        )

        await userEvent.tab()
        await expect(document.activeElement).toBe(container.querySelector('button'))
    })
})

const WORDS = 'word '.repeat(60)

const ControlledTextarea = ({ initial = WORDS }: { initial?: string }): ReactElement => {
    const [value, setValue] = useState(initial)
    return <StyledTextarea dataTest='field' label='Reason' value={value} onChange={(event) => setValue(event.target.value)} />
}

const textareaIn = (container: HTMLElement): HTMLTextAreaElement => {
    const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!
    // jsdom has no layout engine: every scroll metric is 0 and these tests would prove nothing.
    if (textarea.scrollHeight === 0) throw new Error('StyledTextarea layout tests need real layout (browser mode)')
    return textarea
}

const fitsContent = (textarea: HTMLTextAreaElement): void => {
    vitestExpect(textarea.scrollHeight).toBeLessThanOrEqual(textarea.clientHeight + 1)
}

const nextFrames = (count: number): Promise<void> =>
    new Promise((resolve) => {
        const step = (left: number): void => {
            if (left === 0) resolve()
            else requestAnimationFrame(() => step(left - 1))
        }
        step(count)
    })

// The field sizes itself when its text changes. Zoom, rotating a phone or resizing the window changes its
// width instead, so the text re-wraps onto more lines while the height stays: the field then scrolls inside
// itself next to the dialog body's scrollbar (ASMA-8298, the storage reject dialog zoomed in on mobile).
describe('StyledTextarea re-measures after layout changes', () => {
    afterEach(cleanup)

    it('grows when its container narrows and the text wraps onto more lines', async () => {
        const Narrow = (): ReactElement => {
            const [width, setWidth] = useState(400)
            return (
                <>
                    <div style={{ width }}>
                        <ControlledTextarea />
                    </div>
                    <button type='button' onClick={() => setWidth(160)}>
                        Narrow
                    </button>
                </>
            )
        }
        const { container } = mount(<Narrow />)
        const textarea = textareaIn(container)
        const before = textarea.clientHeight
        fitsContent(textarea)

        await userEvent.click(container.querySelector<HTMLButtonElement>('button')!)

        await vi.waitFor(() => {
            vitestExpect(textarea.clientHeight).toBeGreaterThan(before)
            fitsContent(textarea)
        })
    })

    it('sizes a field that was mounted hidden, once it is shown', async () => {
        const Reveal = (): ReactElement => {
            const [shown, setShown] = useState(false)
            return (
                <>
                    <div style={{ display: shown ? 'block' : 'none', width: 280 }}>
                        <ControlledTextarea />
                    </div>
                    <button type='button' onClick={() => setShown(true)}>
                        Show
                    </button>
                </>
            )
        }
        const { container } = mount(<Reveal />)
        const textarea = container.querySelector<HTMLTextAreaElement>('textarea')!

        await userEvent.click(container.querySelector<HTMLButtonElement>('button')!)

        await vi.waitFor(() => {
            vitestExpect(textarea.scrollHeight).toBeGreaterThan(0)
            fitsContent(textarea)
        })
    })

    it('keeps its last good height while hidden, so the first frame after it is shown is right', async () => {
        const { container } = mount(
            <div data-testid='wrap' style={{ width: 280 }}>
                <ControlledTextarea />
            </div>,
        )
        const wrap = container.querySelector<HTMLElement>('[data-testid="wrap"]')!
        const textarea = textareaIn(container)
        const goodHeight = textarea.style.height
        fitsContent(textarea)

        wrap.style.display = 'none'
        // Let the ResizeObserver fire and its rAF re-measure run while hidden (3 frames is ample).
        await nextFrames(3)
        await expect(textarea.style.height).toBe(goodHeight)

        wrap.style.display = ''
        // Read synchronously: this is the frame before any post-reveal re-measure can run.
        fitsContent(textarea)
    })

    // A classic scrollbar (Windows, or macOS "always show") on a dialog body appears only once the field is
    // tall enough to make the body scroll, so the field gets narrower exactly when it grows and comes out a
    // line short. Headless Chromium hides scrollbars, so a wrapping flex column stands in for one: once the
    // field is tall, the spacer wraps into a second column and the field's column gets narrower.
    it('fits its content when growing narrows its container', async () => {
        const { container } = mount(
            <div style={{ display: 'flex', flexDirection: 'column', flexWrap: 'wrap', width: 320, height: 160 }}>
                <div data-testid='column' style={{ flex: 'none' }}>
                    <ControlledTextarea initial={'word '.repeat(80)} />
                </div>
                <div style={{ flex: 'none', width: 120, height: 40 }} />
            </div>,
        )
        const textarea = textareaIn(container)
        const column = container.querySelector<HTMLElement>('[data-testid="column"]')!

        // Typing re-measures on every keystroke, each time collapsing the field first.
        textarea.focus()
        textarea.setSelectionRange(textarea.value.length, textarea.value.length)
        await userEvent.keyboard(' and more')

        // The stand-in works: the tall field's column is narrower than the box.
        await expect(column.getBoundingClientRect().width).toBeLessThan(320)
        fitsContent(textarea)
    })

    it('re-measures when fonts finish loading and the text re-wraps', async () => {
        const { container } = mount(
            <div style={{ width: 280 }}>
                <ControlledTextarea initial={'word '.repeat(40)} />
            </div>,
        )
        const textarea = textareaIn(container)
        const before = textarea.clientHeight

        // Same box width, more wrapped lines: what a late font swap does. The field's `duration-75` animates
        // every property, and a running transition wins over the inline value, so switch it off first.
        textarea.style.setProperty('transition', 'none', 'important')
        textarea.style.setProperty('font-size', '28px', 'important')
        await expect(textarea.scrollHeight).toBeGreaterThan(before + 1)

        document.fonts.dispatchEvent(new Event('loadingdone'))

        await expect(textarea.clientHeight).toBeGreaterThan(before)
        fitsContent(textarea)
    })
})
