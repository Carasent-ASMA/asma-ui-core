import type { Meta } from '@storybook/react-vite'
import { StyledWidget } from '../StyledWidget'
import { InboxOutboxOutlineIcon } from 'src/components/icons'
import { StyledButton } from 'src/components/inputs/button'
import { useState } from 'react'

const meta: Meta = {
    title: 'Widgets/Widget',
    component: StyledWidget,
    tags: [],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Widget](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=36956-172116) — white card, radius 8, pad 16, gap 16, Container shadow 0 0 4 rgba(34,33,51,.15); title = Section title 18/28 delta-800.',
            },
        },
    },
    argTypes: {},
    args: {},
} satisfies Meta<typeof StyledWidget>

export default meta

export const Widget = (): JSX.Element => {
    const [viewMore, setViewMore] = useState(false)

    return (
        <div className='ui:flex ui:flex-row ui:gap-4 ui:p-4'>
            <div className='ui:flex ui:flex-1 ui:flex-col ui:gap-4'>
                <StyledWidget
                    title='Widget without footer'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    persistKey='widget-1'
                    isEmpty={true}
                    isLoading={false}
                    emptyText='No data'
                    headerRight={<div>{'something here'}</div>}
                >
                    <div className='ui:h-full ui:rounded-lg ui:bg-gray-200'></div>
                </StyledWidget>
                <StyledWidget
                    title='Widget name'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    viewMore={{
                        viewLessText: 'View less',
                        viewMoreText: 'View more',
                        disabled: true,
                        disabledReason: 'All items are shown',
                        hide: false,
                        onClick: () => console.log('Click on viewMore button'),
                    }}
                    link={{ hide: false, content: 'Go to Somewhere', onClick: () => console.log('Click on link') }}
                    persistKey='widget-1'
                    isEmpty={true}
                    isLoading={false}
                    emptyText='No data'
                    headerRight={<div>{'something here'}</div>}
                >
                    <div className='ui:h-full ui:rounded-lg ui:bg-gray-200'></div>
                </StyledWidget>
                <StyledWidget
                    title='Widget name'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    viewMore={{
                        viewLessText: 'View less',
                        viewMoreText: 'View more',
                        disabled: true,
                        disabledReason: 'All items are shown',
                        hide: false,
                        onClick: () => console.log('Click on viewMore button'),
                    }}
                    link={{ hide: false, content: 'Go to Somewhere', onClick: () => console.log('Click on link') }}
                    persistKey='widget-1'
                    isEmpty={true}
                    isLoading={false}
                    emptyText='No data'
                    headerRight={<div>{'something here'}</div>}
                >
                    <div className='ui:h-full ui:rounded-lg ui:bg-gray-200'></div>
                </StyledWidget>

                <StyledWidget
                    title='Widget name'
                    persistKey='test'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    viewMore={{
                        viewLessText: 'View less',
                        viewMoreText: 'View more',
                        hide: false,
                        onClick: () => {
                            localStorage.setItem('test', localStorage.getItem('test') !== 'true' ? 'false' : 'true')
                            setViewMore((prev) => !prev)
                        },
                    }}
                    link={{ hide: false, content: 'Go to Somewhere', onClick: () => console.log('Click on link') }}
                    isEmpty={false}
                    isLoading={false}
                    emptyText='No data'
                >
                    <div className='ui:flex ui:h-full ui:flex-col ui:gap-2 ui:rounded-lg'>
                        {[...Array(20).keys()].slice(0, viewMore ? 20 : 5).map((k) => (
                            <span key={k}>test</span>
                        ))}
                    </div>
                </StyledWidget>
            </div>

            <div className='ui:flex ui:w-[400px] ui:flex-col ui:gap-4'>
                <StyledWidget
                    title='Widget name'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    viewMore={{
                        viewLessText: 'View less',
                        viewMoreText: 'View more',
                        hide: false,
                        onClick: () => console.log('Click on viewMore button'),
                    }}
                    link={{ hide: false, content: 'Go to Somewhere', onClick: () => console.log('Click on link') }}
                    isEmpty={false}
                    isLoading={true}
                    emptyText='No data'
                >
                    <div className='ui:h-full ui:rounded-lg ui:bg-gray-200'></div>
                </StyledWidget>

                <StyledWidget
                    title='Widget name'
                    icon={<InboxOutboxOutlineIcon width={24} height={24} />}
                    viewMore={{
                        viewLessText: 'View less',
                        viewMoreText: 'View more',
                        hide: false,
                        onClick: () => console.log('Click on viewMore button'),
                    }}
                    link={{ hide: false, content: 'Go to Somewhere', onClick: () => console.log('Click on link') }}
                    isEmpty={false}
                    isLoading={false}
                    emptyText='No data'
                >
                    <div className='ui:h-full ui:rounded-lg ui:bg-gray-200'>Content</div>
                </StyledWidget>
            </div>
        </div>
    )
}

// axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
Widget.parameters = { a11y: { test: 'todo' } }

/**
 * One widget filling the preview: narrow the window or zoom in to see it at small widths. Below
 * 320px (e.g. a 320px window at 200% zoom) the header and footer items wrap and long words break.
 */
export const FluidWidth = (): JSX.Element => (
    <StyledWidget
        title='Personvernerklæringer og samtykker'
        icon={<InboxOutboxOutlineIcon width={24} height={24} />}
        headerRight={
            <StyledButton dataTest='widget-header-action' variant='text' size='small'>
                Legg til
            </StyledButton>
        }
        viewMore={{ viewLessText: 'Vis færre', viewMoreText: 'Vis alle' }}
        link={{ content: 'Gå til arbeidsforberedende trening', onClick: () => console.log('Click on link') }}
        isEmpty={false}
        isLoading={false}
        emptyText='Ingen data'
    >
        <p className='ui:m-0 ui:w-full'>
            Spørreskjemaet om arbeidsforberedende trening er sendt til deg. Personvernerklæringen må
            signeres før du kan fortsette.
        </p>
    </StyledWidget>
)

/** All items shown (ASMA-8699): helper text in the View more slot. Not a button, not focusable, no tooltip. */
export const ViewMoreDisabledWithReason = (): JSX.Element => (
    <div className='ui:w-[400px] ui:p-4'>
        <StyledWidget
            title='Last chats'
            icon={<InboxOutboxOutlineIcon width={24} height={24} />}
            viewMore={{
                viewLessText: 'View less',
                viewMoreText: 'View more',
                disabled: true,
                disabledReason: 'All chats are already shown',
            }}
            isEmpty={false}
            isLoading={false}
            emptyText='No data'
        >
            <div className='ui:h-24 ui:rounded-lg ui:bg-gray-200'></div>
        </StyledWidget>
    </div>
)
