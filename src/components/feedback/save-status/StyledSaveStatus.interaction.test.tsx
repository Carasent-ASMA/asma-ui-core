import { act, useState } from 'react'
import { afterEach, beforeEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import type { SaveStatusValue } from './saveStatus'
import { StyledSaveStatus } from './StyledSaveStatus'
import { useSaveStatus, type SaveStatusController } from './useSaveStatus'

const root = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[data-test="status"]')!
const liveRegion = (container: HTMLElement): HTMLElement => container.querySelector<HTMLElement>('[role="status"]')!
const visibleText = (container: HTMLElement): string =>
    root(container).querySelector<HTMLElement>('span:not([role])')!.textContent ?? ''

describe('StyledSaveStatus', () => {
    afterEach(cleanup)

    it('shows each status in words, with the Figma icon and colour', async () => {
        const cases: [SaveStatusValue, string, string, boolean][] = [
            ['no-changes', 'No changes', 'rgb(98, 110, 126)', false],
            ['unsaved', 'Unsaved changes', 'rgb(73, 82, 95)', true],
            ['saved', 'Saved', 'rgb(11, 124, 54)', true],
            ['saved-as-draft', 'Saved as draft', 'rgb(11, 124, 54)', true],
            ['not-saved', 'Not saved', 'rgb(73, 82, 95)', true],
        ]
        for (const [status, text, color, hasIcon] of cases) {
            const { container } = mount(<StyledSaveStatus status={status} dataTest='status' />)
            const label = root(container).querySelector<HTMLElement>('span:not([role])')!
            await expect(label).toHaveTextContent(text)
            await expect(getComputedStyle(label).color).toBe(color)
            await expect(getComputedStyle(label).fontSize).toBe('14px')
            await expect(getComputedStyle(label).lineHeight).toBe('20px')
            const icon = root(container).querySelector('svg')
            await expect(icon !== null).toBe(hasIcon)
            if (icon) {
                await expect(icon.getAttribute('aria-hidden')).toBe('true')
                await expect(icon.getBoundingClientRect().width).toBe(20)
            }
            cleanup()
        }
    })

    it('puts the icon 8px before the text', async () => {
        const { container } = mount(<StyledSaveStatus status='saved' dataTest='status' />)
        const icon = root(container).querySelector('svg')!.getBoundingClientRect()
        const label = root(container).querySelector('span:not([role])')!.getBoundingClientRect()
        await expect(Math.round(label.left - icon.right)).toBe(8)
    })

    it('speaks Norwegian with locale "no"', async () => {
        const { container } = mount(<StyledSaveStatus status='saved-as-draft' locale='no' dataTest='status' />)
        await expect(visibleText(container)).toBe('Lagret som utkast')
    })

    it('keeps the earlier status for the first 0.4 s of a save, then shows "Saving..."', async () => {
        const { container, rerender } = mount(<StyledSaveStatus status='unsaved' dataTest='status' />)
        rerender(<StyledSaveStatus status='saving' dataTest='status' />)
        await expect(visibleText(container)).toBe('Unsaved changes')
        await waitFor(() => expect(visibleText(container)).toBe('Saving...'), { timeout: 2000 })
        await expect(root(container).querySelector('svg')).not.toBeNull()
    })

    it('shows "Saving..." at once when it mounts during a save', async () => {
        const { container } = mount(<StyledSaveStatus status='saving' dataTest='status' />)
        await expect(visibleText(container)).toBe('Saving...')
    })

    it('goes straight to the result of a fast save, without "Saving..."', async () => {
        const { container, rerender } = mount(<StyledSaveStatus status='unsaved' dataTest='status' />)
        rerender(<StyledSaveStatus status='saving' dataTest='status' />)
        rerender(<StyledSaveStatus status='saved' dataTest='status' />)
        await expect(visibleText(container)).toBe('Saved')
        await new Promise((resolve) => setTimeout(resolve, 600))
        await expect(visibleText(container)).toBe('Saved')
    })

    it('announces the start and the result of a save, but not "Unsaved changes"', async () => {
        const { container, rerender } = mount(<StyledSaveStatus status='no-changes' dataTest='status' />)
        const region = liveRegion(container)
        await expect(region.getAttribute('aria-live')).toBe('polite')

        rerender(<StyledSaveStatus status='unsaved' dataTest='status' />)
        await expect(region).toHaveTextContent('')
        rerender(<StyledSaveStatus status='saving' dataTest='status' />)
        await expect(region).toHaveTextContent('Saving...')
        rerender(<StyledSaveStatus status='not-saved' dataTest='status' />)
        await expect(region).toHaveTextContent('Not saved')
        rerender(<StyledSaveStatus status='saving' dataTest='status' />)
        rerender(<StyledSaveStatus status='saved' dataTest='status' />)
        await expect(region).toHaveTextContent('Saved')
    })
})

describe('useSaveStatus', () => {
    const actGlobal = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    let previousAct: boolean | undefined
    beforeEach(() => {
        previousAct = actGlobal.IS_REACT_ACT_ENVIRONMENT
        actGlobal.IS_REACT_ACT_ENVIRONMENT = true
    })
    afterEach(() => {
        cleanup()
        actGlobal.IS_REACT_ACT_ENVIRONMENT = previousAct
    })

    let controller: SaveStatusController
    let setDirty: (dirty: boolean) => void

    function Editor(): JSX.Element {
        const [dirty, setDirtyState] = useState(false)
        setDirty = (next) => act(() => setDirtyState(next))
        controller = useSaveStatus({ isDirty: dirty })
        return <StyledSaveStatus status={controller.status} dataTest='status' />
    }

    const deferred = (): { promise: Promise<string>; resolve: () => void; reject: () => void } => {
        let resolve!: () => void
        let reject!: () => void
        const promise = new Promise<string>((res, rej) => {
            resolve = () => res('ok')
            reject = () => rej(new Error('down'))
        })
        return { promise, resolve, reject }
    }

    it('follows a change, its undo, a save and a later change', async () => {
        const { container } = mount(<Editor />)
        await expect(controller.status).toBe('no-changes')

        setDirty(true)
        await expect(controller.status).toBe('unsaved')
        await expect(controller.needsLeaveConfirm).toBe(true)
        setDirty(false)
        await expect(controller.status).toBe('no-changes')

        setDirty(true)
        const save = deferred()
        let tracked!: Promise<string>
        act(() => {
            tracked = controller.track(save.promise)
        })
        await expect(controller.status).toBe('saving')
        await expect(controller.needsLeaveConfirm).toBe(false)
        setDirty(false)
        await act(async () => {
            save.resolve()
            await tracked
        })
        await waitFor(() => expect(controller.status).toBe('saved'))
        await expect(visibleText(container)).toBe('Saved')

        setDirty(true)
        await expect(controller.status).toBe('unsaved')
        setDirty(false)
        await expect(controller.status).toBe('saved')
    })

    it('reads "Saved as draft" after a draft save, and "Saved" after a save with nothing to send', async () => {
        mount(<Editor />)
        await act(async () => {
            await controller.track(Promise.resolve(), { asDraft: true })
        })
        await waitFor(() => expect(controller.status).toBe('saved-as-draft'))
        await act(async () => {
            await controller.track(Promise.resolve())
        })
        await waitFor(() => expect(controller.status).toBe('saved'))
    })

    it('keeps "Not saved" after a failed save until the next save, and asks before leaving', async () => {
        mount(<Editor />)
        setDirty(true)
        const save = deferred()
        let tracked!: Promise<string>
        act(() => {
            tracked = controller.track(save.promise)
        })
        await act(async () => {
            save.reject()
            await tracked.catch(() => undefined)
        })
        await waitFor(() => expect(controller.status).toBe('not-saved'))
        setDirty(false)
        await expect(controller.status).toBe('not-saved')
        await expect(controller.needsLeaveConfirm).toBe(true)
        await expect(await controller.whenSettled()).toBe(false)

        await act(async () => {
            await controller.track(Promise.resolve())
        })
        await waitFor(() => expect(controller.status).toBe('saved'))
    })

    it('treats a result the caller marks as failed as a failed save', async () => {
        mount(<Editor />)
        await act(async () => {
            await controller.track(Promise.resolve(false), { succeeded: (ok) => ok })
        })
        await waitFor(() => expect(controller.status).toBe('not-saved'))
    })

    it('treats a save that throws before it starts as a failed save', async () => {
        mount(<Editor />)
        await act(async () => {
            await controller
                .track(() => {
                    throw new Error('refused')
                })
                .catch(() => undefined)
        })
        await waitFor(() => expect(controller.status).toBe('not-saved'))
    })

    it('lets leaving wait for a running save and learn whether it worked', async () => {
        mount(<Editor />)
        const save = deferred()
        act(() => {
            void controller.track(save.promise)
        })
        const settled = controller.whenSettled()
        let ok!: boolean
        await act(async () => {
            save.resolve()
            ok = await settled
        })
        await expect(ok).toBe(true)
    })

    it('forgets the saves of this visit on reset', async () => {
        mount(<Editor />)
        await act(async () => {
            await controller.track(Promise.resolve())
        })
        await waitFor(() => expect(controller.status).toBe('saved'))
        act(() => controller.reset())
        await expect(controller.status).toBe('no-changes')
    })
})
