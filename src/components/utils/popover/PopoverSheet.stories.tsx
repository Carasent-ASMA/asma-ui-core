import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { StyledInputField } from 'src/components/inputs/input-field'
import { StyledSelectAutocomplete } from 'src/components/inputs/select-autocomplete/StyledSelectAutocomplete'
import { StyledDatePicker } from 'src/datetime/components/date-picker'
import { FilterIcon } from 'src/components/icons/filter-icon/FilterIcon'
import { InfoOutlineIcon } from 'src/components/icons/info-outline-icon/InfoOutlineIcon'
import { PopoverSheet } from './PopoverSheet'
import { PopoverGallery } from './story/PopoverGallery'
import { PopoverCases } from './story/PopoverCases'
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
} from './story/popoverStoryFixtures'

const meta = {
    title: 'Utils/Popover Sheet',
    component: PopoverSheet,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component: [
                    'Figma: [Popover](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=44531-233781)',
                    '· Spec: [ASMA-8183](https://carasent.atlassian.net/browse/ASMA-8183)',
                    '',
                    'The Design System popover: an anchored surface with an optional title, a close control',
                    'and two optional footer rows. One implementation, two variants chosen by **content**,',
                    'not by breakpoint.',
                    '',
                    '- **info** — read-only. A plain container referenced by `aria-describedby`; focus moves',
                    '  to the container on open and `Tab` leaves and closes it.',
                    '- **action** — interactive, `role="dialog"`, focus trapped, focus moves to the first',
                    '  control. Covers the **Filter** pattern (every change applies immediately, `Nullstill`',
                    '  clears) and the **Actions** pattern (a list of buttons; activation closes the surface',
                    '  via the `close()` render-prop argument).',
                    '',
                    'Deliberately **no `role="menu"` and no arrow-key navigation** — menu semantics cannot',
                    'coexist with the dialog model Filter uses, so everything inside is reached with `Tab`.',
                    'Deliberately **no arrow/anchor pointer** either: the surface is edge-aligned at an 8px',
                    'offset and proximity carries the relationship.',
                    '',
                    '**Sizing** — min-width 240px, max-width 448px (info & action), max-height 60vh',
                    'with the body scrolling while the title and footers stay put. Below 744px the surface',
                    'takes `100vw - 32px` and an info popover is pinned below its trigger.',
                    '',
                    '**Footer rows** come straight from Figma. The *Reset filter* row is `space-between`:',
                    '`viewResultsAction` on the left (the live match count, which closes the surface — the',
                    'filter already applied) and `resetAction` on the right. The *Actions* row',
                    '(`footerActions`) is one right-aligned outlined button. Each of those slots, like',
                    '`children`, may be a render-prop receiving `close()`.',
                    '',
                    '**Where to look first** — `AllCases` gives every case its own trigger to open and operate;',
                    '`Gallery` shows the same anatomies side by side, statically, for visual comparison.',
                    '',
                    '**The consumer owns**: the trigger element (spread `triggerProps`, wire `ref`), the',
                    'filter state, the `aria-live` region announcing the new result count, and a 300ms',
                    "debounce on text filtering. Below 744px `variant='action'` renders as a",
                    '**Bottom Sheet** (ASMA-8184) with the same props — see *Utils / Styled Bottom Sheet*.',
                ].join('\n'),
            },
        },
    },
} satisfies Meta<typeof PopoverSheet>

export default meta
type Story = StoryObj<typeof PopoverSheet>

/**
 * Opens the surface so the story renders what it is actually about. This is what puts the open
 * popover in front of the axe run (the `storybook` vitest project) and in the VRT baseline — the
 * closed trigger alone would exercise neither.
 */
const openFrom = (triggerName: string | RegExp) =>
    async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
        const trigger = await within(canvasElement).findByRole('button', { name: triggerName })
        await userEvent.click(trigger)
        await waitFor(async () => {
            await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        })
    }

