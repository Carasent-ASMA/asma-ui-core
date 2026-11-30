import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { RestorationTable, restoredRow, rowClearsStickyBars } from 'src/test-utils/tableRestorationFixture'

const meta = {
    title: 'Table/Restoration',
    parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const Example = ({ stickyFooter }: { stickyFooter: boolean }): JSX.Element => {
    const [openedRowId, setOpenedRowId] = useState<string | null>(null)
    return <>
        <button onClick={() => setOpenedRowId('row-20')}>Restore participant 21</button>
        <button onClick={() => setOpenedRowId('row-2')}>Restore participant 3</button>
        <RestorationTable stickyFooter={stickyFooter} openedRowId={openedRowId} restoration={{ areaId: 'participants' }} />
    </>
}

const play: Story['play'] = async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    for (const [label, id] of [['Restore participant 21', 'row-20'], ['Restore participant 3', 'row-2']]) {
        await userEvent.click(canvas.getByRole('button', { name: label }))
        const row = restoredRow(canvasElement, id!)
        await expect(row).toHaveFocus()
        await expect(row.tabIndex).toBe(0)
        await waitFor(() => expect(rowClearsStickyBars(row)).toBe(true))
    }
}

export const StickyFooter: Story = { render: () => <Example stickyFooter />, play }
export const InlineFooter: Story = { render: () => <Example stickyFooter={false} />, play }
