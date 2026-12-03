/**
 * Move focus to the page's primary `<h1>` without scrolling, used when an opened table row or target
 * is absent on Back so keyboard focus lands predictably and never breaks restored scroll (`ASMA-8971`,
 * RESTORE-5). A heading is not focusable by itself; it receives `tabIndex=-1` only if absent and removes
 * it on blur so the heading never becomes a Tab stop.
 */
export function focusPageHeading(root: ParentNode = document): HTMLElement | null {
    const heading = root.querySelector<HTMLElement>('h1')
    if (!heading || heading.closest('[hidden], [aria-hidden="true"], [inert]')) return null

    if (!heading.hasAttribute('tabindex')) {
        heading.tabIndex = -1
        heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true })
    }
    heading.focus({ focusVisible: true, preventScroll: true })
    return (heading.ownerDocument ?? document).activeElement === heading ? heading : null
}
