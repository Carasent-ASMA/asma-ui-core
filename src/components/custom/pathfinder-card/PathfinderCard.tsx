import React, {
    type ReactNode,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react'
import { ChevronDownIcon, ChevronUpIcon } from 'src/components/icons'
import { cn } from 'src/helpers'
import styles from './Pathfinder.module.scss'

export interface PathfinderCardItem {
    id: string
    order: number
    /** Optional width hint in pixels, used only before first measurement. */
    estimatedWidth?: number
    render: (ctx: { compact: boolean }) => ReactNode
}

export interface PathfinderCardProps {
    items: PathfinderCardItem[]
    expanded: boolean
    onToggleExpanded: () => void
    leadSlot?: ReactNode
    actionSlot?: ReactNode
    className?: string
    /** Minimum space reserved for the lead slot while collapsed. */
    leadReservePx?: number
    /** Minimum space reserved for the action slot while collapsed. */
    actionReservePx?: number
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function useElementWidth<T extends HTMLElement>() {
    const [node, setNode] = useState<T | null>(null)

    const ref = useCallback((el: T | null) => {
        setNode(el)
    }, [])

    const getSnapshot = useCallback(() => {
        if (!node) return 0
        return Math.floor(node.getBoundingClientRect().width)
    }, [node])

    const subscribe = useCallback(
        (onStoreChange: () => void) => {
            if (!node || typeof ResizeObserver === 'undefined') return () => undefined

            let raf = 0
            const ro = new ResizeObserver(() => {
                cancelAnimationFrame(raf)
                raf = requestAnimationFrame(onStoreChange)
            })

            ro.observe(node)

            return () => {
                cancelAnimationFrame(raf)
                ro.disconnect()
            }
        },
        [node],
    )

    const width = useSyncExternalStore(subscribe, getSnapshot, () => 0)

    return { ref, width }
}

function sortItems(items: PathfinderCardItem[]) {
    return [...items].sort((a, b) => {
        const orderA = a.order ?? 0
        const orderB = b.order ?? 0
        if (orderA !== orderB) return orderA - orderB
        return a.id.localeCompare(b.id)
    })
}

interface Measurements {
    itemWidths: Record<string, number>
    leadWidth: number
    actionWidth: number
}

function useCollapsedMeasurements(params: {
    items: PathfinderCardItem[]
    leadSlot?: ReactNode
    actionSlot?: ReactNode
}) {
    const { items, leadSlot, actionSlot } = params

    const itemRefs = useRef<Record<string, HTMLDivElement | null>>({})
    const leadRef = useRef<HTMLDivElement | null>(null)
    const actionRef = useRef<HTMLDivElement | null>(null)

    const [measurements, setMeasurements] = useState<Measurements>({
        itemWidths: {},
        leadWidth: 0,
        actionWidth: 0,
    })
    const measurementsRef = useRef(measurements)

    useEffect(() => {
        measurementsRef.current = measurements
    }, [measurements])

    const registerItemRef = useCallback((id: string) => {
        return (node: HTMLDivElement | null) => {
            itemRefs.current[id] = node
        }
    }, [])

    useIsomorphicLayoutEffect(() => {
        const nextItemWidths: Record<string, number> = {}

        for (const item of items) {
            const node = itemRefs.current[item.id]
            const width = Math.ceil(node?.getBoundingClientRect().width ?? item.estimatedWidth ?? 0)
            nextItemWidths[item.id] = width
        }

        const nextLeadWidth = leadSlot ? Math.ceil(leadRef.current?.getBoundingClientRect().width ?? 0) : 0
        const nextActionWidth = actionSlot ? Math.ceil(actionRef.current?.getBoundingClientRect().width ?? 0) : 0

        const prev = measurementsRef.current
        const sameItems =
            Object.keys(prev.itemWidths).length === Object.keys(nextItemWidths).length &&
            items.every((item) => prev.itemWidths[item.id] === nextItemWidths[item.id])

        if (!sameItems || prev.leadWidth !== nextLeadWidth || prev.actionWidth !== nextActionWidth) {
            setMeasurements({
                itemWidths: nextItemWidths,
                leadWidth: nextLeadWidth,
                actionWidth: nextActionWidth,
            })
        }
    }, [items, leadSlot, actionSlot])

    return {
        measurements,
        registerItemRef,
        leadRef,
        actionRef,
    }
}

function packCollapsedItems(params: {
    items: PathfinderCardItem[]
    availableWidth: number
    gapPx: number
    itemWidths: Record<string, number>
}) {
    const { items, availableWidth, gapPx, itemWidths } = params

    const visible: PathfinderCardItem[] = []
    let used = 0

    for (const item of sortItems(items)) {
        const itemWidth = Math.max(0, itemWidths[item.id] ?? item.estimatedWidth ?? 0)
        const nextWidth = visible.length === 0 ? itemWidth : used + gapPx + itemWidth

        // Never show a partially cut item in collapsed mode.
        if (nextWidth > availableWidth) break

        visible.push(item)
        used = nextWidth
    }

    return visible
}

function ItemRenderer({ item, compact }: { item: PathfinderCardItem; compact: boolean }) {
    return <>{item.render({ compact })}</>
}

export function PathfinderCard({
    items,
    expanded,
    onToggleExpanded,
    leadSlot,
    actionSlot,
    className,
    leadReservePx = 140,
    actionReservePx = 44,
}: PathfinderCardProps): React.JSX.Element {
    const { ref, width } = useElementWidth<HTMLDivElement>()
    const measureRowRef = useRef<HTMLDivElement | null>(null)
    const [columnGapPx, setColumnGapPx] = useState(16)
    const compact = !expanded

    const sortedItems = useMemo(() => sortItems(items), [items])

    const { measurements, registerItemRef, leadRef, actionRef } = useCollapsedMeasurements({
        items: sortedItems,
        leadSlot,
        actionSlot,
    })

    useIsomorphicLayoutEffect(() => {
        const readGap = () => {
            const el = measureRowRef.current
            if (!el) return
            const parsed = parseFloat(getComputedStyle(el).columnGap)
            if (Number.isFinite(parsed)) setColumnGapPx(parsed)
        }

        readGap()
        window.addEventListener('resize', readGap)
        return () => window.removeEventListener('resize', readGap)
    }, [sortedItems, leadSlot, actionSlot])

    const collapsedVisibleItems = useMemo(() => {
        if (expanded) return sortedItems

        const shellPaddingLeft = 24
        // Shell `p-2` (8) + the compact content's `pr-10` (40), which already clears the chevron.
        const shellPaddingRight = 48
        const reservedLead = leadSlot ? Math.max(leadReservePx, measurements.leadWidth + 12) : 0
        const reservedAction = actionSlot ? Math.max(actionReservePx, measurements.actionWidth) : 0

        const availableWidth = Math.max(0, width - shellPaddingLeft - shellPaddingRight - reservedLead - reservedAction)

        return packCollapsedItems({
            items: sortedItems,
            availableWidth,
            gapPx: columnGapPx,
            itemWidths: measurements.itemWidths,
        })
    }, [
        expanded,
        sortedItems,
        width,
        leadSlot,
        actionSlot,
        leadReservePx,
        actionReservePx,
        measurements,
        columnGapPx,
    ])
    const shouldStackCompactItems = compact && collapsedVisibleItems.length < Math.min(2, sortedItems.length)
    const compactItems = shouldStackCompactItems ? sortedItems.slice(0, 2) : collapsedVisibleItems

    return (
        <div
            ref={ref}
            // ASMA-8220 (TB-14): the root is the whole tap target (`role='button'`, no nested
            // interactive children) and has no pressed state → pressable.
            className={cn(styles['root'], 'asma-pressable', compact ? 'ui:overflow-hidden' : 'ui:overflow-visible', className)}
            aria-expanded={expanded}
            role='button'
            tabIndex={0}
            onClick={onToggleExpanded}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onToggleExpanded()
                }
            }}
        >
            <div className={cn(styles['shell'], compact ? styles['shellCompact'] : styles['shellExpanded'])}>
                {leadSlot ? <div className='ui:shrink-0'>{leadSlot}</div> : null}

                <div className={cn(styles['content'], compact && styles['contentCompact'])}>
                    {compact ? (
                        <div className={cn(styles['compactItems'], shouldStackCompactItems && styles['compactItemsStacked'])}>
                            {compactItems.map((item) => (
                                <div
                                    key={item.id}
                                    // ASMA-8427: a single item wider than the card used to be clipped
                                    // mid-glyph under the chevron. Items may now shrink, so their own
                                    // `truncate` text ellipsizes instead. Stacked items are capped at
                                    // the card's width, not stretched to it, so they stay at the line start.
                                    className={cn(
                                        'ui:min-w-0 ui:whitespace-nowrap',
                                        shouldStackCompactItems ? 'ui:max-w-full' : 'ui:shrink',
                                    )}
                                >
                                    <ItemRenderer item={item} compact={compact} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className={styles['expandedItems']}>
                            {sortedItems.map((item) => (
                                <div
                                    key={item.id}
                                    // ASMA-8427: capped at the card's width, so a value longer than the
                                    // card can wrap or truncate instead of running past its edge.
                                    className='ui:max-w-full ui:min-w-0 ui:shrink-0 ui:whitespace-nowrap'
                                >
                                    <ItemRenderer item={item} compact={compact} />
                                </div>
                            ))}

                            {actionSlot ? (
                                <div className='ui:shrink-0'>
                                    <div ref={actionRef}>{actionSlot}</div>
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>
            </div>

            <div className={styles['chevron']}>
                {expanded ? <ChevronUpIcon className='ui:size-6' /> : <ChevronDownIcon className='ui:size-6' />}
            </div>

            {/* Off-screen measurement copy of the same slots. It is `aria-hidden`, but the lead
                and action slots it duplicates can contain real buttons — so without `inert` those
                duplicates stayed focusable, which is both an axe `aria-hidden-focus` violation and
                a real bug: Tab landed on an invisible second copy of the card's action. `inert`
                (recognised by axe 4.7) removes them from the tab order without touching layout —
                the layer is already `opacity-0 pointer-events-none`. ASMA-8143.
                Spread-and-cast because React 18's JSX types predate the attribute. The value is the
                string `'true'`, not `''` or `true`, because this package's peer range spans both
                majors and they disagree: React 18 warns on a boolean for an attribute it does not
                know, React 19 warns on an empty string for one it does. A non-empty string is the
                one value neither complains about, and any value at all activates `inert`. */}
            <div aria-hidden {...({ inert: 'true' } as Record<string, string>)} className={styles['measureLayer']}>
                <div ref={measureRowRef} className={styles['measureRow']}>
                    {leadSlot ? (
                        <div className='ui:shrink-0'>
                            <div ref={leadRef}>{leadSlot}</div>
                        </div>
                    ) : null}

                    {sortedItems.map((item) => (
                        <div key={item.id} ref={registerItemRef(item.id)} className='ui:shrink-0 ui:whitespace-nowrap'>
                            <ItemRenderer item={item} compact />
                        </div>
                    ))}

                    {actionSlot ? (
                        <div className='ui:shrink-0'>
                            <div ref={actionRef}>{actionSlot}</div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    )
}
