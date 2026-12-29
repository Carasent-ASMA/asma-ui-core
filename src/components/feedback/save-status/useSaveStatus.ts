import { useCallback, useMemo, useRef, useState } from 'react'
import { resolveSaveStatus, saveStatusNeedsLeaveConfirm, type SavePhase, type SaveStatusValue } from './saveStatus'

export interface TrackSaveOptions<T> {
    /** The save keeps the item as a draft: the status then reads "Saved as draft". */
    asDraft?: boolean
    /** For a save that reports failure in its result instead of rejecting. */
    succeeded?: (result: T) => boolean
}

export interface SaveStatusController {
    status: SaveStatusValue
    /** True with unsaved changes or after a failed save: leaving must ask first. */
    needsLeaveConfirm: boolean
    /**
     * Runs one save and follows it. Call it for every save the user starts, also one with nothing to
     * send (pass `Promise.resolve()`): the status then reads "Saved" and screen readers hear it again.
     * The promise settles like the save, so callers keep their own error handling.
     */
    track: <T>(save: Promise<T> | (() => Promise<T>), options?: TrackSaveOptions<T>) => Promise<T>
    /**
     * Resolves once no save runs: `true` when the last save worked (or none was made), `false` when it
     * failed. Leaving during a save waits for this and stays when it is `false`.
     */
    whenSettled: () => Promise<boolean>
    /** Forget this visit's saves, e.g. when the editor opens another item. */
    reset: () => void
}

/**
 * The save status of one editor (ASMA-9880). Pass `isDirty` against the last saved version, without
 * data the system loaded; the hook adds what happened to the saves of this visit.
 */
export function useSaveStatus({ isDirty }: { isDirty: boolean }): SaveStatusController {
    const [phase, setPhase] = useState<SavePhase>('idle')
    const [savedAsDraft, setSavedAsDraft] = useState(false)
    const latest = useRef(0)
    const inFlight = useRef<Promise<boolean> | undefined>(undefined)

    const track = useCallback(
        <T,>(save: Promise<T> | (() => Promise<T>), options: TrackSaveOptions<T> = {}): Promise<T> => {
            const attempt = ++latest.current
            setPhase('saving')
            let running: Promise<T>
            try {
                running = typeof save === 'function' ? save() : save
            } catch (error) {
                running = Promise.reject(error instanceof Error ? error : new Error(String(error)))
            }
            const settled = running.then(
                (result) => (options.succeeded ? options.succeeded(result) : true),
                () => false,
            )
            inFlight.current = settled
            void settled.then((ok) => {
                if (attempt !== latest.current) return
                inFlight.current = undefined
                setSavedAsDraft(ok && options.asDraft === true)
                setPhase(ok ? 'saved' : 'failed')
            })
            return running
        },
        [],
    )

    const whenSettled = useCallback(async (): Promise<boolean> => {
        while (inFlight.current) {
            const current = inFlight.current
            const ok = await current
            if (inFlight.current === current || inFlight.current === undefined) return ok
        }
        return phase !== 'failed'
    }, [phase])

    const reset = useCallback(() => {
        latest.current++
        inFlight.current = undefined
        setPhase('idle')
        setSavedAsDraft(false)
    }, [])

    const status = resolveSaveStatus({ isDirty, phase, savedAsDraft })

    return useMemo(
        () => ({ status, needsLeaveConfirm: saveStatusNeedsLeaveConfirm(status), track, whenSettled, reset }),
        [status, track, whenSettled, reset],
    )
}
