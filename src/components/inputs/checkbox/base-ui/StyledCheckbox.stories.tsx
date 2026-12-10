import React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { StyledCheckbox } from './StyledCheckbox'
import { StyledFormControlLabel } from 'src/components/miscellaneous/StyledFormControlLabel'
import { MarkPressed } from 'src/test-utils/MarkPressed'

const meta = {
    title: 'base-ui/Checkbox',
    component: StyledCheckbox,
    tags: ['autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Checkbox](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=15385-19713) — box 18×18, touch 42×42.',
            },
        },
    },
    argTypes: {},
    args: {},
} satisfies Meta<typeof StyledCheckbox>

export default meta
type Story = StoryObj<typeof StyledCheckbox>

export const Checkbox: Story = {
    args: { ...meta.args },
    render: () => <CheckboxTablesExample />,
}

/** Live: controlled checkbox whose state drives the label; clicking toggles it. */
export const Interactive: Story = {
    render: function InteractiveCheckbox() {
        const [checked, setChecked] = React.useState(false)
        return (
            <StyledFormControlLabel
                label={checked ? 'Checked' : 'Unchecked'}
                control={
                    <StyledCheckbox
                        dataTest='checkbox-interactive'
                        checked={checked}
                        onChange={(_, next) => setChecked(next)}
                    />
                }
            />
        )
    },
    play: async ({ canvas, userEvent }) => {
        const box = canvas.getByRole('checkbox')
        await expect(box).not.toBeChecked()
        await userEvent.click(box)
        await expect(box).toBeChecked()
        await userEvent.click(box)
        await expect(box).not.toBeChecked()
        box.focus()
        await userEvent.keyboard('{Enter}')
        await expect(box).toBeChecked()
    },
}

/** Figma Checkbox+Label composite: the label follows the 40px target directly. */
export const CheckboxWithLabel: Story = {
    render: () => (
        <StyledFormControlLabel
            label='Label'
            control={<StyledCheckbox dataTest='checkbox-label-story' defaultChecked />}
        />
    ),
}

const COLUMN_NAMES = ['Enabled', 'Hovered', 'Pressed', 'Focused', 'Error', 'Disabled', 'Read only']
const ROW_NAMES = ['Green', 'Blue', 'Fretex']

const ROW_THEME_BY_NAME: Record<string, 'greenish' | 'default' | 'fretex'> = {
    Green: 'greenish',
    Blue: 'default',
    Fretex: 'fretex',
}

type ColumnProps = Partial<React.ComponentProps<typeof StyledCheckbox>> & {
    'data-focus-visible'?: string
    'data-hovered'?: string
}

const COLUMN_CHECKBOX_PROPS: Record<string, ColumnProps> = {
    Hovered: { 'data-hovered': '' },
    // ASMA-9003 (Figma Pressed state 47847:229830): a hovered checkbox whose wrapper carries the `data-pressed`
    // a real press sets (`MarkPressed` below).
    Pressed: { 'data-hovered': '' },
    Focused: { 'data-focus-visible': '' },
    Error: { error: true },
    Disabled: { disabled: true },
    'Read only': { readOnly: true },
}

type CheckboxTableProps = {
    title: string
    checkboxProps?: Partial<React.ComponentProps<typeof StyledCheckbox>>
}

const CheckboxStateTable = ({ title, checkboxProps }: CheckboxTableProps) => {
    return (
        <table className='ui:w-full ui:table-fixed ui:border-collapse ui:text-delta-600 ui:font-semibold ui:text-lg'>
            <thead className='ui:bg-delta-10 ui:h-[96px]'>
                <tr>
                    <th className='ui:box-border ui:text-delta-800 ui:text-2xl ui:w-[200px] ui:p-6 ui:border ui:border-solid ui:border-delta-200 ui:text-left'>
                        {title}
                    </th>
                    {COLUMN_NAMES.map((columnName) => (
                        <th key={columnName} className='ui:box-border ui:w-[140px] ui:p-6 ui:border ui:border-solid ui:border-delta-200'>
                            {columnName}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {ROW_NAMES.map((rowName) => (
                    <tr key={rowName} className='ui:h-[96px]'>
                        <th scope='row' className='ui:box-border ui:p-6 ui:border ui:border-solid ui:border-delta-200 ui:text-left'>
                            {rowName}
                        </th>
                        {COLUMN_NAMES.map((columnName) => (
                            <td
                                key={`${rowName}-${columnName}`}
                                className='ui:box-border ui:border ui:border-solid ui:border-delta-200'
                            >
                                <div
                                    className='ui:flex ui:items-center ui:justify-center'
                                    data-theme={ROW_THEME_BY_NAME[rowName]}
                                >
                                    {/* The adjacent "Label" span is a visual sample, not an
                                        associated label, so each matrix cell names its own
                                        checkbox (axe `label`, ASMA-8143). */}
                                    <MarkPressed selector={columnName === 'Pressed' ? '[class*="CheckboxWrapper"]' : ':not(*)'}>
                                        <StyledCheckbox
                                            dataTest={`${title}-${rowName}-${columnName}`}
                                            size='small'
                                            aria-label={`${title} ${rowName} ${columnName}`}
                                            {...checkboxProps}
                                            {...COLUMN_CHECKBOX_PROPS[columnName]}
                                        />
                                    </MarkPressed>
                                    <span className='ui:text-sm ui:font-normal ui:text-delta-800'>Label</span>
                                </div>
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

const CheckboxTablesExample = () => {
    return (
        <div className='ui:flex ui:flex-col ui:gap-10'>
            <CheckboxStateTable title='Unchecked' />

            <CheckboxStateTable title='Checked' checkboxProps={{ checked: true }} />

            <CheckboxStateTable title='Indeterminate' checkboxProps={{ indeterminate: true }} />
        </div>
    )
}
