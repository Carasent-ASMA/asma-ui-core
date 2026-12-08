import type { Meta, StoryObj } from '@storybook/react-vite'
import { MarkPressed } from 'src/test-utils/MarkPressed'
import { fn } from 'storybook/test'
import { expect } from 'storybook/test'

import { StyledChip } from './StyledChip'
import { StyledInteractiveChip } from '../interactive-chip'
import { DotsVerticalIcon, ChevronDownIcon } from '../../icons'

const meta: Meta = {
    title: 'DataDisplay/Chip',
    component: StyledChip,
    tags: [],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [_BASE_Tag / Chips Tags](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=13248-31089) — medium h=32, radius=25, gap=4.',
            },
        },
    },
    args: { dataTest: 'chip', label: 'Default label', variant: 'filled' },
    argTypes: {
        disabled: { control: 'boolean' },
        readOnly: { control: 'boolean' },
        variant: {
            control: 'radio',
            options: ['filled', 'outlined'],
        },
    },
} satisfies Meta<typeof StyledChip>

export default meta

const LONG_WRAPPING_LABEL =
    'Show/hide transition: ~300–400 ms slide and fade, matching the recommended duration for a partially persistent header.'

// Mirrors the ASMA-8787 chips-view consumer override: let the label block-wrap at desktop width.
const DESKTOP_WRAP_LABEL_CLASSES = 'ui:block ui:whitespace-normal ui:break-words ui:overflow-visible'
const DESKTOP_WRAP_CHIP_CLASSES = 'ui:h-full ui:min-h-[32px] ui:w-[200px]'

const COLUMN_NAMES = ['Enabled', 'Hovered', 'Pressed', 'Focused', 'Read only']
const ROW_NAMES = ['Standard', 'User tag', 'Group tag', 'Checkbox', 'Radio']

type ChipStateProps = Partial<React.ComponentProps<typeof StyledChip>> & {
    'data-focus'?: string
    'data-hovered'?: string
    checked?: boolean
}

const COLUMN_CHIP_PROPS: Record<string, ChipStateProps> = {
    Hovered: { 'data-hovered': '' },
    // ASMA-9003 (Figma Pressed state 47847:229830): a hovered, clickable chip with the `data-pressed` a real press
    // sets — a tag presses when it is clickable (`onClick`), its Clear button stays its own control.
    Pressed: { 'data-hovered': '', onClick: fn() },
    Focused: { 'data-focus': '' },
    'Read only': {
        readOnly: true,
    },
}

interface CellChipsConfig {
    chips: ChipStateProps[]
}

interface RowConfig extends ChipStateProps {
    type?: 'checkbox' | 'radio'
    cells?: Record<string, CellChipsConfig>
}

const Avatar = () => {
    return (
        <div className='ui:min-w-6 ui:min-h-6 ui:w-6 ui:h-6 ui:text-white ui:uppercase ui:rounded-full ui:flex ui:items-center ui:justify-center ui:text-[10px] ui:font-semibold ui:bg-[#FF7B2E]'>
            NN
        </div>
    )
}

const GroupTitle = () => {
    return (
        <>
            <span className='ui:flex ui:h-[16px] ui:items-center ui:rounded ui:bg-delta-700 ui:px-[6px] ui:text-[10px] ui:font-semibold ui:text-white ui:uppercase'>
                Group
            </span>
            <span className='ui:flex ui:w-full ui:min-w-0 ui:items-center ui:justify-center ui:gap-x-1 ui:text-delta-800'>
                <span className='ui:min-w-0 ui:truncate ui:text-sm ui:font-semibold'>Group name</span>
                <span>(0/8)</span>
            </span>
        </>
    )
}

const GroupTagLabel = ({ withChevron = true }: { withChevron?: boolean }) => {
    return (
        <div className='ui:flex ui:w-full ui:items-center ui:gap-1'>
            {withChevron ? (
                <span className='ui:flex ui:items-center ui:text-delta-700'>
                    <ChevronDownIcon width={24} height={24} />
                </span>
            ) : null}
            <GroupTitle />
        </div>
    )
}

const CELL_CHIPS_CONFIG: Record<string, RowConfig> = {
    Standard: {
        label: 'Category',
        onDelete: fn(),
        cells: {
            Enabled: {
                chips: [
                    {},
                    {
                        label: (
                            <div className='ui:flex ui:items-center ui:gap-1 ui:text-sm ui:text-delta-800'>
                                <span>Category</span>
                                <DotsVerticalIcon width={20} height={20} className='ui:text-delta-700' />
                            </div>
                        ),
                        onDelete: undefined,
                    },
                ],
            },
            'Read only': {
                chips: [
                    {},
                    {},
                    {
                        disabled: true,
                    },
                ],
            },
        },
    },

    'User tag': {
        avatar: <Avatar />,
        label: (
            <span className='ui:flex ui:items-center ui:gap-x-1 ui:text-delta-800'>
                <span className='ui:truncate ui:text-sm'>First Name Surname</span>
                <span className='ui:text-xs'>• 12612</span>
            </span>
        ),
        onDelete: fn(),
    },

    'Group tag': {
        label: <GroupTagLabel />,
        onDelete: fn(),
        cells: {
            'Read only': {
                chips: [
                    {
                        label: <GroupTagLabel withChevron={false} />,
                    },
                ],
            },
        },
    },

    Checkbox: {
        label: 'Quick filter',
        type: 'checkbox',
        cells: {
            Enabled: {
                chips: [{ checked: false }, { checked: true }],
            },
            Hovered: {
                chips: [{ checked: false }, { checked: true }],
            },
            Pressed: {
                chips: [{ checked: false }, { checked: true }],
            },
            Focused: {
                chips: [{ checked: false }, { checked: true }],
            },
            'Read only': {
                chips: [{ checked: false }, { checked: true }],
            },
        },
    },

    Radio: {
        label: 'Single option',
        type: 'radio',
        cells: {
            Enabled: {
                chips: [{ checked: false }, { checked: true }],
            },
            Hovered: {
                chips: [{ checked: false }, { checked: true }],
            },
            Pressed: {
                chips: [{ checked: false }, { checked: true }],
            },
            Focused: {
                chips: [{ checked: false }, { checked: true }],
            },
            'Read only': {
                chips: [{ checked: false }, { checked: true }],
            },
        },
    },
}