/*
 * Action triggers below are `contained` rather than the more natural `outlined`.
 * `StyledButton`'s `aria-expanded='true'` state paints `gama-500` text on a `gama-50` fill, which is
 * 4.05:1 (default) / 4.23:1 (fretex) / 4.22:1 (jade) — under the 4.5:1 WCAG 1.4.3 AA floor — for the
 * `outlined`, `text` and `textGray` variants alike. That is a pre-existing defect in the shared
 * button tokens, not in this component, and fixing it is a fleet-wide design-token change (every
 * menu/select/filter trigger) that needs its own ticket. `contained` clears the bar at 4.62:1.
 */

/**
 * Every anatomy the Figma component can produce, side by side — the reference matrix of its three
 * boolean properties (Title, Reset filter, Actions) plus both widths and the scrolling case.
 * Static on purpose; use `AllCases` to open and operate them.
 */
export const Gallery: Story = {
    parameters: { layout: 'fullscreen' },
    render: () => <PopoverGallery />,
}

/**
 * One real popover per case, each with its own trigger — anatomy, both variants, the Filter and
 * Actions patterns, a long title, the 240px floor and 60vh scrolling. Open them in turn to check
 * keyboard, focus return, Escape and outside press; pressing another trigger dismisses the current
 * surface, which is the "only one open at a time" rule doing its job.
 */
export const AllCases: Story = {
    parameters: { layout: 'fullscreen' },
    render: () => <PopoverCases />,
}

const InfoExample = ({ withTitle }: { withTitle: boolean }): JSX.Element => (
    <PopoverSheet
        dataTest='info-popover'
        title={withTitle ? 'Løpenummer' : undefined}
        renderTrigger={({ ref, triggerProps }) => (
            <StyledButton
                dataTest='info-popover-trigger'
                refLink={ref}
                type='button'
                variant='textGray'
                // The name says what opens, not what the glyph looks like.
                aria-label='Om løpenummer'
                startIcon={<InfoOutlineIcon aria-hidden focusable='false' />}
                {...triggerProps}
            />
        )}
    >
        Løpenummeret tildeles automatisk når søknaden registreres, og kan ikke endres i ettertid. Det er unikt per
        virksomhet og brukes som referanse i all korrespondanse.
    </PopoverSheet>
)

/** Read-only explanation anchored to an inline ⓘ — the most common use. */
export const InfoWithTitle: Story = {
    render: () => <InfoExample withTitle />,
    play: openFrom('Om løpenummer'),
}

/** Short explanations do not need a heading; the close control is still required. */
export const InfoWithoutTitle: Story = {
    render: () => <InfoExample withTitle={false} />,
    play: openFrom('Om løpenummer'),
}

const FilterExample = (): JSX.Element => {
    const [filter, setFilter] = useState<FilterState>(EMPTY_FILTER)
    const activeCount = countActive(filter)
    const matchCount = matchCountFor(activeCount)

    return (
        <div className='ui:flex ui:flex-col ui:items-start ui:gap-4'>
            <PopoverSheet
                dataTest='filter-popover'
                variant='action'
                title='Small set of controls'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton
                        dataTest='filter-popover-trigger'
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
                    <StyledButton dataTest='filter-popover-view' type='button' variant='text' onClick={close}>
                        {`Vis resultater (${matchCount})`}
                    </StyledButton>
                )}
                resetAction={
                    <StyledButton
                        dataTest='filter-popover-reset'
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
            {/* The list behind the popover owns the announcement — applying a filter changes the
                result set, and without this nothing confirms it to a screen reader user. */}
            <p aria-live='polite' className='ui:m-0 ui:text-base ui:leading-6 ui:text-delta-700'>
                {`${matchCount} søknader`}
            </p>
        </div>
    )
}

/**
 * Filter pattern: every change applies immediately to the list behind — there is no apply step.
 * `Nullstill` clears every criterion, and the trigger label carries the active count so the state
 * is readable without opening the popover.
 */
export const ActionFilter: Story = {
    render: () => <FilterExample />,
    play: openFrom('Filter'),
}

