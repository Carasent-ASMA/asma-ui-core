import { afterEach, describe, it } from 'vitest'
import { expect, page, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { PathfinderCard, type PathfinderCardItem } from './PathfinderCard'
import styles from './Pathfinder.module.scss'

/**
 * ASMA-8427 — collapsed, the card shows one line beside an absolutely positioned chevron. A value
 * wider than the card used to be clipped mid-glyph *under* the chevron (no ellipsis, no boundary).
 * Now the content reserves the chevron's width and items may shrink, so the value's own `truncate`
 * ellipsizes — the shape `CareReceiverBarMapper`'s name item uses.
 *
 * Asserted on measured geometry: whether text slides under the chevron is a layout fact, and only a
 * real browser resolves it.
 */

const LONG_NAME = 'Eugene - You are not the user. Do not make me think about this name'

const nameItems: PathfinderCardItem[] = [
    {
        id: 'name',
        order: 1,
        render: () => (
            <span className='ui:relative ui:inline-flex ui:max-w-full ui:min-w-0 ui:items-center ui:gap-1'>
                <span data-test='pathfinder-name' className='ui:min-w-0 ui:truncate ui:text-lg ui:font-semibold'>
                    {LONG_NAME}
                </span>
            </span>
        ),
    },
]

const mountCollapsed = (width: number) =>
    mount(
        <div style={{ width }}>
            <PathfinderCard items={nameItems} expanded={false} onToggleExpanded={() => undefined} />
        </div>,
    )

/** Resolves once the card has measured itself and rendered the item. */
const findName = async (): Promise<HTMLElement> => {
    let name: HTMLElement | null = null
    await waitFor(() => {
        name = document.querySelector<HTMLElement>('[data-test="pathfinder-name"]')
        if (!name) throw new Error('card content not rendered yet')
    })

    return name!
}

describe('PathfinderCard — collapsed truncation', () => {
    afterEach(cleanup)

    it('ellipsizes an over-long value instead of clipping it', async () => {
        mountCollapsed(360)

        const name = await findName()

        await waitFor(() => {
            // Constrained → the text is wider than its box, so the ellipsis has something to shorten.
            if (name.scrollWidth <= name.clientWidth) throw new Error('name is not constrained yet')
        })
        await expect(getComputedStyle(name).textOverflow).toBe('ellipsis')
    })

    it('stops the value 8px before the chevron instead of running underneath it', async () => {
        mountCollapsed(360)

        const name = await findName()
        const nameRow = name.parentElement!

        await waitFor(() => {
            if (nameRow.getBoundingClientRect().width === 0) throw new Error('name is not laid out yet')
        })

        const card = document.querySelector<HTMLElement>('[role="button"]')!
        const chevron = card.querySelector<SVGElement>('svg')!

        // A 1px tolerance for sub-pixel rounding.
        await expect(nameRow.getBoundingClientRect().right).toBeLessThanOrEqual(
            chevron.getBoundingClientRect().left - 8 + 1,
        )
    })
})

describe('PathfinderCard — collapsed packing', () => {
    afterEach(cleanup)

    const fixedItems: PathfinderCardItem[] = [1, 2, 3].map((order) => ({
        id: `item-${order}`,
        order,
        render: () => <span data-test='packed-item' style={{ display: 'inline-block', width: 100 }} />,
    }))

    const countVisiblePackedItems = async (): Promise<number> => {
        let shown = 0
        await waitFor(() => {
            shown = [...document.querySelectorAll('[data-test="packed-item"]')].filter(
                (item) => !item.closest('[aria-hidden]'),
            ).length
            if (shown === 0) throw new Error('card content not rendered yet')
        })
        return shown
    }

    it('reserves the chevron once, so items that fit stay visible', async () => {
        // 404 − 24 (left) − 48 (right) = 332. At the mobile gap (16px), 3 × 100 + 2 × 16 fits exactly.
        await page.viewport(390, 700)
        try {
            mount(
                <div style={{ width: 404 }}>
                    <PathfinderCard items={fixedItems} expanded={false} onToggleExpanded={() => undefined} />
                </div>,
            )

            await expect(await countVisiblePackedItems()).toBe(3)
        } finally {
            await page.viewport(1280, 720)
        }
    })

    it('packs using the measured column gap on desktop', async () => {
        // 422 − 72 reserved = 350. Three items need 364 with a 32px gap but 332 with 16px.
        mount(
            <div style={{ width: 422 }}>
                <PathfinderCard items={fixedItems} expanded={false} onToggleExpanded={() => undefined} />
            </div>,
        )

        await expect(await countVisiblePackedItems()).toBe(2)
    })

    it('reads column gap from the measure row, not row gap', async () => {
        // 422 − 72 = 350. Three items need 364 with a 32px column gap but 308 with a 4px row gap.
        mount(
            <div style={{ width: 422 }}>
                <PathfinderCard items={fixedItems} expanded={false} onToggleExpanded={() => undefined} />
            </div>,
        )

        await expect(await countVisiblePackedItems()).toBe(2)
    })
})

describe('PathfinderCard — expanded width', () => {
    afterEach(cleanup)

    it('keeps a value longer than the card inside it, so it can wrap', async () => {
        const wrappingName: PathfinderCardItem[] = [
            {
                id: 'name',
                order: 1,
                render: () => (
                    <span data-test='pathfinder-name' className='ui:text-lg ui:font-semibold ui:whitespace-normal'>
                        {LONG_NAME}
                    </span>
                ),
            },
        ]
        mount(
            <div style={{ width: 360 }}>
                <PathfinderCard items={wrappingName} expanded onToggleExpanded={() => undefined} />
            </div>,
        )

        const name = await findName()
        const card = document.querySelector<HTMLElement>('[role="button"]')!

        await waitFor(() => {
            // Wrapped onto more than one line rather than laid out as one 800px line.
            if (name.getBoundingClientRect().height < 40) throw new Error('name has not wrapped yet')
        })
        await expect(name.getBoundingClientRect().right).toBeLessThanOrEqual(card.getBoundingClientRect().right)
    })
})

describe('PathfinderCard — collapsed stacked items', () => {
    afterEach(cleanup)

    it('keeps the second stacked item at the line start instead of stretching it', async () => {
        const stacked: PathfinderCardItem[] = [
            nameItems[0]!,
            {
                id: 'process-id',
                order: 2,
                // The directory's process ID centres its content inside its own box.
                render: () => (
                    <div className='ui:flex ui:justify-center'>
                        <span data-test='process-id'>Løpenummer: 12637</span>
                    </div>
                ),
            },
        ]
        mount(
            <div style={{ width: 343 }}>
                <PathfinderCard items={stacked} expanded={false} onToggleExpanded={() => undefined} />
            </div>,
        )

        const name = await findName()
        const processId = [...document.querySelectorAll<HTMLElement>('[data-test="process-id"]')].find(
            (el) => !el.closest('[aria-hidden]'),
        )!

        await waitFor(() => {
            if (processId.getBoundingClientRect().width === 0) throw new Error('not laid out yet')
        })
        // A 1px tolerance for sub-pixel rounding.
        await expect(Math.abs(processId.getBoundingClientRect().left - name.getBoundingClientRect().left)).toBeLessThanOrEqual(1)
    })
})

describe('PathfinderCard — desktop gap beats stale ui-core CSS', () => {
    afterEach(cleanup)

    const gapItems: PathfinderCardItem[] = [
        { id: 'a', order: 1, render: () => <span style={{ display: 'inline-block', width: 40 }}>A</span> },
        { id: 'b', order: 2, render: () => <span style={{ display: 'inline-block', width: 40 }}>B</span> },
    ]

    const injectStaleOneRemGap = () => {
        const tag = document.createElement('style')
        tag.setAttribute('data-test', 'stale-pathfinder-gap')
        tag.textContent = `
.${styles['compactItems']} { column-gap: 1rem; }
.${styles['expandedItems']} { column-gap: 1rem; }
.${styles['measureRow']} { column-gap: 1rem; }
`
        document.head.appendChild(tag)
    }

    const findVisibleCompactRow = (): HTMLElement => {
        const row = [...document.querySelectorAll<HTMLElement>(`.${styles['compactItems']}`)].find(
            (el) => !el.closest('[aria-hidden]'),
        )
        if (!row) throw new Error('compact row not rendered yet')
        return row
    }

    const findMeasureRow = (): HTMLElement => {
        const row = document.querySelector<HTMLElement>(`[aria-hidden] .${styles['measureRow']}`)
        if (!row) throw new Error('measure row not rendered yet')
        return row
    }

    it('keeps a 32px column gap at desktop when a later 1rem override loads', async () => {
        mount(
            <div style={{ width: 900 }}>
                <PathfinderCard items={gapItems} expanded={false} onToggleExpanded={() => undefined} />
            </div>,
        )

        await waitFor(() => {
            findVisibleCompactRow()
            findMeasureRow()
        })

        injectStaleOneRemGap()

        await waitFor(() => {
            const compactGap = parseFloat(getComputedStyle(findVisibleCompactRow()).columnGap)
            const measureGap = parseFloat(getComputedStyle(findMeasureRow()).columnGap)
            if (compactGap !== 32 || measureGap !== 32) {
                throw new Error(`expected 32px gaps, got compact=${compactGap} measure=${measureGap}`)
            }
        })
    })

    it('keeps a 16px column gap below 744px when a later 1rem override loads', async () => {
        await page.viewport(390, 700)
        try {
            mount(
                <div style={{ width: 360 }}>
                    <PathfinderCard items={gapItems} expanded={false} onToggleExpanded={() => undefined} />
                </div>,
            )

            await waitFor(() => {
                findVisibleCompactRow()
            })

            injectStaleOneRemGap()

            await waitFor(() => {
                const compactGap = parseFloat(getComputedStyle(findVisibleCompactRow()).columnGap)
                if (compactGap !== 16) throw new Error(`expected 16px compact gap, got ${compactGap}`)
            })
        } finally {
            await page.viewport(1280, 720)
        }
    })
})
