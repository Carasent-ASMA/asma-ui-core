import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { StyledButton } from 'src/components/inputs/button/StyledButton'
import { FilterIcon } from 'src/components/icons/filter-icon/FilterIcon'
import { StyledDynamicSelect } from 'src/components/inputs/dynamic-select/StyledDynamicSelect'
import { PopoverSheet } from '../popover/PopoverSheet'
import { ChipGroup, KARTLEGGING, noop } from '../popover/story/popoverStoryFixtures'
import { StyledBottomSheet } from './StyledBottomSheet'
import { BottomSheetCases } from './story/BottomSheetCases'
import { actionList, FilterSheet, SheetDemo, tallContent, UNFILTERED_TOTAL } from './story/BottomSheetDemo'

const meta = {
    title: 'Utils/Styled Bottom Sheet',
    component: StyledBottomSheet,
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component: [
                    'Figma: [Bottom sheet](https://www.figma.com/design/rIndtQfMCi8wQ46CQ2oqsb/DS_draft?node-id=7-10988)',
                    '· Spec: [ASMA-8184](https://carasent.atlassian.net/browse/ASMA-8184)',
                    '',
                    'The mobile (0–743px) form of the **Action popover**: filters and row actions. A modal',
                    'sheet — dimmed scrim, scroll lock, everything behind it `inert`. `PopoverSheet` with',
                    "`variant='action'` renders it automatically below 744px, so most screens never use it",
                    'directly.',
                    '',
                    '- Height fits the content, with no minimum, up to **half the screen**. When the content',
                    '  needs more, the drag handle expands it to **90vh** (drag it up, or `Tab` to it and press',
                    '  `Space` / `Enter`, which toggle the two heights); the body scrolls, header and footer',
                    '  hold. At **max-height 480px** (landscape phone) it is a full-screen dialog.',
                    '- Width 100% up to **640px**, top corners **28px**.',
                    '- **Five equivalent dismiss routes**: close button, *Vis resultater*, scrim, `Esc`, drag',
                    '  down past 30%. None commits or discards — filters apply as the user goes.',
                    '- The drag handle is a 32 × 4 bar; it is a button only when there is a second height.',
                    '  Optional back control (`onBack`) and title icon (`titleIcon`), as in Figma.',
                    '- Focus goes to the sheet on open so the title is announced',
                    '  first, and back to the trigger on close. `Tab` only — no `role="menu"`, no arrow keys.',
                    '- **`resultCount`** gives the standard *Vis resultater (N)* control: debounced ~500ms,',
                    '  `Ingen treff` at zero (still enabled), `9999+` cap, and an in-sheet live region — the',
                    '  list behind is inert, so its own live region cannot announce.',
                    "- **`locale`** sets the language of that label and of the close button's name; pass the",
                    "  app's `i18n.code`. English (*View results*, *No matches*, *Close*) is the default.",
                    "- **`titleCount`** repeats the Filter button's number badge after the title (none at 0, `99+`",
                    '  above 99), hidden from screen readers. `PopoverSheet` takes it from a `StyledFilterButton`',
                    "  trigger, so the sheet always shows the button's own number; the popover form shows none.",
                    '- The title must name the object: `Handlinger — søknad 4417`, not just `Handlinger`.',
                ].join('\n'),
            },
        },
    },
    globals: { viewport: { value: 'iphonex', isRotated: false } },
} satisfies Meta<typeof StyledBottomSheet>

export default meta
type Story = StoryObj<typeof StyledBottomSheet>

const Screen = ({ children }: { children: React.ReactNode }): JSX.Element => (
    <div className='ui:flex ui:min-h-screen ui:flex-col ui:items-start ui:gap-4 ui:p-4'>{children}</div>
)

/** Every case behind its own trigger — open them in turn. */
export const AllCases: Story = {
    render: () => <BottomSheetCases />,
}

/** Filter: every change applies at once; the footer count follows, debounced. */
export const Filter: Story = {
    render: () => (
        <Screen>
            <FilterSheet initiallyOpen />
        </Screen>
    ),
}

/**
 * Filter with changed filters: the title repeats the Filter button's number badge, because the sheet covers
 * the button (ASMA-9698). The badge is `aria-hidden`; the sheet's name stays its title. Nullstill removes both.
 */
export const FilterWithCount: Story = {
    render: () => (
        <Screen>
            <FilterSheet initiallyOpen initialFilter={{ kartlegging: ['Art'], egenrapportering: undefined }} />
        </Screen>
    ),
}