const CHIP_ROLE_OPTIONS = [
    'Administrator',
    'Therapist',
    'Case manager',
    'External consultant with a long role name',
    'Nursing staff',
    'Without role',
]

/**
 * Chip multi-select filter: field pinned at 416px so the surface opens at max width and chips wrap
 * instead of growing the popover. Baseline for the Role-filter regression.
 */
const ChipSelectFilterExample = (): JSX.Element => {
    const [roles, setRoles] = useState<string[]>([
        'Administrator',
        'Therapist',
        'External consultant with a long role name',
    ])

    return (
        <PopoverSheet
            dataTest='chip-select-filter-popover'
            variant='action'
            title='Filter'
            renderTrigger={({ ref, triggerProps }) => (
                <StyledButton
                    dataTest='chip-select-filter-popover-trigger'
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
                    dataTest='chip-select-filter-popover-reset'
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
                <p className='ui:m-0 ui:mb-1 ui:text-sm ui:font-semibold ui:leading-5 ui:text-delta-800'>Role</p>
                <StyledSelectAutocomplete<string, true, false, false>
                    dataTest='chip-select-filter-popover-select'
                    multiple
                    options={CHIP_ROLE_OPTIONS}
                    value={roles}
                    onChange={(_, value) => {
                        setRoles(value)
                    }}
                    getOptionLabel={(option) => option}
                    renderInput={(params) => (
                        <StyledInputField
                            {...params}
                            dataTest='chip-select-filter-popover-input'
                            label=''
                            placeholder='Type for search'
                        />
                    )}
                />
            </div>
        </PopoverSheet>
    )
}

export const ActionChipSelectFilter: Story = {
    render: () => <ChipSelectFilterExample />,
    play: openFrom(/^Filter/),
}

const ActionsExample = (): JSX.Element => {
    const [lastAction, setLastAction] = useState<string>()

    return (
        <div className='ui:flex ui:flex-col ui:items-start ui:gap-4'>
            <PopoverSheet
                dataTest='actions-popover'
                variant='action'
                ariaLabel='Handlinger for søknaden'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton
                        dataTest='actions-popover-trigger'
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
                            dataTest={`action-${action}`}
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
            <p className='ui:m-0 ui:text-base ui:leading-6 ui:text-delta-700'>{lastAction ?? 'Ingen handling valgt'}</p>
        </div>
    )
}

/**
 * Actions pattern: a plain list of buttons, reached with `Tab`. Activating one applies it and
 * closes the surface through the `close()` argument of the children render-prop. No `role="menu"`,
 * so arrow keys deliberately do nothing.
 */
export const ActionsList: Story = {
    render: () => <ActionsExample />,
    play: openFrom('Handlinger'),
}

const ScrollingExample = (): JSX.Element => (
    <PopoverSheet
        dataTest='scrolling-popover'
        variant='action'
        title='Content taller than 60vh'
        renderTrigger={({ ref, triggerProps }) => (
            <StyledButton
                dataTest='scrolling-popover-trigger'
                refLink={ref}
                type='button'
                variant='contained'
                {...triggerProps}
            >
                Tall filter
            </StyledButton>
        )}
        viewResultsAction={
            <StyledButton dataTest='scrolling-popover-view' type='button' variant='text'>
                Vis resultater (12)
            </StyledButton>
        }
        resetAction={
            <StyledButton dataTest='scrolling-popover-reset' type='button' variant='text'>
                Nullstill
            </StyledButton>
        }
        footerActions={
            <StyledButton dataTest='scrolling-popover-action' type='button' variant='outlined'>
                Action
            </StyledButton>
        }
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
    </PopoverSheet>
)

/** The body scrolls past 60vh while the title, the close control and both footer rows stay put. */
export const LongContentScrolls: Story = {
    render: () => <ScrollingExample />,
    play: openFrom('Tall filter'),
}

/** A 17px classic scrollbar — the widest Windows draws; the 15px of Chromium and macOS "Always" is narrower. */
const CLASSIC_SCROLLBAR_WIDTH = 17

const ClassicScrollbarExample = (): JSX.Element => {
    // Filled, as a used filter is: an empty field draws its `label` as a low-contrast placeholder.
    const [from, setFrom] = useState<Date | undefined>(new Date(2026, 9, 1))
    const [to, setTo] = useState<Date | undefined>(new Date(2026, 9, 31))

    return (
        <>
            {/* Overlay scrollbars (macOS default, headless Chromium) take no layout width and hide the
                edge case, so this one popover is forced onto a classic, width-taking bar — the one
                Windows and macOS "Always show scroll bars" draw. Scoped to this story's surface. */}
            <style>{`
                [data-test='classic-scrollbar-popover'] ::-webkit-scrollbar { width: ${CLASSIC_SCROLLBAR_WIDTH}px; }
                [data-test='classic-scrollbar-popover'] ::-webkit-scrollbar-thumb { background: #7a899e; }
            `}</style>
            <PopoverSheet
                dataTest='classic-scrollbar-popover'
                variant='action'
                title='Filter'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton
                        dataTest='classic-scrollbar-popover-trigger'
                        refLink={ref}
                        type='button'
                        variant='contained'
                        startIcon={<FilterIcon />}
                        {...triggerProps}
                    >
                        Dated filter
                    </StyledButton>
                )}
                resetAction={
                    <StyledButton dataTest='classic-scrollbar-popover-reset' type='button' variant='text'>
                        Nullstill
                    </StyledButton>
                }
            >
                {/* The consumers' From / To layout: two pickers that wrap when they do not fit. `label`, not
                    `title`: the picker's `title` names its input only through a `title` attribute
                    (axe `label-title-only`), a separate, pre-existing date-picker issue. Same 156px input. */}
                <div className='ui:flex ui:w-full ui:flex-wrap ui:gap-4'>
                    <StyledDatePicker
                        dataTest='classic-scrollbar-from'
                        mode='single'
                        label='Fra'
                        selected={from}
                        onSelect={setFrom}
                        onInputChange={setFrom}
                        dateFormat='dd/MM/yyyy'
                    />
                    <StyledDatePicker
                        dataTest='classic-scrollbar-to'
                        mode='single'
                        label='Til'
                        selected={to}
                        onSelect={setTo}
                        onInputChange={setTo}
                        dateFormat='dd/MM/yyyy'
                    />
                </div>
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
            </PopoverSheet>
        </>
    )
}

