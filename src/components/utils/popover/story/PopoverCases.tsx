import { useState, type ReactNode } from 'react'

import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { StyledInputField } from 'src/components/inputs/input-field'
import { StyledSelectAutocomplete } from 'src/components/inputs/select-autocomplete/StyledSelectAutocomplete'
import { FilterIcon } from 'src/components/icons/filter-icon/FilterIcon'
import { InfoOutlineIcon } from 'src/components/icons/info-outline-icon/InfoOutlineIcon'
import { PopoverSheet, type PopoverTriggerProps } from '../PopoverSheet'
import {
    ChipGroup,
    countActive,
    EGENRAPPORTERING,
    EMPTY_FILTER,
    KARTLEGGING,
    matchCountFor,
    noop,
    toggleInList,
    type FilterState,
} from './popoverStoryFixtures'

/**
 * One real popover per case, each with its own trigger, so every configuration can be opened and
 * operated on its own. Only one popover is open at a time by design — pressing another trigger is
 * an outside press for the current one — so clicking down the grid steps through the cases.
 */

const Case = ({ label, hint, children }: { label: string; hint: string; children: ReactNode }): JSX.Element => (
    <div className='ui:flex ui:flex-col ui:items-start ui:gap-2'>
        <p className='ui:text-delta-800 ui:m-0 ui:text-base/6 ui:font-semibold'>{label}</p>
        <p className='ui:text-delta-600 ui:m-0 ui:text-sm/5'>{hint}</p>
        <div className='ui:flex ui:items-start ui:pt-1'>{children}</div>
    </div>
)

/** `ref` would be swallowed by React on a function component, so the ref travels under its own name. */
const InfoTrigger = ({
    id,
    name,
    popoverRef,
    triggerProps,
}: {
    id: string
    name: string
    popoverRef: (node: HTMLElement | null) => void
    triggerProps: PopoverTriggerProps
}): JSX.Element => (
    <StyledButton
        dataTest={`${id}-trigger`}
        refLink={popoverRef}
        type='button'
        variant='textGray'
        aria-label={name}
        startIcon={<InfoOutlineIcon aria-hidden focusable='false' />}
        {...triggerProps}
    />
)

/** Filter pattern with live state — the only case that needs to remember anything. */
const FilterCase = (): JSX.Element => {
    const [filter, setFilter] = useState<FilterState>(EMPTY_FILTER)
    const activeCount = countActive(filter)
    const matchCount = matchCountFor(activeCount)

    return (
        <PopoverSheet
            dataTest='case-filter'
            variant='action'
            title='Small set of controls'
            renderTrigger={({ ref, triggerProps }) => (
                <StyledButton
                    dataTest='case-filter-trigger'
                    refLink={ref}
                    type='button'
                    variant='contained'
                    startIcon={<FilterIcon />}
                    {...triggerProps}
                >
                    {activeCount > 0 ? `Filter (${activeCount})` : 'Filter'}
                </StyledButton>
            )}
            viewResultsAction={({ close }) => (
                <StyledButton dataTest='case-filter-view' type='button' variant='text' onClick={close}>
                    {`Vis resultater (${matchCount})`}
                </StyledButton>
            )}
            resetAction={
                <StyledButton
                    dataTest='case-filter-reset'
                    type='button'
                    variant='text'
                    disabled={activeCount === 0}
                    onClick={() => {
                        setFilter(EMPTY_FILTER)
                    }}
                >
                    Nullstill
                </StyledButton>
            }
        >
            <ChipGroup
                heading='Kartlegging før oppstart'
                options={KARTLEGGING}
                type='checkbox'
                isSelected={(option) => filter.kartlegging.includes(option)}
                onToggle={(option) => {
                    setFilter((previous) => ({
                        ...previous,
                        kartlegging: toggleInList(previous.kartlegging, option),
                    }))
                }}
            />
            <ChipGroup
                heading='Daglig egenrapportering under opphold'
                options={EGENRAPPORTERING}
                type='radio'
                isSelected={(option) => filter.egenrapportering === option}
                onToggle={(option) => {
                    setFilter((previous) => ({ ...previous, egenrapportering: option }))
                }}
            />
        </PopoverSheet>
    )
}

