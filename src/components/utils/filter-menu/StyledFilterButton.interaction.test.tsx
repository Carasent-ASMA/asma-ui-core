import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount, tabbableWithin } from 'src/test-utils/renderInteraction'
import { DynamicToolbar } from '../../custom/module/header-layout/DynamicToolbar'
import { DynamicToolbarLayoutContext } from '../../custom/module/header-layout/DynamicToolbarLayoutContext'
import { StyledFilterButton } from './StyledFilterButton'
import { StyledFilterMenu } from './StyledFilterMenu'

const buttonOf = (container: HTMLElement, index = 0): HTMLButtonElement =>
    Array.from(container.querySelectorAll('button'))[index]!
const badgeOf = (container: HTMLElement, dataTest: string): HTMLElement | null =>
    container.querySelector<HTMLElement>(`[data-testid="${dataTest}"]`)
const visualBadgeOf = (badge: HTMLElement): HTMLElement => badge.querySelector<HTMLElement>('span[aria-hidden="true"]')!
const dotOf = (container: HTMLElement): Element | null => container.querySelector('[data-testid$="-dot"]')

const expectNoDotOrCountText = async (container: HTMLElement): Promise<void> => {
    await expect(dotOf(container)).toBeNull()
    await expect(
        Array.from(container.querySelectorAll('button')).some((button) => /\(\d+\)/.test(button.textContent ?? '')),
    ).toBe(false)
}