/**
 * A scrolling Filter body with a **classic** scrollbar (Windows, macOS "Always show"). As Figma draws it
 * ("Windows scroll"), the bar sits at the right edge of the body, below the title row, and takes its width
 * from the content: the body keeps 16px padding on both sides and the title and Close stay put.
 */
export const ClassicScrollbarSitsAtBodyEdge: Story = {
    render: () => <ClassicScrollbarExample />,
    play: async (context) => {
        await openFrom('Dated filter')(context)
        const surface = document.querySelector<HTMLElement>("[data-test='classic-scrollbar-popover']")
        const body = surface?.querySelector<HTMLElement>('.ui\\:overflow-y-auto')
        const close = document.querySelector<HTMLElement>("[data-testid='classic-scrollbar-popover-close']")
        if (!surface || !body || !close) throw new Error('popover body or close not rendered')

        await waitFor(async () => {
            await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
        })
        await expect(getComputedStyle(body).paddingRight).toBe('16px')
        await expect(body.getBoundingClientRect().right).toBe(surface.getBoundingClientRect().right)
        await expect(body.getBoundingClientRect().top).toBeGreaterThanOrEqual(close.getBoundingClientRect().bottom)
    },
}

const UntitledScrollingExample = (): JSX.Element => (
    <>
        <style>{`
            [data-test='untitled-scrolling-popover'] ::-webkit-scrollbar { width: ${CLASSIC_SCROLLBAR_WIDTH}px; }
            [data-test='untitled-scrolling-popover'] ::-webkit-scrollbar-thumb { background: #7a899e; }
        `}</style>
        <PopoverSheet
            dataTest='untitled-scrolling-popover'
            variant='action'
            ariaLabel='Filter uten tittel'
            renderTrigger={({ ref, triggerProps }) => (
                <StyledButton
                    dataTest='untitled-scrolling-popover-trigger'
                    refLink={ref}
                    type='button'
                    variant='contained'
                    startIcon={<FilterIcon />}
                    {...triggerProps}
                >
                    Untitled tall filter
                </StyledButton>
            )}
            resetAction={
                <StyledButton dataTest='untitled-scrolling-popover-reset' type='button' variant='text'>
                    Nullstill
                </StyledButton>
            }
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
        </PopoverSheet>
    </>
)

