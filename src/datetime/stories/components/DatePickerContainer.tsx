import type { ReactNode } from 'react'

export const DatePickerContainer: React.FC<{ title: string; node: ReactNode }> = ({ title, node }) => {
    return (
        <div className='ui:border-delta-200 ui:rounded-md ui:border ui:px-5 ui:pt-4 ui:pb-6'>
            <h2 className='ui:text-delta-800 ui:font-semibold'>{title}</h2>
            {node}
        </div>
    )
}