const ChipStateTable = () => {
    return (
        <table className='ui:w-full ui:table-fixed ui:border-collapse ui:text-delta-600'>
            <thead className='ui:bg-delta-10 ui:h-[138px]'>
                <tr>
                    <th className='ui:box-border ui:text-delta-800 ui:text-2xl ui:w-[200px] ui:p-6 ui:border ui:border-solid ui:border-delta-200 ui:text-left'>
                        Tag / Chip
                    </th>
                    {COLUMN_NAMES.map((columnName) => (
                        <th
                            key={columnName}
                            className='ui:box-border ui:w-[280px] ui:font-semibold ui:text-lg ui:p-6 ui:border ui:border-solid ui:border-delta-200'
                        >
                            {columnName}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {ROW_NAMES.map((rowName) => (
                    <tr key={rowName} className='ui:h-[138px]'>
                        <th
                            scope='row'
                            className='ui:box-border ui:p-6 ui:font-semibold ui:text-lg ui:border ui:border-solid ui:border-delta-200 ui:text-left'
                        >
                            {rowName}
                        </th>
                        {COLUMN_NAMES.map((columnName) => {
                            const rowConfig = CELL_CHIPS_CONFIG[rowName]
                            const cellConfig = rowConfig?.cells?.[columnName]
                            const chipsToRender = cellConfig ? cellConfig.chips : [{}]

                            const isInteractiveRow = Boolean(rowConfig?.type)

                            return (
                                <td
                                    key={`${rowName}-${columnName}`}
                                    className='ui:box-border ui:border ui:border-solid ui:border-delta-200'
                                >
                                    <MarkPressed selector={columnName === 'Pressed' ? '[data-chip][role]' : ':not(*)'}>
                                        <div
                                            className={`ui:flex ui:items-center ui:justify-center ${isInteractiveRow ? 'ui:flex-col ui:gap-6' : 'ui:gap-2'}`}
                                        >
                                            {chipsToRender.map((chipVariant, index) =>
                                                isInteractiveRow ? (
                                                    <StyledInteractiveChip
                                                        key={index}
                                                        dataTest={`chip-table-${rowName}-${columnName}-${index}`}
                                                        {...rowConfig}
                                                        {...COLUMN_CHIP_PROPS[columnName]}
                                                        {...chipVariant}
                                                    />
                                                ) : (
                                                    <StyledChip
                                                        key={index}
                                                        dataTest={`chip-table-${rowName}-${columnName}-${index}`}
                                                        {...rowConfig}
                                                        {...COLUMN_CHIP_PROPS[columnName]}
                                                        {...chipVariant}
                                                    />
                                                ),
                                            )}
                                        </div>
                                    </MarkPressed>
                                </td>
                            )
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

export const Chip = () => {
    return <ChipStateTable />
}

// axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
Chip.parameters = { a11y: { test: 'todo' } }

/**
 * ASMA-9001. The delete affordance's first-line alignment is proven on the non-interactive chip,
 * whose plain root may legally contain a focusable `<button>`; an interactive chip root
 * (`role="checkbox"`) may not (nested-interactive). A consumer-forced label wrap at desktop width
 * keeps the delete button on the first line.
 */
export const DesktopWrappedLabelWithDelete: StoryObj = {
    render: () => (
        <div style={{ width: 200 }}>
            <StyledChip
                dataTest='desktop-wrapped-chip-delete'
                label={LONG_WRAPPING_LABEL}
                className={DESKTOP_WRAP_CHIP_CLASSES}
                classes={{ label: DESKTOP_WRAP_LABEL_CLASSES }}
                onDelete={fn()}
            />
        </div>
    ),
}

export const FigmaPaddingMedium: StoryObj = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => (
        <StyledChip
            dataTest='figma-chip-padding'
            avatar={<Avatar />}
            label='First Name Surname'
            onDelete={fn()}
        />
    ),
    play: async ({ canvasElement }) => {
        const chip = canvasElement.querySelector('[data-testid="figma-chip-padding"]')
        await expect(chip).toBeTruthy()
        const style = getComputedStyle(chip as HTMLElement)
        await expect(style.padding).toBe('4px')
        await expect(style.borderRadius).toBe('25px')
        await expect(style.height).toBe('32px')
    },
}

