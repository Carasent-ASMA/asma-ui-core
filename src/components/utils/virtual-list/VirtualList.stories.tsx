import type { Meta } from '@storybook/react-vite'
import { VirtualList } from './VirtualList'

const meta = {
    title: 'Utils/Virtual List',
    component: VirtualList,
    tags: ['autodocs'],
    argTypes: {},
    args: {},
} satisfies Meta<typeof VirtualList>

export default meta

const items = Array.from({ length: 1000 }, (_, i) => `Row ${i + 1}`)

export const FixedSize = (): JSX.Element => {
    return (
        <VirtualList
            items={items}
            itemSize={40}
            height={300}
            className='ui:border ui:border-solid ui:border-[#e0e0e0]'
            renderItem={(item) => <div className='ui:flex ui:h-10 ui:items-center ui:border-b ui:border-[#eee] ui:px-3'>{item}</div>}
        />
    )
}

export const VariableSize = (): JSX.Element => {
    return (
        <VirtualList
            items={items}
            itemSize={(index) => (index === 0 ? 32 : 48)}
            height={300}
            className='ui:border ui:border-solid ui:border-[#e0e0e0]'
            renderItem={(item, index) => (
                <div className={`ui:flex ui:items-center ui:border-b ui:border-[#eee] ui:px-3 ${index === 0 ? 'ui:h-8 ui:font-medium' : 'ui:h-12'}`}>
                    {index === 0 ? 'Header row (32px)' : item}
                </div>
            )}
        />
    )
}

export const MeasuredRows = (): JSX.Element => {
    return (
        <VirtualList
            items={items}
            itemSize={60}
            measureRows
            height={300}
            className='ui:border ui:border-solid ui:border-[#e0e0e0]'
            renderItem={(item, index) => (
                <div className='ui:border-b ui:border-[#eee] ui:px-3 ui:py-2'>
                    <div>{item}</div>
                    {index % 3 === 0 && <div className='ui:text-[12px] ui:text-[#757575]'>Extra line making this row taller</div>}
                </div>
            )}
        />
    )
}
