import type { Meta, StoryObj } from '@storybook/react-vite'
import { MarkPressed } from 'src/test-utils/MarkPressed'
import { expect, waitFor } from 'storybook/test'
import type { ComponentProps, ReactNode } from 'react'
import { useState } from 'react'

import { StyledBadge } from '../../data-display/badge/StyledBadge'
import { StyledLabel } from '../../inputs/label/StyledLabel'
import { StyledTab } from './StyledTab'
import { StyledTabs } from './StyledTabs'

const meta = {
    title: 'Navigation/Styled Tabs',
    component: StyledTabs,
    tags: [],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Tabs](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=15981-35855) — tab min-height 48px, active and hover indicators 3px.',
            },
        },
    },
    argTypes: {},
    args: {},
} satisfies Meta<typeof StyledTabs>

export default meta

type Story = StoryObj<typeof meta>

export const Tabs: Story = {
    // Pressed cells: momentary 3.83:1 (theme contrast gate, ASMA-9003), not axe's 4.5:1 (4.34:1 default).
    parameters: { a11y: { context: { include: ['body'], exclude: ['[data-pressed]'] } } },
    render: () => <TabsExample />,
}

export const TabLabelVariants: Story = {
    render: () => <TabLabelVariantsExample />,
}

export const Interactive: Story = {
    render: () => <InteractiveTabs />,
}

