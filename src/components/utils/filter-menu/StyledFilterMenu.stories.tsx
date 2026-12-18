import type { Meta, StoryObj } from '@storybook/react-vite'

import { StyledFilterMenu } from './StyledFilterMenu'
import { useState } from 'react'
import { StyledCheckbox } from '../../inputs/checkbox'
import { StyledFormControlLabel } from '../../miscellaneous/StyledFormControlLabel'
import { StyledFilterButton } from './StyledFilterButton'
import { StyledFilterTitle } from './StyledFilterTitle'
import { StyledBadge } from '../../data-display/badge'
import { StyledDialog } from '../../feedback/dialog'

const meta: Meta<typeof StyledFilterMenu> = {
    title: 'Utils/Styled Filter Menu',
    component: StyledFilterMenu,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Filter button](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=16741-35884) — Outlined button + Menus popover + the filter count badge (gama-500 pill, top-right 4px outside the button).',
            },
        },
    },
    args: {},
}

export default meta

type Story = StoryObj<typeof StyledFilterMenu>

export const Menu: Story = {
    args: { ...meta.args },
    render: () => <FilterMenuExample />,
}

const FilterMenuExample = () => {
    const [mockData, setMockData] = useState([
        {
            key: '1',
            label: 'First item',
            checked: false,
        },
        {
            key: '2',
            label: 'Second item',
            checked: false,
        },
        {
            key: '3',
            label: 'Third item',
            checked: false,
        },
        {
            key: '4',
            label: 'Fourth item',
            checked: false,
        },
    ])
    const activeCount = mockData.reduce((count, obj) => (obj.checked ? count + 1 : count), 0)

    const handleCheckboxChange = (key: string) => {
        const obj = mockData.find((o) => o.key === key)
        if (!obj) return

        setMockData((d) =>
            d.map((item) => ({
                ...item,
                checked: obj.key === item.key ? !item.checked : item.checked,
            })),
        )
    }

    return (
        <div className='ui:flex ui:w-full ui:flex-col ui:items-center ui:gap-8'>
            <StyledFilterMenu
                hideLabel={true}
                activeCount={activeCount}
                dataTest='filter-menu-example'
                popoverContent={
                    (/* { isOpen, onClose } */) => (
                        <div className='ui:flex ui:flex-col ui:gap-2 ui:p-3'>
                            {mockData.map(({ key, label, checked }) => (
                                <div key={key} className={checked ? 'ui:bg-gama-50' : undefined}>
                                    <StyledFormControlLabel
                                        label={label}
                                        control={<StyledCheckbox dataTest='menu-item-checkbox' disableRipple />}
                                        checked={checked}
                                        onChange={() => handleCheckboxChange(key)}
                                    />
                                </div>
                            ))}
                        </div>
                    )
                }
            />

            <StyledFilterMenu
                activeCount={activeCount}
                dataTest='filter-menu-example-2'
                size='small'
                popoverContent={
                    <div className='ui:flex ui:flex-col ui:gap-2 ui:p-3'>
                        {mockData.map(({ key, label, checked }) => (
                            <div key={key} className={checked ? 'bg-primary-50' : undefined}>
                                <StyledFormControlLabel
                                    label={label}
                                    control={<StyledCheckbox dataTest='menu-item-checkbox' disableRipple />}
                                    checked={checked}
                                    onChange={() => handleCheckboxChange(key)}
                                />
                            </div>
                        ))}
                    </div>
                }
            />
        </div>
    )
}

const EXAMPLE_ROWS = [
    { id: 'labelled', caption: 'Labelled', variant: 'outlined' as const, hideLabel: false },
    { id: 'outlined-icon-only', caption: 'Outlined icon-only', variant: 'outlined' as const, hideLabel: true },
    { id: 'text-icon-only', caption: 'Text icon-only', variant: 'text' as const, hideLabel: true },
]

const EXAMPLE_COUNTS = [
    { id: '8', count: 8 },
    { id: '88', count: 88 },
    { id: '99-plus', count: 100 },
]

/** Figma filter count badge examples: 8 / 88 / 99+ × labelled, outlined icon-only and text icon-only. */
export const FigmaExamples: Story = {
    parameters: { layout: 'padded' },
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-6'>
            {EXAMPLE_ROWS.map((row) => (
                <div key={row.id} className='ui:flex ui:items-center ui:gap-6'>
                    <span className='ui:w-32 ui:text-xs ui:text-delta-600'>{row.caption}</span>
                    {EXAMPLE_COUNTS.map((exampleCount) => (
                        <div key={`${row.id}-${exampleCount.id}`} className='ui:flex ui:w-32 ui:items-center'>
                            <StyledFilterMenu
                                dataTest={`figma-${row.id}-${exampleCount.id}`}
                                label='Filter'
                                variant={row.variant}
                                hideLabel={row.hideLabel}
                                activeCount={exampleCount.count}
                                popoverContent={<div className='ui:p-3 ui:text-sm'>Filter options</div>}
                            />
                        </div>
                    ))}
                </div>
            ))}
        </div>
    ),
}

/** Default state: no active filters, so the button has no badge element at all. */
export const ZeroState: Story = {
    parameters: { layout: 'padded' },
    render: () => (
        <div className='ui:flex ui:items-center ui:gap-6'>
            <StyledFilterButton dataTest='zero-labelled' label='Filter' activeCount={0} />
            <StyledFilterButton
                dataTest='zero-outlined-icon-only'
                label='Filter'
                hideLabel
                variant='outlined'
                activeCount={0}
            />
            <StyledFilterButton
                dataTest='zero-text-icon-only'
                label='Filter'
                hideLabel
                variant='text'
                activeCount={0}
            />
        </div>
    ),
}

/** Filter dialog title with the count badge (Figma dialog header v2, 28×20 badge right of the title). */
export const DialogTitleBadge: Story = {
    parameters: { layout: 'fullscreen' },
    render: () => (
        <StyledDialog
            open
            dataTest='filter-dialog'
            onClose={() => undefined}
            onCloseText='Close'
            maxWidth='xs'
            dialogLabel='Søknader'
            dialogTitle={
                <span className='ui:inline-flex ui:items-center ui:gap-2'>
                    Filter
                    <StyledBadge
                        dataTest='dialog-title-filter-count'
                        purpose='filter'
                        badgeContent={12}
                        aria-hidden='true'
                    />
                </span>
            }
        >
            <div className='ui:p-4 ui:text-sm ui:text-delta-700'>Filterinnstillinger</div>
        </StyledDialog>
    ),
}

/** `StyledFilterTitle`: the filter surface title with the trigger's count badge (none at 0, 99+ cap). */
export const FilterTitle: Story = {
    parameters: { layout: 'padded' },
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-4 ui:text-lg ui:font-semibold ui:text-delta-800'>
            <StyledFilterTitle dataTest='title-zero' label='Filter' count={0} />
            <StyledFilterTitle dataTest='title-one' label='Filter' count={1} />
            <StyledFilterTitle dataTest='title-eighty-eight' label='Filtrer' count={88} />
            <StyledFilterTitle dataTest='title-capped' label='Filter' count={120} />
        </div>
    ),
}
