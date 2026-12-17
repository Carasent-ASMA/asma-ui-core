import type { ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { afterEach, describe, it } from 'vitest'
import { expect, page, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTable } from '../StyledTableIndex'

interface Row {
    id: string
    name: string
}

const columns: ColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name', size: 400 }]
const rows: Row[] = Array.from({ length: 60 }, (_, index) => ({
    id: `r-${index + 1}`,
    name: `Row ${index + 1}`,
}))

/**
 * A phone-width page like Notification's SMS templates: a 343px content column with 16px padding,
 * leaving 311px for the table (375px viewport, 32px outer margin).
 */
const TableAtWidth = ({
    width,
    footer,
    stickyFooter,
}: {
    width: number
    footer?: () => ReactNode
    stickyFooter?: boolean
}): JSX.Element => (
    <div style={{ width, margin: '0 auto', padding: 16, boxSizing: 'border-box' }}>
        <StyledTable
            columns={columns}
            data={rows}
            footer={footer}
            locale='no'
            pageSize={50}
            stickyFooter={stickyFooter}
            uniqueKey='table-footer-phone-width'
        />
    </div>
)

const footer = (): HTMLElement => document.querySelector<HTMLElement>('[class*="table-footer--"]')!
const pager = (): HTMLElement => document.querySelector<HTMLElement>('[class*="table-pagination"]')!
const controls = (): HTMLElement[] => [
    document.querySelector<HTMLElement>('[data-testid="table-rows-count-button"]')!,
    document.querySelector<HTMLElement>('[data-testid="current-page-button"]')!,
    document.querySelector<HTMLElement>('[data-testid="prev-page-button"]')!,
    document.querySelector<HTMLElement>('[data-testid="next-page-button"]')!,
]

const waitForPager = async (): Promise<void> => {
    await waitFor(async () => {
        await expect(footer()).not.toBeNull()
        await expect(pager()).not.toBeNull()
        await expect(document.querySelector('[data-testid="table-rows-count-button"]')).not.toBeNull()
        await expect(document.querySelector('[data-testid="current-page-button"]')).not.toBeNull()
    })
}

const expectPagerInsideFooter = async (): Promise<void> => {
    const footerBox = footer().getBoundingClientRect()
    const pagerBox = pager().getBoundingClientRect()
    const buttons = controls()
    const measurements = {
        footer: { left: footerBox.left, right: footerBox.right, width: footerBox.width },
        pager: { left: pagerBox.left, right: pagerBox.right, width: pagerBox.width },
        controls: buttons.map((control) => {
            const box = control.getBoundingClientRect()
            return { left: box.left, right: box.right, text: control.textContent }
        }),
        viewport: { width: window.innerWidth, height: window.innerHeight },
    }

    await expect(pagerBox.left, JSON.stringify(measurements)).toBeGreaterThanOrEqual(footerBox.left)
    await expect(pagerBox.right, JSON.stringify(measurements)).toBeLessThanOrEqual(footerBox.right)
    await expect(pagerBox.left, JSON.stringify(measurements)).toBeGreaterThanOrEqual(0)
    await expect(pagerBox.right, JSON.stringify(measurements)).toBeLessThanOrEqual(window.innerWidth)

    for (const control of buttons) {
        const box = control.getBoundingClientRect()
        const id = control.dataset['testid']
        await expect(box.left, `${id} ${JSON.stringify(measurements)}`).toBeGreaterThanOrEqual(footerBox.left)
        await expect(box.right, `${id} ${JSON.stringify(measurements)}`).toBeLessThanOrEqual(footerBox.right)
        await expect(box.left, `${id} ${JSON.stringify(measurements)}`).toBeGreaterThanOrEqual(0)
        await expect(box.right, `${id} ${JSON.stringify(measurements)}`).toBeLessThanOrEqual(window.innerWidth)
    }
}

afterEach(async () => {
    cleanup()
    localStorage.clear()
    await page.viewport(1280, 720)
})

describe('table pager at phone width (ASMA-9455)', () => {
    it('keeps every pager control inside the footer and viewport at 375px', async () => {
        await page.viewport(375, 812)
        mount(<TableAtWidth width={343} />)
        await waitForPager()

        const footerBox = footer().getBoundingClientRect()
        await expect(footerBox.width).toBe(311)
        await expect(footerBox.left).toBe(32)

        await expectPagerInsideFooter()
        await expect(controls()[0]!.textContent).toBe('50 rader')
        await expect(controls()[1]!.textContent).toContain('Side 1 av 2')
    })

    it('wraps the pager below a wide custom footer node at 375px', async () => {
        await page.viewport(375, 812)
        mount(
            <TableAtWidth
                width={343}
                footer={() => (
                    <span data-test='custom-footer' style={{ whiteSpace: 'nowrap' }}>
                        Selected templates and custom columns
                    </span>
                )}
            />,
        )
        await waitForPager()

        const customFooter = document.querySelector<HTMLElement>('[data-test="custom-footer"]')!
        const footerBox = footer().getBoundingClientRect()
        const customBox = customFooter.getBoundingClientRect()
        await expect(customBox.left).toBeGreaterThanOrEqual(footerBox.left)
        await expect(customBox.right).toBeLessThanOrEqual(footerBox.right)
        await expect(customBox.left).toBeGreaterThanOrEqual(0)
        await expect(customBox.right).toBeLessThanOrEqual(window.innerWidth)
        await expectPagerInsideFooter()
    })

    it('wraps the pager below a wide custom footer node in a sticky footer at a narrow desktop width', async () => {
        await page.viewport(1280, 720)
        mount(
            <TableAtWidth
                width={343}
                stickyFooter
                footer={() => (
                    <span data-test='custom-footer' style={{ whiteSpace: 'nowrap' }}>
                        Selected templates and custom columns
                    </span>
                )}
            />,
        )
        await waitForPager()

        await expect(footer().className).toContain('table-footer--sticky')
        const customFooter = document.querySelector<HTMLElement>('[data-test="custom-footer"]')!
        const footerBox = footer().getBoundingClientRect()
        const customBox = customFooter.getBoundingClientRect()
        await expect(customBox.left).toBeGreaterThanOrEqual(footerBox.left)
        await expect(customBox.right).toBeLessThanOrEqual(footerBox.right)
        await expectPagerInsideFooter()
    })

    it('keeps the desktop pager on one right-aligned row', async () => {
        await page.viewport(1280, 720)
        mount(<TableAtWidth width={900} />)
        await waitForPager()

        const footerBox = footer().getBoundingClientRect()
        const pagerBox = pager().getBoundingClientRect()
        const buttons = controls()
        const firstTop = buttons[0]!.getBoundingClientRect().top

        await expect(pagerBox.width).toBeLessThan(footerBox.width)
        await expect(Math.abs(pagerBox.right - footerBox.right)).toBeLessThanOrEqual(0.5)
        await expect(pagerBox.height).toBeLessThanOrEqual(42)
        for (const button of buttons) {
            await expect(Math.abs(button.getBoundingClientRect().top - firstTop)).toBeLessThanOrEqual(0.5)
        }
        await expectPagerInsideFooter()
    })
})