export const Scrollable: Story = {
    render: () => <ScrollableTabs />,
    play: async ({ canvasElement }) => {
        await waitFor(() => {
            expect(canvasElement.querySelector('[aria-label="scroll tabs right"]')).not.toBeNull()
        })

        const leftButton = canvasElement.querySelector('[aria-label="scroll tabs left"]')
        const rightButton = canvasElement.querySelector('[aria-label="scroll tabs right"]')!

        await expect(leftButton).toBeNull()
        await expect(getComputedStyle(rightButton).display).not.toBe('none')

        const tabList = canvasElement.querySelector<HTMLElement>('[role="tablist"]')!
        tabList.scrollLeft = tabList.scrollWidth
        tabList.dispatchEvent(new Event('scroll'))

        await waitFor(() => {
            expect(canvasElement.querySelector('[aria-label="scroll tabs left"]')).not.toBeNull()
            expect(canvasElement.querySelector('[aria-label="scroll tabs right"]')).toBeNull()
        })
    },
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TAB_COLUMN_NAMES = ['Enabled', 'Hovered', 'Pressed', 'Focused', 'Disabled'] as const
const TAB_ROW_NAMES = ['Not active', 'Active'] as const
// Let the component apply the Figma label size (Medium 18px / Small 16px SemiBold); only keep casing.
const TAB_BASE_CLASS = 'ui:capitalize'

type TabColumnName = (typeof TAB_COLUMN_NAMES)[number]
type AddonType = 'unread-badge' | 'new-label' | 'styled-badge'
type TabsStateTableProps = {
    title: 'Default size' | 'Small size'
    tabSize: 'default' | 'small'
}

// Force each Figma state in the gallery via pseudo-state classes so all states are visually verified.
const COLUMN_TAB_PROPS: Record<TabColumnName, Partial<ComponentProps<typeof StyledTab>>> = {
    Enabled: {},
    Hovered: { className: 'pseudo-hover' },
    // ASMA-9003 (Figma Pressed state 47847:229830): a hovered tab with the `data-pressed` a real press sets.
    Pressed: { className: 'pseudo-hover' },
    Focused: { className: 'pseudo-focus-visible' },
    Disabled: { disabled: true },
}

const TABS_LABEL_EXAMPLES: Array<{ addon?: AddonType }> = [
    {},
    { addon: 'unread-badge' },
    { addon: 'new-label' },
    { addon: 'styled-badge' },
]

type InteractiveTabConfig = { label: string; disabled?: true }

const INTERACTIVE_TABS: InteractiveTabConfig[] = [
    { label: 'Active' },
    { label: 'Not active' },
    { label: 'Not active' },
    { label: 'Not active' },
    { label: 'Disabled', disabled: true },
]

const SCROLLABLE_TAB_LABELS = [
    'Information',
    'People (8)',
    'Notes (12)',
    'Postjournal (23)',
    'Work records (7)',
    'Vacancies (10)',
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildTabAddon(addonType: AddonType, dataTestId: string): ReactNode {
    switch (addonType) {
        case 'new-label':
            return (
                <StyledLabel
                    dataTest={`${dataTestId}-label`}
                    className='ui:text-gama-700 ui:bg-gama-50 ui:border ui:border-solid ui:border-gama-100'
                >
                    NEW
                </StyledLabel>
            )
        case 'styled-badge':
            return (
                <StyledBadge dataTest={`${dataTestId}-badge`} badgeContent={3}>
                    <span className='ui:inline-block ui:w-3' />
                </StyledBadge>
            )
        case 'unread-badge':
            return <div className='ui:h-2 ui:w-2 ui:rounded-full ui:bg-gama-400' />
    }
}

function buildTabLabel(addonType: AddonType | undefined, dataTestId: string): ReactNode {
    if (!addonType) return 'Tab label'

    return (
        <span className='ui:inline-flex ui:items-center ui:gap-2'>
            <span>Tab label</span>
            {buildTabAddon(addonType, dataTestId)}
        </span>
    )
}

// ─── Story components ─────────────────────────────────────────────────────────

const TabsStateTable = ({ title, tabSize }: TabsStateTableProps) => {
    return (
        <table className='ui:w-full ui:table-fixed ui:border-collapse ui:text-delta-600 ui:text-lg'>
            <thead className='ui:bg-delta-10 ui:h-[128px]'>
                <tr>
                    <th className='ui:box-border ui:text-delta-800 ui:text-2xl ui:w-[200px] ui:p-6 ui:border ui:border-solid ui:border-delta-200 ui:text-left'>
                        {title}
                    </th>
                    {TAB_COLUMN_NAMES.map((columnName) => (
                        <th key={columnName} className='ui:box-border ui:w-[160px] ui:p-6 ui:border ui:border-solid ui:border-delta-200'>
                            {columnName}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {TAB_ROW_NAMES.map((rowName) => {
                    const isActiveRow = rowName === 'Active'

                    return (
                        <tr key={rowName} className='ui:h-[128px]'>
                            <th scope='row' className='ui:box-border ui:p-6 ui:border ui:border-solid ui:border-delta-200 ui:text-left'>
                                {rowName}
                            </th>
                            {TAB_COLUMN_NAMES.map((columnName) => (
                                <td
                                    key={`${rowName}-${columnName}`}
                                    className='ui:box-border ui:border ui:border-solid ui:border-delta-200'
                                >
                                    <div className='ui:flex ui:items-center ui:justify-center'>
                                        <MarkPressed selector={columnName === 'Pressed' ? '[role="tab"]' : ':not(*)'}>
                                            <StyledTabs
                                                className='ui:max-w-fit'
                                                value={isActiveRow ? 0 : false}
                                                size={tabSize}
                                            >
                                                <StyledTab
                                                    label='Tab label'
                                                    {...COLUMN_TAB_PROPS[columnName]}
                                                    className={`ui:capitalize ${COLUMN_TAB_PROPS[columnName].className ?? ''}`}
                                                />
                                            </StyledTabs>
                                        </MarkPressed>
                                    </div>
                                </td>
                            ))}
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

const TabsExample = () => (
    <div className='ui:flex ui:flex-col ui:gap-10'>
        <TabsStateTable title='Default size' tabSize='default' />
        <TabsStateTable title='Small size' tabSize='small' />
    </div>
)

const TabLabelVariantsExample = () => (
    <div className='ui:flex ui:flex-row ui:gap-4 ui:overflow-x-auto ui:flex-nowrap'>
        {TABS_LABEL_EXAMPLES.map(({ addon }, index) => (
            <div key={index} className='ui:shrink-0'>
                <StyledTabs value={1}>
                    <StyledTab label={buildTabLabel(addon, `tabs-example-${index}-first`)} className={TAB_BASE_CLASS} />
                    <StyledTab
                        label={buildTabLabel(addon, `tabs-example-${index}-second`)}
                        className={TAB_BASE_CLASS}
                    />
                </StyledTabs>
            </div>
        ))}
    </div>
)

const InteractiveTabs = () => {
    const [value, setValue] = useState<number | false>(0)

    return (
        <StyledTabs value={value} onChange={(_, newValue) => setValue(newValue as number)} className='ui:max-w-fit'>
            {INTERACTIVE_TABS.map(({ label, disabled }, index) => (
                <StyledTab key={index} label={label} disabled={disabled} className={TAB_BASE_CLASS} />
            ))}
        </StyledTabs>
    )
}

const ScrollableTabs = () => {
    const [value, setValue] = useState<number | false>(0)

    return (
        <StyledTabs
            value={value}
            onChange={(_, newValue) => setValue(newValue as number)}
            variant='scrollable'
            scrollButtons='auto'
            className='ui:max-w-[600px]'
        >
            {SCROLLABLE_TAB_LABELS.map((label, index) => (
                <StyledTab key={index} label={label} className={TAB_BASE_CLASS} />
            ))}
        </StyledTabs>
    )
}

const DisabledTabWithReasonExample = (): JSX.Element => {
    const [value, setValue] = useState('settings')
    return (
        <StyledTabs value={value} onChange={(_event, next) => setValue(next as string)}>
            <StyledTab value='settings' label='Settings' />
            <StyledTab value='modules' label='Modules' disabled tooltip='Save the template as a draft first, then add modules' />
            <StyledTab value='history' label='History' />
        </StyledTabs>
    )
}

/**
 * A disabled tab stays on the arrow-key path (WAI-ARIA APG tabs; ASMA disabled-states DIS-3) and
 * says why through `tooltip`, on hover and on keyboard focus, as its accessible description
 * (DIS-1, DIS-2). Enter and Space do not select it.
 */
export const DisabledTabWithReason: Story = {
    render: () => <DisabledTabWithReasonExample />,
    play: async ({ canvas, userEvent }) => {
        const [settings, modules] = canvas.getAllByRole('tab')
        const reason = 'Save the template as a draft first, then add modules'

        await expect(modules).toHaveAttribute('aria-disabled', 'true')
        await expect(modules).not.toBeDisabled()
        await expect(modules).toHaveAccessibleDescription(reason)

        settings!.focus()
        await userEvent.keyboard('{ArrowRight}')
        await expect(modules).toHaveFocus()
        await waitFor(async () => expect(document.querySelector('[role="tooltip"]')).toHaveTextContent(reason))

        await userEvent.keyboard('{Enter}')
        await expect(modules).toHaveAttribute('aria-selected', 'false')
        await expect(settings).toHaveAttribute('aria-selected', 'true')
    },
}
