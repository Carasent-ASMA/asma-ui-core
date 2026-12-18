import { createContext, useContext } from 'react'
import type { UiCoreLocale } from 'src/helpers/uiCoreLocale'

export interface DynamicToolbarLayoutContextValue {
    containerWidth: number
    filterIconOnly: boolean
    trailingIconOnly: boolean
    locale?: UiCoreLocale
}

export const DynamicToolbarLayoutContext = createContext<DynamicToolbarLayoutContextValue>({
    containerWidth: 0,
    filterIconOnly: false,
    trailingIconOnly: false,
})

export function useDynamicToolbarLayout(): DynamicToolbarLayoutContextValue {
    return useContext(DynamicToolbarLayoutContext)
}