/** Actions pattern — activating a command applies it and closes the surface. */
const ActionsCase = (): JSX.Element => {
    const [lastAction, setLastAction] = useState<string>()

    return (
        <div className='ui:flex ui:flex-col ui:items-start ui:gap-2'>
            <PopoverSheet
                dataTest='case-actions'
                variant='action'
                ariaLabel='Handlinger for søknaden'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton
                        dataTest='case-actions-trigger'
                        refLink={ref}
                        type='button'
                        variant='contained'
                        {...triggerProps}
                    >
                        Handlinger
                    </StyledButton>
                )}
            >
                {({ close }) =>
                    ['Arkiver', 'Dupliser', 'Eksporter'].map((action) => (
                        <StyledButton
                            key={action}
                            dataTest={`case-actions-${action}`}
                            type='button'
                            variant='textGray'
                            onClick={() => {
                                setLastAction(action)
                                close()
                            }}
                        >
                            {action}
                        </StyledButton>
                    ))
                }
            </PopoverSheet>
            <p className='ui:text-delta-600 ui:m-0 ui:text-sm/5'>{lastAction ?? 'Ingen handling valgt'}</p>
        </div>
    )
}

const ROLE_OPTIONS = [
    'Administrator',
    'Therapist',
    'Case manager',
    'External consultant with a long role name',
    'Nursing staff',
    'Without role',
]

/**
 * Chip multi-select inside an action filter. The field is pinned to 416px (448 − body padding)
 * so the surface opens at the max width and chips wrap instead of stretching the popover.
 */
const ChipSelectFilterCase = (): JSX.Element => {
    const [roles, setRoles] = useState<string[]>([
        'Administrator',
        'Therapist',
        'External consultant with a long role name',
    ])

    return (
        <PopoverSheet
            dataTest='case-chip-select-filter'
            variant='action'
            title='Filter'
            renderTrigger={({ ref, triggerProps }) => (
                <StyledButton
                    dataTest='case-chip-select-filter-trigger'
                    refLink={ref}
                    type='button'
                    variant='contained'
                    startIcon={<FilterIcon />}
                    {...triggerProps}
                >
                    {roles.length > 0 ? `Filter (${roles.length})` : 'Chip filter'}
                </StyledButton>
            )}
            resetAction={
                <StyledButton
                    dataTest='case-chip-select-filter-reset'
                    type='button'
                    variant='text'
                    disabled={roles.length === 0}
                    onClick={() => {
                        setRoles([])
                    }}
                >
                    Nullstill
                </StyledButton>
            }
        >
            <div className='ui:flex ui:w-[416px] ui:max-w-full ui:flex-col'>
                <p className='ui:text-delta-800 ui:m-0 ui:mb-1 ui:text-sm/5 ui:font-semibold'>Role</p>
                <StyledSelectAutocomplete<string, true, false, false>
                    dataTest='case-chip-select-filter-select'
                    multiple
                    options={ROLE_OPTIONS}
                    value={roles}
                    onChange={(_, value) => {
                        setRoles(value)
                    }}
                    getOptionLabel={(option) => option}
                    renderInput={(params) => (
                        <StyledInputField
                            {...params}
                            dataTest='case-chip-select-filter-input'
                            label=''
                            placeholder='Type for search'
                        />
                    )}
                />
            </div>
        </PopoverSheet>
    )
}

const SimpleActionCase = ({
    id,
    label,
    title,
    ariaLabel,
    withReset,
    withActions,
    children,
}: {
    id: string
    label: string
    title?: string
    ariaLabel?: string
    withReset?: boolean
    withActions?: boolean
    children: ReactNode
}): JSX.Element => (
    <PopoverSheet
        dataTest={id}
        variant='action'
        title={title}
        ariaLabel={ariaLabel}
        renderTrigger={({ ref, triggerProps }) => (
            <StyledButton dataTest={`${id}-trigger`} refLink={ref} type='button' variant='contained' {...triggerProps}>
                {label}
            </StyledButton>
        )}
        viewResultsAction={
            withReset ? (
                <StyledButton dataTest={`${id}-view`} type='button' variant='text'>
                    Vis resultater (12)
                </StyledButton>
            ) : undefined
        }
        resetAction={
            withReset ? (
                <StyledButton dataTest={`${id}-reset`} type='button' variant='text'>
                    Nullstill
                </StyledButton>
            ) : undefined
        }
        footerActions={
            withActions ? (
                <StyledButton dataTest={`${id}-action`} type='button' variant='outlined'>
                    Action
                </StyledButton>
            ) : undefined
        }
    >
        {children}
    </PopoverSheet>
)

const shortGroup = (
    <ChipGroup
        heading='Kartlegging før oppstart'
        options={['Option name', 'Art', 'Plant']}
        type='checkbox'
        isSelected={(option) => option === 'Art'}
        onToggle={noop}
    />
)

