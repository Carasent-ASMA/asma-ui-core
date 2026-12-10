import { ChevronDownIcon } from 'src/table/shared-components/ChevronDownIcon'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { SHOW_FULL_TEXT_ID, type CellContext, type ColumnDef } from 'src/table/types'

export function generateShowFullTextColumn<TData>(
    isFixed: boolean,
    rowHeight?: number,
    locale?: 'en' | 'no',
): ColumnDef<TData, unknown> {
    return {
        id: SHOW_FULL_TEXT_ID,
        minSize: 38,
        maxSize: 38,
        size: 38,
        enableHiding: false,
        enableSorting: false,
        header: () => null,
        cell: (info: CellContext<TData, unknown>) => {
            return <ShowFullTextCell info={info} locale={locale} rowHeight={rowHeight} />
        },
        fixedLeft: isFixed,
    }
}

function ShowFullTextCell<TData>({
    info,
    locale,
    rowHeight,
}: {
    info: CellContext<TData, unknown>
    locale?: 'en' | 'no'
    rowHeight?: number
}) {
    const canRenderSubRows = info.row.getCanExpand()
    const isExpanded = info.row.isExpanded()

    return (
        <div className='ui:flex ui:w-full ui:items-center ui:justify-center' style={{ height: rowHeight ?? 'auto' }}>
            <StyledButton
                dataTest='expand-text-button'
                // Consumer picker tests (editor, qnreditor, storage) still query the legacy `data-test` hook.
                data-test='expand-text-button'
                // Icon-only: without this the button has no accessible name at all
                // (axe `button-name`, ASMA-8143).
                aria-label={
                    locale === 'no'
                        ? isExpanded
                            ? `Skjul full tekst for rad ${info.row.index + 1}`
                            : `Vis full tekst for rad ${info.row.index + 1}`
                        : isExpanded
                          ? `Collapse full text for row ${info.row.index + 1}`
                          : `Show full text for row ${info.row.index + 1}`
                }
                size='small'
                variant='textGray'
                onClick={(event) => {
                    event.stopPropagation()
                    if (canRenderSubRows) info.row.getToggleExpandedHandler()()
                    info.row.toggleExpand()
                }}
                onMouseDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                }}
                onMouseUp={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                }}
                startIcon={
                    <ChevronDownIcon
                        className='ui:block ui:size-5 ui:shrink-0'
                        width={20}
                        height={20}
                        style={{
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transformBox: 'fill-box',
                            transformOrigin: 'center',
                            transitionProperty: 'transform',
                            transitionDuration: '500ms',
                            transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                            cursor: 'pointer',
                        }}
                    />
                }
            />
        </div>
    )
}