/**
 * An untitled popover whose body scrolls. The Close takes its own 48px column beside the body (Figma's
 * "Info close"), so the body's scrollbar runs at the body's right edge, left of that column, and never
 * sits under the Close.
 */
export const UntitledScrollingBodyStaysBesideClose: Story = {
    render: () => <UntitledScrollingExample />,
    play: async (context) => {
        await openFrom('Untitled tall filter')(context)
        const surface = document.querySelector<HTMLElement>("[data-test='untitled-scrolling-popover']")
        const body = surface?.querySelector<HTMLElement>('.ui\\:overflow-y-auto')
        const close = document.querySelector<HTMLElement>("[data-testid='untitled-scrolling-popover-close']")
        if (!surface || !body || !close) throw new Error('popover body or close not rendered')

        await waitFor(async () => {
            await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
        })
        await expect(body.getBoundingClientRect().top).toBe(surface.getBoundingClientRect().top)
        await expect(surface.getBoundingClientRect().right - body.getBoundingClientRect().right).toBe(48)
        await expect(close.getBoundingClientRect().left).toBeGreaterThanOrEqual(body.getBoundingClientRect().right)
    },
}

/** An untitled body that does not scroll keeps its text beside the Close, as Figma's untitled Info popover. */
export const UntitledShortBodyStaysBesideClose: Story = {
    render: () => <InfoExample withTitle={false} />,
    play: async (context) => {
        await openFrom('Om løpenummer')(context)
        const surface = document.querySelector<HTMLElement>("[data-test='info-popover']")
        const body = surface?.querySelector<HTMLElement>('.ui\\:overflow-y-auto')
        if (!surface || !body) throw new Error('popover body not rendered')

        await expect(body.scrollHeight).toBeLessThanOrEqual(body.clientHeight)
        await expect(body.getBoundingClientRect().top).toBe(surface.getBoundingClientRect().top)
        await expect(getComputedStyle(body).paddingRight).toBe('16px')
        await expect(surface.getBoundingClientRect().right - body.getBoundingClientRect().right).toBe(48)
    },
}

/** Opening a second popover closes the first — the outside press that opens B dismisses A. */
export const OnlyOneOpenAtATime: Story = {
    render: () => (
        <div className='ui:flex ui:w-[900px] ui:justify-between'>
            <PopoverSheet
                dataTest='first-popover'
                title='Første'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton dataTest='first-popover-trigger' refLink={ref} type='button' {...triggerProps}>
                        Første
                    </StyledButton>
                )}
            >
                Åpne den andre — denne lukkes.
            </PopoverSheet>
            <PopoverSheet
                dataTest='second-popover'
                title='Andre'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton dataTest='second-popover-trigger' refLink={ref} type='button' {...triggerProps}>
                        Andre
                    </StyledButton>
                )}
            >
                Bare én popover er åpen om gangen.
            </PopoverSheet>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        const first = await canvas.findByRole('button', { name: 'Første' })
        const second = await canvas.findByRole('button', { name: 'Andre' })

        await userEvent.click(first)
        await expect(first).toHaveAttribute('aria-expanded', 'true')

        // The press that opens the second is an outside press for the first, which dismisses it.
        await userEvent.click(second)
        await waitFor(async () => {
            await expect(first).toHaveAttribute('aria-expanded', 'false')
        })
        await expect(second).toHaveAttribute('aria-expanded', 'true')
    },
}
