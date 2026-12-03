import { afterEach, beforeEach, describe, it, vi } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { callsFor, headerCell, people, personColumns, type Person } from 'src/test-utils/tableFixture'
import { StyledTable } from './StyledTableIndex'
import type { StyledTableProps } from '../types'

/**
 * A column follows the pointer while it is dragged, unless the table asks for `columnResizeMode='onEnd'` (ASMA-8597).
 * TanStack's own default is `'onEnd'` (the column jumps on release); `useStyledTable` sets `'onChange'` before the table's
 * own props. Real Chromium, real `localStorage`. Widths are saved when the drag ends, in either mode.
 */

const KEY = 'live-resize'
const SIZING_KEY = `${KEY}:column-sizing`
/** The fixture's `name` column: the declared 160 px plus the sort slot's 20 px (D16). */
const NAME = 180

type Props = Partial<Omit<StyledTableProps<Person, Record<string, unknown>>, 'footer' | 'hideFooter'>>

const Table = (props: Props): JSX.Element => (
    <StyledTable<Person> columns={personColumns} data={people} hideFooter locale='en' {...props} />
)

const widthOf = (label: string): number => Number.parseFloat(headerCell(label).style.width)
const handle = (label: string): HTMLElement => headerCell(label).querySelector<HTMLElement>('[class*="resizer"]')!
const mouse = (type: string, target: EventTarget, clientX: number): void => {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX, view: window }))
}
// React flushes updates from a native document listener asynchronously.
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 30))

/**
 * Presses on the handle and moves `delta` px in three steps, calling `afterMove` once each has rendered. Leaves the button
 * down: `release` ends the drag, the way a real one ends (with a click on the handle, or the next header click is swallowed).
 */
const press = async (label: string, delta: number, afterMove: () => void): Promise<() => Promise<void>> => {
    const grip = handle(label)
    const start = Math.round(grip.getBoundingClientRect().left)

    mouse('mousedown', grip, start)
    for (let step = 1; step <= 3; step += 1) {
        mouse('mousemove', document, start + Math.round((delta * step) / 3))
        await settle()
        afterMove()
    }

    return async () => {
        mouse('mouseup', document, start + delta)
        await settle()
        mouse('click', grip, start + delta)
        await settle()
    }
}

describe('StyledTable resizes columns live by default', () => {
    beforeEach(() => localStorage.clear())
    afterEach(() => {
        cleanup()
        vi.restoreAllMocks()
    })

    it('LR-1: with no columnResizeMode the column follows the pointer before the button is released, and keeps the width on release', async () => {
        mount(<Table />)
        await expect(widthOf('Name')).toBe(NAME)

        const widths: number[] = []
        const release = await press('Name', 90, () => widths.push(widthOf('Name')))

        // Mid-drag: wider after the first third of the move, and wider again after each one, with the button still down.
        await expect(widths[0]).toBeGreaterThan(NAME)
        await expect(widths[1]).toBeGreaterThan(widths[0]!)
        await expect(widths[2]).toBe(NAME + 90)

        await release()
        await expect(widthOf('Name')).toBe(NAME + 90)
    })

    it("LR-2: columnResizeMode='onEnd' still wins: the width stays until the button is released, then jumps", async () => {
        mount(<Table columnResizeMode='onEnd' />)

        const widths: number[] = []
        const release = await press('Name', 90, () => widths.push(widthOf('Name')))

        await expect(widths).toEqual([NAME, NAME, NAME])

        await release()
        await waitFor(() => expect(widthOf('Name')).toBe(NAME + 90))
    })

    it('LR-3: a saved table writes its width once, when the drag ends: none while the column follows the pointer', async () => {
        const setItem = vi.spyOn(Storage.prototype, 'setItem')

        mount(<Table uniqueKey={KEY} enableColumnResizing />)

        let writesDuringDrag = 0
        let followed = false
        const release = await press('Name', 90, () => {
            writesDuringDrag += callsFor(setItem.mock.calls, SIZING_KEY).length
            followed ||= widthOf('Name') !== NAME
        })

        await expect(followed, 'the column followed the pointer').toBe(true)
        await expect(writesDuringDrag, 'no write while the button is down').toBe(0)

        await release()
        await waitFor(() => expect(callsFor(setItem.mock.calls, SIZING_KEY)).toHaveLength(1))

        const [, written] = callsFor(setItem.mock.calls, SIZING_KEY)[0]!

        await expect(JSON.parse(written as string)).toMatchObject({ name: NAME + 90 })
        await expect(widthOf('Name')).toBe(NAME + 90)
    })
})
