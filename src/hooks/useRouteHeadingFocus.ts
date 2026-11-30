import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * Focus a new page heading on PUSH only, without moving the viewport. Pass the router action
 * alongside its location key and mount once above the routes. Initial mount, POP and REPLACE
 * leave focus alone. An omitted action is treated as POP for hosts that have not supplied it yet.
 */
export function useRouteHeadingFocus(
    routeKey: string | number,
    navigationType: 'PUSH' | 'POP' | 'REPLACE' = 'POP',
): (element: HTMLElement | null) => void {
    const seenKeyRef = useRef(routeKey)
    const pendingRef = useRef(false)
    const elementRef = useRef<HTMLElement | null>(null)

    const setRef = useCallback((element: HTMLElement | null) => {
        elementRef.current = element
        if (element && pendingRef.current && seenKeyRef.current === routeKey && navigationType === 'PUSH') {
            pendingRef.current = false
            element.focus({ preventScroll: true })
        }
    }, [routeKey, navigationType])

    useLayoutEffect(() => {
        const changed = seenKeyRef.current !== routeKey
        seenKeyRef.current = routeKey
        if (navigationType !== 'PUSH') {
            pendingRef.current = false
            return
        }
        if (!changed) return
        pendingRef.current = true

        if (elementRef.current) {
            pendingRef.current = false
            elementRef.current.focus({ preventScroll: true })
        }
    }, [routeKey, navigationType])

    return setRef
}
