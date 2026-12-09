import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { StyledTitleChevron } from './StyledTitleChevron'

const meta = {
    title: 'Navigation/Title Chevron',
    component: StyledTitleChevron,
    parameters: {
        layout: 'padded',
        docs: {
            description: {
                component: [
                    'Figma: [Title + Chevron](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=32027-180872) —',
                    'a clickable title row indicating that a card or list-item header navigates to another page, dialog or section',
                    '(calendars, network cards, pathfinder lists).',
                    '',
                    'Behavior contract (per the Figma pattern notes):',
                    '',
                    '- The chevron is **always visible** — never revealed on hover — and sits flush against the text at rest.',
                    '- On hover the row turns `gama-500` and the chevron shifts **+4px right** with no layout shift (transform only).',
                    '- The **entire row** (text + chevron) is one native `<button>` with a minimum **44px** tap target,',
                    '  full keyboard support (Enter/Space). Focused: a 3px focus-ring border (radius 4, padding 2px 4px) hugging title + chevron.',
                    '- Sizes match the Figma variants: **Base** 14/20 + 20px chevron (default), **Medium** 16/24 + 24px, **Subtitle** 20/28 + 28px.',
                    '- Long titles truncate to one line; the chevron never wraps or shrinks.',
                    '- Identical on desktop and mobile — the row spans its container, so the tap target grows with it.',
                ].join('\n'),
            },
        },
    },
} satisfies Meta<typeof StyledTitleChevron>

export default meta
type Story = StoryObj<typeof StyledTitleChevron>

const noop = () => undefined

export const Default: Story = {
    render: () => (
        <div className='ui:w-80'>
            <StyledTitleChevron dataTest='title-chevron-default' onClick={noop}>
                Kartlegginger
            </StyledTitleChevron>
        </div>
    ),
}

/** All interaction states side by side (forced via the pseudo-states addon's `pseudo-*` classes). */
export const States: Story = {
    render: () => (
        <div className='ui:flex ui:w-96 ui:flex-col ui:gap-2'>
            {(
                [
                    ['Default', ''],
                    ['Hovered', 'pseudo-hover'],
                    ['Focused', 'pseudo-focus-visible'],
                    ['Active', 'pseudo-active'],
                ] as const
            ).map(([label, pseudoClass]) => (
                <div key={label} className='ui:flex ui:items-center ui:gap-6'>
                    <span className='ui:w-20 ui:shrink-0 ui:text-sm ui:text-delta-600'>{label}</span>
                    <div className='ui:min-w-0 ui:flex-1'>
                        <StyledTitleChevron
                            dataTest={`title-chevron-${label}`}
                            onClick={noop}
                            className={pseudoClass}
                        >
                            Nettverk
                        </StyledTitleChevron>
                    </div>
                </div>
            ))}
        </div>
    ),
}

/** A long title truncates to one line — the chevron keeps its size and position in the row. */
export const Truncation: Story = {
    render: () => (
        <div className='ui:w-64'>
            <StyledTitleChevron dataTest='title-chevron-truncated' onClick={noop}>
                En veldig lang tittel som ikke får plass på én linje i kortet
            </StyledTitleChevron>
        </div>
    ),
}

/** The Figma variant matrix — Size (Base / Medium / Subtitle) × State (Default / Hovered). */
export const Sizes: Story = {
    render: () => (
        <div className='ui:flex ui:flex-col ui:gap-4'>
            {(['base', 'medium', 'subtitle'] as const).map((size) => (
                <div key={size} className='ui:flex ui:items-center ui:gap-10'>
                    <span className='ui:w-16 ui:shrink-0 ui:text-sm ui:text-delta-600'>{size}</span>
                    <div className='ui:w-40'>
                        <StyledTitleChevron dataTest={`title-chevron-${size}`} size={size} onClick={noop}>
                            Title
                        </StyledTitleChevron>
                    </div>
                    <div className='ui:w-40'>
                        <StyledTitleChevron
                            dataTest={`title-chevron-${size}-hover`}
                            size={size}
                            onClick={noop}
                            className='pseudo-hover'
                        >
                            Title
                        </StyledTitleChevron>
                    </div>
                </div>
            ))}
        </div>
    ),
}

/** Real usage: card and list-item headers where the title leads to a detail view. */
export const PlacementInContext: Story = {
    render: () => (
        <div className='ui:flex ui:w-96 ui:flex-col ui:gap-4'>
            <div className='ui:rounded-lg ui:border ui:border-solid ui:border-delta-200 ui:bg-white ui:px-4 ui:py-3'>
                <StyledTitleChevron dataTest='card-title' size='medium' onClick={noop}>
                    Ola Nordmann
                </StyledTitleChevron>
                <div className='ui:text-sm ui:text-delta-600'>Vernepleier · Avdeling Nord</div>
            </div>
            <ul className='ui:m-0 ui:list-none ui:rounded-lg ui:border ui:border-solid ui:border-delta-200 ui:bg-white ui:p-0'>
                {['Kartlegginger', 'Aktiviteter', 'Dokumenter'].map((label, index) => (
                    <li key={label} className={index > 0 ? 'ui:border-0 ui:border-t ui:border-solid ui:border-delta-200' : ''}>
                        <StyledTitleChevron
                            dataTest={`list-title-${label}`}
                            size='medium'
                            onClick={noop}
                            className='ui:px-4'
                        >
                            {label}
                        </StyledTitleChevron>
                    </li>
                ))}
            </ul>
        </div>
    ),
}

const InteractiveExample = () => {
    const [lastClicked, setLastClicked] = useState('—')
    return (
        <div className='ui:flex ui:w-96 ui:flex-col ui:gap-3'>
            {['Kalender', 'Nettverk', 'Stifinner'].map((label) => (
                <div key={label} className='ui:rounded-lg ui:border ui:border-solid ui:border-delta-200 ui:bg-white ui:px-4 ui:py-1'>
                    <StyledTitleChevron dataTest={`interactive-${label}`} onClick={() => setLastClicked(label)}>
                        {label}
                    </StyledTitleChevron>
                </div>
            ))}
            <div className='ui:text-sm ui:text-delta-600'>
                Navigated to: <span className='ui:font-semibold ui:text-delta-800'>{lastClicked}</span>
            </div>
        </div>
    )
}

/** Interactive demo — click or Tab + Enter/Space to "navigate". */
export const Interactive: Story = {
    render: () => <InteractiveExample />,
}
