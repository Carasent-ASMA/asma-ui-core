import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ComponentProps } from 'react'

import { StyledLink } from './StyledLink'

const meta = {
    title: 'Navigation/Link',
    component: StyledLink,
    tags: [],
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Link](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=14472-14569) — underlined SemiBold, radius 4, px4/py2; Base link 16/24 (`large`), Helper link 14/20 (`medium`); focus = 3px inset ring.',
            },
        },
    },
    args: { content: 'Base link', href: 'https://www.google.com' },
    argTypes: {
        size: {
            options: ['medium', 'large'],
            control: { type: 'radio' },
        },
        disabled: {
            options: [true, false],
        },
    },
} satisfies Meta<typeof StyledLink>

export default meta

export const Link = (): JSX.Element => {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <StyledLink {...meta.args} />
            <StyledLink {...meta.args} title='Medium link' size='medium' />
            <StyledLink {...meta.args} disabled={true} />
            <StyledLink {...meta.args} title='Medium link' size='large' />
            <StyledLink {...meta.args} title='Medium link' disabled={true} size='large' />
        </div>
    )
}

/** No `href`: the link renders a real `<button>` so Enter/Space activate it (WCAG 2.1.1). */
export const Button: StoryObj<typeof meta> = {
    render: () => <StyledLink content='Button-like action' onClick={() => console.log('Button clicked')} />,
}

// ─── Gallery ────────────────────────────────────────────────────────────────
// Full Figma variant matrix (Design-System "Standalone Links" 14759-18162):
// Body Base (Helper/Base) × State (Enabled/Hovered/Focused/Visited/Disabled). Interactive states are
// forced with storybook-addon-pseudo-states so every Figma cell is visually verifiable at rest.
const LINK_STATES = ['Enabled', 'Hovered', 'Focused', 'Visited', 'Disabled'] as const
type LinkState = (typeof LINK_STATES)[number]

// StyledLink uses `:focus` (covers Figma's merged "Focused / Pressed"); Visited === Enabled in Figma.
const STATE_PROPS: Record<LinkState, Partial<ComponentProps<typeof StyledLink>>> = {
    Enabled: {},
    Hovered: { className: 'pseudo-hover' },
    Focused: { className: 'pseudo-focus' },
    Visited: {},
    Disabled: { disabled: true },
}

// Figma rows (ASMA-8705): "Helper size" = Links/Helper link 14/20, "Body base size" = Links/Base link 16/24.
const LINK_SIZES = [
    { rowLabel: 'Helper size', size: 'medium' as const, text: 'Helper link' },
    { rowLabel: 'Body base size', size: 'large' as const, text: 'Base link' },
]

const cell = 'ui:border ui:border-solid ui:border-delta-200 ui:box-border'

// axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
Link.parameters = { a11y: { test: 'todo' } }

export const Gallery: StoryObj<typeof meta> = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => (
        <table className='ui:w-full ui:table-fixed ui:border-collapse ui:text-delta-600'>
            <thead className='ui:bg-delta-10'>
                <tr>
                    <th className={`${cell} ui:w-[160px] ui:p-6 ui:text-left ui:text-delta-800`}>Standalone Links</th>
                    {LINK_STATES.map((state) => (
                        <th key={state} className={`${cell} ui:p-6`}>
                            {state}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {LINK_SIZES.map(({ rowLabel, size, text }) => (
                    <tr key={size} className='ui:h-20'>
                        <th scope='row' className={`${cell} ui:p-6 ui:text-left`}>
                            {rowLabel}
                        </th>
                        {LINK_STATES.map((state) => (
                            <td key={state} className={cell}>
                                <div className='ui:flex ui:items-center ui:justify-center'>
                                    <StyledLink href='#' size={size} content={text} {...STATE_PROPS[state]} />
                                </div>
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    ),
}