describe('StyledFilterButton — filter count badge (ASMA-9447)', () => {
    afterEach(cleanup)

    it('renders no badge at all and no aria-label at count 0', async () => {
        const { container } = mount(<StyledFilterButton dataTest='filter' label='Filtrer' activeCount={0} />)
        const button = buttonOf(container)

        await expect(button.textContent).toBe('Filtrer')
        await expect(button).not.toHaveAttribute('aria-label')
        await expect(badgeOf(container, 'filter-count')).toBeNull()
        await expect(container.querySelector('[data-testid*="-count"]')).toBeNull()
        await expectNoDotOrCountText(container)
    })

    it('shows the count in one badge while the visible label stays Filter', async () => {
        const { container } = mount(
            <StyledFilterButton dataTest='filter' label='Filtrer' activeCount={2} locale='no' />,
        )
        const button = buttonOf(container)
        const badge = badgeOf(container, 'filter-count')

        await expect(button.textContent).toBe('Filtrer')
        await expect(button).toHaveAccessibleName('Filtrer, 2 filtre er endret')
        await expect(badge).not.toBeNull()
        await expect(visualBadgeOf(badge!).textContent).toBe('2')
        await expect(container.querySelectorAll('[data-testid="filter-count"]')).toHaveLength(1)
        await expectNoDotOrCountText(container)
    })

    it('renders 99 as 99 and caps 100+ at 99+ while the accessible name keeps the real count', async () => {
        const { container, rerender } = mount(
            <StyledFilterButton dataTest='filter' label='Filter' activeCount={99} locale='en' />,
        )
        await expect(visualBadgeOf(badgeOf(container, 'filter-count')!).textContent).toBe('99')
        await expect(buttonOf(container)).toHaveAccessibleName('Filter, 99 filters changed')

        rerender(<StyledFilterButton dataTest='filter' label='Filter' activeCount={120} locale='en' />)
        await expect(visualBadgeOf(badgeOf(container, 'filter-count')!).textContent).toBe('99+')
        await expect(buttonOf(container)).toHaveAccessibleName('Filter, 120 filters changed')
        await expect(buttonOf(container).textContent).toBe('Filter')
        await expectNoDotOrCountText(container)
    })

    it('names labelled and icon-only buttons in both locales, singular and plural', async () => {
        const { container } = mount(
            <>
                <StyledFilterButton dataTest='en-one' label='Filter' activeCount={1} locale='en' />
                <StyledFilterButton dataTest='en-two' label='Filter' activeCount={2} locale='en' />
                <StyledFilterButton dataTest='en-icon' activeCount={2} locale='en' hideLabel />
                <StyledFilterButton dataTest='no-one' label='Filtrer' activeCount={1} locale='no' />
                <StyledFilterButton dataTest='no-two' label='Filtrer' activeCount={2} locale='no' />
                <StyledFilterButton dataTest='no-icon' activeCount={2} locale='no' hideLabel />
                <StyledFilterButton dataTest='no-zero-icon' label='Filtrer' activeCount={0} locale='no' hideLabel />
            </>,
        )
        const [enOne, enTwo, enIcon, noOne, noTwo, noIcon, noZeroIcon] = Array.from(
            container.querySelectorAll('button'),
        )

        await expect(enOne).toHaveAccessibleName('Filter, 1 filter changed')
        await expect(enTwo).toHaveAccessibleName('Filter, 2 filters changed')
        await expect(enIcon).toHaveAccessibleName('Filter, 2 filters changed')
        await expect(noOne).toHaveAccessibleName('Filtrer, 1 filter er endret')
        await expect(noTwo).toHaveAccessibleName('Filtrer, 2 filtre er endret')
        await expect(noIcon).toHaveAccessibleName('Filter, 2 filtre er endret')
        await expect(noZeroIcon!).toHaveAccessibleName('Filtrer')
        await expect(noZeroIcon!.textContent).toBe('')
    })

    it('uses the DynamicToolbar context locale as fallback and lets the locale prop override it', async () => {
        const { container } = mount(
            <DynamicToolbarLayoutContext.Provider
                value={{ containerWidth: 0, filterIconOnly: false, trailingIconOnly: false, locale: 'no' }}
            >
                <StyledFilterButton dataTest='from-context' label='Filtrer' activeCount={2} />
                <StyledFilterButton dataTest='override' label='Filtrer' activeCount={2} locale='en' />
            </DynamicToolbarLayoutContext.Provider>,
        )
        const [fromContext, override] = Array.from(container.querySelectorAll('button'))

        await expect(fromContext).toHaveAccessibleName('Filtrer, 2 filtre er endret')
        await expect(override).toHaveAccessibleName('Filtrer, 2 filters changed')
    })

    it('wires the DynamicToolbar locale into the filter button accessible name', async () => {
        const { container } = mount(
            <DynamicToolbar
                dataTest='locale-toolbar'
                locale='no'
                title='Consents'
                filter={<StyledFilterButton dataTest='localized-filter' label='Filtrer' activeCount={2} />}
            />,
        )
        await waitFor(() => expect(container.querySelector('[data-testid="locale-toolbar"]')).toHaveAttribute('data-layout', 'inline'))
        await expect(container.querySelector<HTMLButtonElement>('[data-testid="localized-filter"]')).toHaveAccessibleName(
            'Filtrer, 2 filtre er endret',
        )
    })

    it('keeps the badge decoration out of the accessibility tree, the tab order and any live region', async () => {
        const { container } = mount(<StyledFilterButton dataTest='filter' label='Filter' activeCount={2} />)
        const badge = badgeOf(container, 'filter-count')!
        const button = buttonOf(container)

        await expect(badge).toHaveAttribute('aria-hidden', 'true')
        await expect(getComputedStyle(badge).pointerEvents).toBe('none')
        await expect(tabbableWithin(badge)).toHaveLength(0)
        await expect(tabbableWithin(container)).toEqual([button])
        await expect(badge.querySelector('[role="status"]')).toBeNull()
        await expect(container.querySelector('[role="status"]')).toBeNull()
        await expect(container.querySelector('[aria-live]')).toBeNull()
        await expect(button).toHaveAccessibleName('Filter, 2 filters changed')
    })

    it('positions the badge 4px outside the top-right corner with Figma dimensions', async () => {
        const { container } = mount(<StyledFilterButton dataTest='filter' label='Filter' activeCount={8} />)
        const buttonRect = buttonOf(container).getBoundingClientRect()
        const badgeRect = badgeOf(container, 'filter-count')!.getBoundingClientRect()

        await expect(Math.round(badgeRect.top - buttonRect.top)).toBe(-4)
        await expect(Math.round(badgeRect.right - buttonRect.right)).toBe(4)
        await expect(badgeRect.height).toBe(20)
        await expect(badgeRect.width).toBe(20)
    })

    it('falls back to the fixed filter-button-count test id when dataTest is omitted', async () => {
        const { container } = mount(<StyledFilterButton label='Filter' activeCount={3} />)

        await expect(buttonOf(container)).toHaveAttribute('data-testid', 'filter-button')
        await expect(badgeOf(container, 'filter-button-count')).not.toBeNull()
        await expect(container.querySelector('[data-testid="undefined-count"]')).toBeNull()
    })

    it('keeps filterIsActive inert: no dot and no badge without activeCount', async () => {
        const { container, rerender } = mount(<StyledFilterButton dataTest='filter' filterIsActive />)

        await expect(buttonOf(container).textContent).toBe('Filter')
        await expect(badgeOf(container, 'filter-count')).toBeNull()
        await expect(dotOf(container)).toBeNull()
        await expect(container.querySelector('[data-testid="filter-button-active-dot"]')).toBeNull()

        rerender(<StyledFilterButton dataTest='filter' filterIsActive activeCount={0} />)
        await expect(badgeOf(container, 'filter-count')).toBeNull()
        await expectNoDotOrCountText(container)
    })

    it('lets activeCount draw the badge regardless of a disagreeing filterIsActive', async () => {
        const { container } = mount(
            <>
                <StyledFilterButton dataTest='zero' activeCount={0} filterIsActive />
                <StyledFilterButton dataTest='two' activeCount={2} filterIsActive={false} />
            </>,
        )
        const [zero, two] = Array.from(container.querySelectorAll('button'))

        await expect(zero!.textContent).toBe('Filter')
        await expect(two!.textContent).toBe('Filter')
        await expect(zero!).toHaveAccessibleName('Filter')
        await expect(two!).toHaveAccessibleName('Filter, 2 filters changed')
        await expect(badgeOf(container, 'zero-count')).toBeNull()
        await expect(badgeOf(container, 'two-count')).not.toBeNull()
        await expect(container.querySelectorAll('[data-testid$="-count"]')).toHaveLength(1)
        await expectNoDotOrCountText(container)
    })
})

