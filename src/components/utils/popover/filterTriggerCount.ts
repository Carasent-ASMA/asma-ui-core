import { createContext, useContext, useEffect } from 'react'

type ReportFilterTriggerCount = (count: number | undefined) => void

/**
 * `PopoverSheet` hands this to its trigger, so a `StyledFilterButton` trigger can pass its count on to the
 * Bottom Sheet title (ASMA-9698). The sheet then shows the trigger's own number, never a second one.
 */
export const FilterTriggerCountContext = createContext<ReportFilterTriggerCount | undefined>(undefined)

export const useReportFilterTriggerCount = (count: number | undefined): void => {
    const report = useContext(FilterTriggerCountContext)
    useEffect(() => {
        if (!report) return undefined
        report(count)
        return () => {
            report(undefined)
        }
    }, [report, count])
}