/** A long title wraps instead of being cut, and the badge follows its last word, down to 320px (ASMA-9698). */
export const FilterWithCountLongTitle: Story = {
    render: () => (
        <Screen>
            <FilterSheet
                initiallyOpen
                title='Filtrer søknader om tilrettelegging etter oppstart'
                initialFilter={{ kartlegging: ['Art'], egenrapportering: undefined }}
            />
        </Screen>
    ),
}

type RoleOption = { value: string; label: string }
const ROLE_OPTIONS: RoleOption[] = [
    'Initial function assessment',
    'Goal attainment after the stay',
    'Activities of daily living',
    'Follow-up after discharge',
    'Sleep and recovery',
    'Practical needs at home',
    'Physical function and mobility',
    'Quality of life before rehabilitation',
].map((label) => ({ value: label, label }))

const RoleSelect = (): JSX.Element => {
    const [role, setRole] = useState<RoleOption | null>(ROLE_OPTIONS[3] ?? null)
    return <StyledDynamicSelect<RoleOption> dataTest='sheet-role' title='Role' options={ROLE_OPTIONS} value={role} onChange={setRole} />
}

/**
 * A searchable select (6+ options) inside a filter sheet. On a phone it opens its full-screen picker
 * above the sheet; closing the picker returns to the sheet (ASMA-8468 REQ-020).
 */
export const WithSearchableSelect: Story = {
    render: () => (
        <Screen>
            <SheetDemo dataTest='select-sheet' label='Filter' title='Filtrer søknader' resultCount={12} initiallyOpen>
                <RoleSelect />
            </SheetDemo>
        </Screen>
    ),
}

/** Actions: the title echoes the row, because a sheet detaches from its trigger. */
export const Actions: Story = {
    render: () => (
        <Screen>
            <SheetDemo dataTest='actions-sheet' label='Handlinger' title='Handlinger — søknad 4417' initiallyOpen>
                {actionList()}
            </SheetDemo>
        </Screen>
    ),
}

/** Zero results: "Ingen treff", still enabled. */
export const ZeroResults: Story = {
    render: () => (
        <Screen>
            <SheetDemo
                dataTest='zero-sheet'
                label='Filter'
                title='Filtrer søknader'
                resultCount={0}
                initiallyOpen
                resetAction={
                    <StyledButton dataTest='zero-sheet-reset' type='button' variant='text'>
                        Nullstill
                    </StyledButton>
                }
            >
                <ChipGroup
                    heading='Kartlegging før oppstart'
                    options={KARTLEGGING.slice(0, 4)}
                    type='checkbox'
                    isSelected={() => true}
                    onToggle={noop}
                />
            </SheetDemo>
        </Screen>
    ),
}

/** Taller than half the screen: it opens at half, the drag handle expands it to 90vh; the body scrolls. */
export const LongContent: Story = {
    render: () => (
        <Screen>
            <SheetDemo
                dataTest='tall-sheet'
                label='Filter'
                title='Filtrer søknader'
                resultCount={UNFILTERED_TOTAL}
                initiallyOpen
                resetAction={
                    <StyledButton dataTest='tall-sheet-reset' type='button' variant='text'>
                        Nullstill
                    </StyledButton>
                }
            >
                {tallContent}
            </SheetDemo>
        </Screen>
    ),
}

/**
 * The integration: one `PopoverSheet` — an anchored popover from 744px, this sheet below. Resize
 * the viewport across 744px to watch it switch; the props do not change.
 */
export const PopoverOnMobile: Story = {
    render: () => (
        <Screen>
            <PopoverSheet
                dataTest='responsive-filter'
                variant='action'
                title='Filtrer søknader'
                resultCount={12}
                locale='no'
                renderTrigger={({ ref, triggerProps }) => (
                    <StyledButton
                        dataTest='responsive-filter-trigger'
                        refLink={ref}
                        type='button'
                        variant='contained'
                        startIcon={<FilterIcon />}
                        {...triggerProps}
                    >
                        Filter
                    </StyledButton>
                )}
                resetAction={
                    <StyledButton dataTest='responsive-filter-reset' type='button' variant='text'>
                        Nullstill
                    </StyledButton>
                }
            >
                <ChipGroup
                    heading='Kartlegging før oppstart'
                    options={KARTLEGGING}
                    type='checkbox'
                    isSelected={(option) => option === 'Art'}
                    onToggle={noop}
                />
            </PopoverSheet>
        </Screen>
    ),
}