describe('StyledFilterMenu — filter count badge (ASMA-9447)', () => {
    afterEach(cleanup)

    it('shows no badge at count 0 and one badge with the count when filters are active', async () => {
        const { container, rerender } = mount(
            <StyledFilterMenu dataTest='menu' label='Filtrer' activeCount={0} locale='no' popoverContent='Body' />,
        )
        await expect(buttonOf(container).textContent).toBe('Filtrer')
        await expect(buttonOf(container)).not.toHaveAttribute('aria-label')
        await expect(badgeOf(container, 'menu-count')).toBeNull()
        await expectNoDotOrCountText(container)

        rerender(<StyledFilterMenu dataTest='menu' label='Filtrer' activeCount={1} locale='no' popoverContent='Body' />)
        await expect(buttonOf(container).textContent).toBe('Filtrer')
        await expect(buttonOf(container)).toHaveAccessibleName('Filtrer, 1 filter er endret')
        await expect(visualBadgeOf(badgeOf(container, 'menu-count')!).textContent).toBe('1')
        await expect(container.querySelectorAll('[data-testid="menu-count"]')).toHaveLength(1)
        await expectNoDotOrCountText(container)
    })

    it('caps the badge at 99+ and names the real count for labelled and icon-only triggers in both locales', async () => {
        const { container } = mount(
            <>
                <StyledFilterMenu
                    dataTest='labelled'
                    label='Filter'
                    activeCount={100}
                    locale='en'
                    popoverContent='Body'
                />
                <StyledFilterMenu
                    dataTest='icon'
                    label='Filtrer'
                    activeCount={100}
                    locale='no'
                    hideLabel
                    popoverContent='Body'
                />
                <StyledFilterMenu
                    dataTest='icon-zero'
                    label='Filtrer'
                    activeCount={0}
                    locale='no'
                    hideLabel
                    popoverContent='Body'
                />
            </>,
        )
        const [labelled, iconOnly, iconZero] = Array.from(container.querySelectorAll('button'))

        await expect(visualBadgeOf(badgeOf(container, 'labelled-count')!).textContent).toBe('99+')
        await expect(labelled).toHaveAccessibleName('Filter, 100 filters changed')
        await expect(visualBadgeOf(badgeOf(container, 'icon-count')!).textContent).toBe('99+')
        await expect(iconOnly).toHaveAccessibleName('Filtrer, 100 filtre er endret')
        await expect(badgeOf(container, 'icon-zero-count')).toBeNull()
        await expect(iconZero).toHaveAccessibleName('Filtrer')
        await expectNoDotOrCountText(container)
    })

    it('keeps the badge hidden from AT, out of the tab order and live-region-free', async () => {
        const { container } = mount(
            <StyledFilterMenu dataTest='menu' label='Filter' activeCount={4} popoverContent='Body' />,
        )
        const badge = badgeOf(container, 'menu-count')!
        const button = buttonOf(container)

        await expect(badge).toHaveAttribute('aria-hidden', 'true')
        await expect(getComputedStyle(badge).pointerEvents).toBe('none')
        await expect(tabbableWithin(badge)).toHaveLength(0)
        await expect(tabbableWithin(container)).toEqual([button])
        await expect(badge.querySelector('[role="status"]')).toBeNull()
        await expect(container.querySelector('[role="status"]')).toBeNull()
        await expect(container.querySelector('[aria-live]')).toBeNull()
        await expect(button).toHaveAccessibleName('Filter, 4 filters changed')
    })

    it('uses the DynamicToolbar context locale and keeps filterIsActive inert', async () => {
        const { container } = mount(
            <DynamicToolbarLayoutContext.Provider
                value={{ containerWidth: 0, filterIconOnly: false, trailingIconOnly: false, locale: 'no' }}
            >
                <StyledFilterMenu dataTest='menu' label='Filtrer' activeCount={4} popoverContent='Body' />
                <StyledFilterMenu dataTest='inert' label='Filtrer' filterIsActive popoverContent='Body' />
            </DynamicToolbarLayoutContext.Provider>,
        )
        const [withCount, inert] = Array.from(container.querySelectorAll('button'))

        await expect(withCount).toHaveAccessibleName('Filtrer, 4 filtre er endret')
        await expect(inert).toHaveAccessibleName('Filtrer')
        await expect(badgeOf(container, 'inert-count')).toBeNull()
        await expect(dotOf(container)).toBeNull()
        await expectNoDotOrCountText(container)
    })
})
