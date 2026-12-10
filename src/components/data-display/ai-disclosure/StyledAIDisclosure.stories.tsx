import type { Meta } from '@storybook/react-vite'
import type { ReactNode } from 'react'

import ChevronDownIcon from 'src/components/custom/widget/icons/ChevronDownIcon'
import { StyledTooltip } from 'src/components/data-display/tooltip'
import { InfoOutlineIcon } from 'src/components/icons'

import { StyledAIDisclosure } from '.'
import styles from './StyledAIDisclosure.module.scss'

const TOOLTIP = 'Error message reworded for clarity. Meaning unchanged.'

const meta = {
    title: 'DataDisplay/AIDisclosure',
    component: StyledAIDisclosure,
    parameters: {
        layout: 'fullscreen',
        docs: {
            description: {
                component:
                    'Use the AI-disclosure component when AI has materially changed the meaning or form of a specific content block.',
            },
        },
    },
    args: {
        label: 'Simplified with AI',
        tooltip: TOOLTIP,
    },
    argTypes: {
        label: {
            control: 'text',
        },
        tooltip: {
            control: 'text',
        },
    },
} satisfies Meta<typeof StyledAIDisclosure>

export default meta

interface DocumentationGridRow {
    label: string
    content: ReactNode
    valueClassName?: string
}

