import type { Table } from '@tanstack/react-table'
import { StyledPopover as Popover, type PopoverOrigin } from 'src/components/utils/popover'
import { StyledMenuList as MenuList } from 'src/components/navigation/menu'
import { useMemo, useCallback, useId } from 'react'
import { useKeyboardSelectMenu } from 'src/table/hooks/useToggleMenuVisibility.hook'
import { ChevronDownIcon } from 'src/table/shared-components/ChevronDownIcon'
import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { StyledSelectItem } from 'src/components/inputs/select'

const rowCountOptions = [5, 10, 20, 50, 100]

export function TableRowCountSelect<TData>({
    table,
    locale,
}: {
    locale: 'en' | 'no'
    table: Table<TData>
}): JSX.Element {
    const pageSize = table.getState().pagination.pageSize
    const isNo = locale === 'no'
    const listboxId = useId()

    const popoverOrigin = useMemo<{ anchorOrigin: PopoverOrigin; transformOrigin: PopoverOrigin }>(
        () => ({
            anchorOrigin: { vertical: -5, horizontal: 'center' },
            transformOrigin: { vertical: 'bottom', horizontal: 'center' },
        }),
        [],
    )

    const amountOfRowsOptions = useMemo(() => {
        const optionsSet = new Set([...rowCountOptions, pageSize])

        return Array.from(optionsSet).sort((a, b) => a - b)
    }, [pageSize])

    const rowsLabel = (size: number): string => `${size} ${isNo ? 'rader' : 'rows'}`
    // The options are sorted, so the last one has the most digits and the longest label ("100 rows").
    const widestLabel = rowsLabel(amountOfRowsOptions.at(-1) ?? pageSize)

    const handleRowsChange = useCallback(
        (size: number) => {
            table.setPageSize(size)
        },
        [table],
    )
    const selectedIndex = amountOfRowsOptions.indexOf(pageSize)
    const { anchorEl, open, handleClose, handleOpen, triggerRef, activeIndex, handleKeyDown } = useKeyboardSelectMenu({
        optionCount: amountOfRowsOptions.length,
        selectedIndex,
        onSelect: (index) => handleRowsChange(amountOfRowsOptions[index]!),
        focusTableOnShiftTab: true,
    })

    return (
        <>
            <StyledButton
                dataTest={'table-rows-count-button'}
                // CRM page-size tests still query the legacy `data-test` hook.
                data-test='table-rows-count-button'
                variant={'outlined'}
                size={'large'}
                refLink={triggerRef}
                onClick={handleOpen}
                onKeyDown={handleKeyDown}
                role='combobox'
                aria-haspopup='listbox'
                aria-controls={open ? listboxId : undefined}
                aria-expanded={open}
                aria-activedescendant={activeIndex === null ? undefined : `${listboxId}-option-${activeIndex}`}
                aria-label={rowsLabel(pageSize)}
                endIcon={
                    <ChevronDownIcon
                        className={`${open ? 'ui:flip-180' : 'ui:rotate-0'} ui:transition-transform ui:duration-300`}
                        height={24}
                        width={24}
                    />
                }
            >
                {/* ASMA-9590: the trigger always keeps the room of its longest option, so its width does not change
                    with the choice ("5 rows" was 16px narrower than "100 rows"). The menu copies that width, so
                    every option fits it, in every table. An invisible CSS layer holds the room, so the button's
                    text stays the chosen label. */}
                <span
                    data-widest-label={widestLabel}
                    className='ui:inline-grid ui:text-left ui:after:invisible ui:after:col-start-1 ui:after:row-start-1 ui:after:whitespace-nowrap ui:after:content-[attr(data-widest-label)]'
                >
                    <span className='ui:col-start-1 ui:row-start-1 ui:whitespace-nowrap'>{rowsLabel(pageSize)}</span>
                </span>
            </StyledButton>

            <Popover
                open={open}
                anchorEl={anchorEl}
                tabIntoContent={false}
                slotProps={{
                    paper: {
                        className: 'ui:border ui:border-solid ui:border-delta-200',
                        sx: {
                            // Exactly the trigger's width; the trigger reserves room for the longest option.
                            width: anchorEl ? anchorEl.clientWidth : undefined,
                            maxHeight: 288,
                            overflowY: 'auto',
                        },
                    },
                }}
                onClose={handleClose}
                anchorOrigin={popoverOrigin.anchorOrigin}
                transformOrigin={popoverOrigin.transformOrigin}
            >
                <MenuList id={listboxId} role='listbox'>
                    {amountOfRowsOptions.map((size, index) => (
                        <StyledSelectItem
                            key={size}
                            id={`${listboxId}-option-${index}`}
                            active={index === activeIndex}
                            onClick={(e) => {
                                e.stopPropagation()
                                e.preventDefault()

                                handleRowsChange(size)
                                handleClose()
                            }}
                            selected={pageSize === size}
                        >
                            <span className={'ui:text-delta-700 ui:text-base ui:font-normal ui:whitespace-nowrap'}>
                                {rowsLabel(size)}
                            </span>
                        </StyledSelectItem>
                    ))}
                </MenuList>
            </Popover>
        </>
    )
}