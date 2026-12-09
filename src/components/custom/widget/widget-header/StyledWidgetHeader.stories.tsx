import React from 'react'
//import style from './StyledWidgetHeader.module.scss'
import { StyledWidgetHeader } from './StyledWidgetHeader'
import type { Meta } from '@storybook/react-vite'
import { StyledButton } from 'src/components/inputs/button'
import { CloseIcon } from 'src/components/icons'

const meta = {
    title: 'Widgets/StyledWidgetHeader',
    component: StyledWidgetHeader,
    tags: [],
    argTypes: {},
    args: {
        title: '',
        actions: <></>,
    },
} satisfies Meta<typeof StyledWidgetHeader>

export default meta

export const WidgetHeader = (): JSX.Element => {
    return (
        <StyledWidgetHeader
            title='Widget header example'
            actions={
                <div className='ui:flex ui:w-full ui:flex-wrap ui:justify-between ui:gap-2'>
                    <StyledButton
                        dataTest='clear-selected-button'
                        variant='text'
                        startIcon={<CloseIcon height={24} width={24} className='ui:text-gama-500' />}
                    >
                        3 selected
                    </StyledButton>
                    <StyledButton dataTest='header-button' size='small'>
                        Button
                    </StyledButton>
                </div>
            }
            actionsClassname='ui:w-full'
        />
    )
}