function DocumentationGrid(props: {
    rows: DocumentationGridRow[]
    columnsClassName: string
    minRowHeightClassName?: string
}) {
    const { rows, columnsClassName, minRowHeightClassName = 'ui:min-h-[100px]' } = props

    return (
        <div className={`ui:grid ui:border ui:border-solid ui:border-delta-200 ui:bg-white ${columnsClassName}`}>
            {rows.map((row) => {
                return (
                    <div key={row.label} className='ui:contents'>
                        <div
                            className={`ui:flex ${minRowHeightClassName} ui:items-center ui:border-b ui:border-solid ui:border-delta-200 ui:px-6 ui:py-4 ui:text-base ui:leading-6 ui:text-delta-600`}
                        >
                            <span>{row.label}</span>
                        </div>

                        <div
                            className={`ui:flex ${minRowHeightClassName} ui:border-b ui:border-l ui:border-solid ui:border-delta-200 ui:px-4 ui:py-4 ui:text-base ui:leading-6 ui:text-delta-600 ${row.valueClassName ?? 'ui:items-center'}`}
                        >
                            {row.content}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

function SectionTitle(props: { children: ReactNode }) {
    const { children } = props

    return <h2 className='ui:text-2xl ui:font-semibold ui:leading-8 ui:text-delta-600'>{children}</h2>
}

function WatermarkPreview() {
    return (
        <div className={styles['watermark']}>
            <span className={styles['watermarkText']}>AI</span>
        </div>
    )
}

function StaticDisclosurePreview(props: { label?: string; tooltip?: string; isOpen?: boolean }) {
    const { label, tooltip, isOpen = false } = props

    const chevron = tooltip ? (
        <StyledTooltip
            arrow
            disableFocusListener
            disableHoverListener
            disableTouchListener
            open={isOpen}
            title={tooltip}
        >
            <button
                aria-expanded={isOpen}
                aria-label='Toggle AI disclosure tooltip'
                className={styles['trigger']}
                type='button'
            >
                <ChevronDownIcon
                    className={`${styles['chevron']} ${isOpen ? styles['chevronOpen'] : ''}`}
                    height={16}
                    width={16}
                />
            </button>
        </StyledTooltip>
    ) : null

    return (
        <div className='ui:flex ui:items-start ui:overflow-visible ui:px-1'>
            <div className={styles['root']}>
                <WatermarkPreview />

                {label ? <span className={styles['label']}>{label}</span> : null}

                {chevron}
            </div>
        </div>
    )
}

function GuidanceCard() {
    return (
        <section className='ui:w-fit ui:rounded-lg ui:border ui:border-solid ui:border-[#8ED0D0] ui:bg-[#E8F6F6] ui:p-6'>
            <div className='ui:flex ui:items-start ui:gap-4'>
                <div>
                    <InfoOutlineIcon height={24} width={24} color='#168181' />
                </div>

                <div className='ui:flex ui:max-w-[500px] ui:flex-col ui:gap-6 ui:text-base ui:leading-6 ui:text-delta-800'>
                    <div className='ui:space-y-2'>
                        <h3 className='ui:m-0 ui:text-base ui:font-semibold ui:leading-6'>When to use</h3>

                        <p>
                            Use the AI-disclosure component whenever content has been created, modified, or simplified
                            by AI. Show it when:
                        </p>

                        <ul className='ui:list-disc ui:space-y-1 ui:pl-5'>
                            <li>An error message or text has been reworded by AI for clarity</li>
                            <li>A document or response was generated by AI</li>
                            <li>Content was translated or summarised using AI</li>
                            <li>Any other AI action altered the meaning or form of content</li>
                        </ul>
                    </div>

                    <div className='ui:space-y-2'>
                        <h3 className='ui:m-0 ui:text-base ui:font-semibold ui:leading-6'>When not to use</h3>
                        <p>
                            Do not use this component as a generic AI feature label or marketing badge. It should only
                            appear when AI has directly acted on a specific piece of content in context. Avoid showing
                            it on static UI elements that were not AI-processed.
                        </p>
                    </div>

                    <div className='ui:space-y-2'>
                        <h3 className='ui:m-0 ui:text-base ui:font-semibold ui:leading-6'>Placement and alignment</h3>
                        <p>
                            The component is always aligned to the left edge of its container and placed at the bottom
                            of the content block it refers to, directly below the AI-processed text or element.
                        </p>
                    </div>

                    <a
                        className='ui:w-fit ui:text-base ui:leading-6 ui:text-[#168181] ui:underline'
                        href='https://carbondesignsystem.com/guidelines/carbon-for-ai/'
                        rel='noreferrer'
                        target='_blank'
                    >
                        https://carbondesignsystem.com/guidelines/carbon-for-ai/
                    </a>
                </div>
            </div>
        </section>
    )
}

function RenderingVariantsGrid() {
    return (
        <DocumentationGrid
            columnsClassName='ui:grid-cols-[290px_minmax(0,1fr)]'
            rows={[
                {
                    label: 'Icon only',
                    content: <StaticDisclosurePreview />,
                },
                {
                    label: 'Icon + label',
                    content: <StaticDisclosurePreview label='Simplified with AI' />,
                },
                {
                    label: 'Icon + label + chevron (collapsed)',
                    content: <StaticDisclosurePreview label='Simplified with AI' tooltip={TOOLTIP} />,
                },
                {
                    label: 'Icon + label + chevron (expanded)',
                    content: <StaticDisclosurePreview label='Simplified with AI' tooltip={TOOLTIP} isOpen />,
                    valueClassName: 'ui:items-end ui:overflow-visible ui:pb-4 ui:pt-2',
                },
            ]}
        />
    )
}

function DocumentationPage() {
    return (
        <div className='ui:min-h-screen ui:bg-white ui:px-6 ui:py-8 ui:font-roboto ui:md:px-10'>
            <div className='ui:mx-auto ui:flex ui:max-w-[920px] ui:flex-col ui:gap-8'>
                <GuidanceCard />

                <section className='ui:flex ui:flex-col ui:gap-4'>
                    <SectionTitle>Component structure</SectionTitle>

                    <DocumentationGrid
                        columnsClassName='ui:grid-cols-[200px_minmax(0,1fr)]'
                        rows={[
                            {
                                label: 'AI icon (watermark)',
                                content: (
                                    <p>
                                        The anchor element. The component does not exist without it. Always visually
                                        identical.
                                    </p>
                                ),
                            },
                            {
                                label: 'Label text',
                                content: (
                                    <p>
                                        The icon can appear alone as a standalone watermark. When present, the verb slot
                                        changes by action type: &quot;Simplified&quot;, &quot;Generated&quot;,
                                        &quot;Translated&quot;, &quot;Reworded&quot;, etc. Pattern: [verb] with AI.
                                    </p>
                                ),
                            },
                            {
                                label: 'Chevron',
                                content: (
                                    <p>
                                        Only rendered when a tooltip exists. Flips direction on expand/collapse. No
                                        tooltip means no chevron.
                                    </p>
                                ),
                            },
                            {
                                label: 'Tooltip',
                                content: (
                                    <p>
                                        Fully dynamic. Human-readable explanation of what AI did and what was preserved.
                                    </p>
                                ),
                            },
                        ]}
                    />
                </section>

                <section className='ui:flex ui:max-w-[570px] ui:flex-col ui:gap-4'>
                    <SectionTitle>Rendering variants</SectionTitle>
                    <RenderingVariantsGrid />
                </section>
            </div>
        </div>
    )
}

export const Documentation = (): JSX.Element => {
    return <DocumentationPage />
}

Documentation.parameters = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    a11y: { test: 'todo' },
    controls: {
        disable: true,
    },
}

export const AIDisclosure = (): JSX.Element => {
    return (
        <div className='ui:p-20'>
            <StyledAIDisclosure label='Simplified with AI' tooltip={TOOLTIP} />
        </div>
    )
}

export const RenderingVariants = (): JSX.Element => {
    return (
        <div className='ui:min-h-screen ui:bg-white ui:px-6 ui:py-8 ui:font-roboto'>
            <div className='ui:max-w-[570px]'>
                <RenderingVariantsGrid />
            </div>
        </div>
    )
}

RenderingVariants.parameters = {
    controls: {
        disable: true,
    },
}