export const PopoverCases = (): JSX.Element => (
    <div className='ui:grid ui:grid-cols-1 ui:gap-x-10 ui:gap-y-12 ui:p-6 ui:md:grid-cols-2 ui:xl:grid-cols-3'>
        <Case label='Info · with title' hint='Read-only. Focus lands on the container; Tab leaves and closes.'>
            <PopoverSheet
                dataTest='case-info-title'
                title='Løpenummer'
                renderTrigger={({ ref, triggerProps }) => (
                    <InfoTrigger id='case-info-title' name='Om løpenummer' popoverRef={ref} triggerProps={triggerProps} />
                )}
            >
                Løpenummeret tildeles automatisk når søknaden registreres, og kan ikke endres i ettertid.
            </PopoverSheet>
        </Case>

        <Case label='Info · without title' hint='Short explanations need no heading; close is still required.'>
            <PopoverSheet
                dataTest='case-info-plain'
                renderTrigger={({ ref, triggerProps }) => (
                    <InfoTrigger id='case-info-plain' name='Om feltet' popoverRef={ref} triggerProps={triggerProps} />
                )}
            >
                Show supplementary content or a small set of controls anchored to a trigger, without taking the user
                out of their current task.
            </PopoverSheet>
        </Case>

        <Case label='Info · long title' hint='A title is one line and ellipsises rather than wrapping.'>
            <PopoverSheet
                dataTest='case-info-long-title'
                title='Et svært langt løpenummer som ikke får plass på én linje i det hele tatt'
                renderTrigger={({ ref, triggerProps }) => (
                    <InfoTrigger id='case-info-long-title' name='Om langt løpenummer' popoverRef={ref} triggerProps={triggerProps} />
                )}
            >
                The title row is single-line with an ellipsis, so the surface never grows a second header line.
            </PopoverSheet>
        </Case>

        <Case label='Action · title only' hint='role="dialog", named by its title. No footer rows.'>
            <SimpleActionCase id='case-action-title' label='Title only' title='Small set of controls'>
                {shortGroup}
            </SimpleActionCase>
        </Case>

        <Case label='Action · no title' hint='Without a title the dialog takes its name from ariaLabel.'>
            <SimpleActionCase id='case-action-untitled' label='No title' ariaLabel='Filtrer søknader'>
                {shortGroup}
            </SimpleActionCase>
        </Case>

        <Case label='Action · Reset filter row' hint='space-between: View results left, Nullstill right.'>
            <SimpleActionCase id='case-action-reset' label='Reset row' title='Small set of controls' withReset>
                {shortGroup}
            </SimpleActionCase>
        </Case>

        <Case label='Action · Actions row' hint='One right-aligned outlined button, 12px padding.'>
            <SimpleActionCase id='case-action-actions' label='Actions row' title='Small set of controls' withActions>
                {shortGroup}
            </SimpleActionCase>
        </Case>

        <Case label='Action · both footer rows' hint='Reset filter row above, Actions row below.'>
            <SimpleActionCase
                id='case-action-both'
                label='Both rows'
                title='Small set of controls'
                withReset
                withActions
            >
                {shortGroup}
            </SimpleActionCase>
        </Case>

        <Case label='Action · narrow content' hint='Never narrower than the 240px minimum.'>
            <SimpleActionCase id='case-action-narrow' label='Narrow' title='Kort'>
                Ja
            </SimpleActionCase>
        </Case>

        <Case label='Filter — applies immediately' hint='Live: tick a chip and the count updates. No apply step.'>
            <FilterCase />
        </Case>

        <Case
            label='Action · filter with chip select'
            hint='Pinned field width; chips wrap instead of stretching the popover past 448px.'
        >
            <ChipSelectFilterCase />
        </Case>

        <Case label='Actions — closes on activation' hint='Live: a list of buttons reached with Tab, no arrow keys.'>
            <ActionsCase />
        </Case>

        <Case label='Scrolling · taller than 60vh' hint='Body scrolls while the title and both footers hold.'>
            <SimpleActionCase
                id='case-scrolling'
                label='Tall filter'
                title='Content taller than 60vh'
                withReset
                withActions
            >
                {Array.from({ length: 8 }, (_unused, index) => (
                    <ChipGroup
                        key={index}
                        heading={`Gruppe ${index + 1}`}
                        options={KARTLEGGING}
                        type='checkbox'
                        isSelected={() => false}
                        onToggle={noop}
                    />
                ))}
            </SimpleActionCase>
        </Case>
    </div>
)
