// @vitest-environment jsdom
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StyledInputField } from 'src/components/inputs/input-field/StyledInputField'
import { StyledSelect } from 'src/components/inputs/select/StyledSelect'
import { StyledSelectItem } from 'src/components/inputs/select/StyledSelectItem'
import { StyledSelectAutocomplete } from 'src/components/inputs/select-autocomplete/StyledSelectAutocomplete'
import { StyledTextarea } from 'src/components/inputs/textarea/StyledTextarea'
import { StyledFormControl } from 'src/components/miscellaneous/StyledFormControl'
import { Avatar } from 'src/components/mui-compat/Avatar'
import { Container } from 'src/components/mui-compat/Container'
import { Skeleton } from 'src/components/mui-compat/Skeleton'
import { StyledMenuItem } from 'src/components/navigation/menu/StyledMenuItem'
import { StyledTab } from 'src/components/navigation/tabs/StyledTab'
import { StyledTabs } from 'src/components/navigation/tabs/StyledTabs'

// ASMA-9277: each Tier 1 component drops a default (class or inline style) on exactly the axes the
// consumer's className sets, and keeps it otherwise. The initial server markup is what the browser
// paints first and carries no effects, so these read it directly.
const markup = (ui: ReactElement): HTMLElement => {
    const host = document.createElement('div')
    host.innerHTML = renderToStaticMarkup(ui)
    return host
}

const classesOf = (element: Element | null): string[] => element?.getAttribute('class')?.split(/\s+/) ?? []
const styleOf = (element: Element | null): string => element?.getAttribute('style') ?? ''

describe('StyledMenuItem — enabled text colour', () => {
    const item = (props: Parameters<typeof StyledMenuItem>[0]): Element | null =>
        markup(<StyledMenuItem {...props}>Slett</StyledMenuItem>).querySelector('[role="menuitem"]')

    it('keeps the body colour without a consumer colour', () => {
        expect(classesOf(item({}))).toContain('ui:text-delta-700')
        // Size, alignment and a hover colour are not a base text colour.
        expect(classesOf(item({ className: 'text-sm text-left hover:text-error-500' }))).toContain('ui:text-delta-700')
    })

    it('drops the body colour for a consumer colour in className or classes.root', () => {
        const viaClassName = classesOf(item({ className: 'text-error-500' }))
        expect(viaClassName).not.toContain('ui:text-delta-700')
        expect(viaClassName).toContain('text-error-500')
        expect(classesOf(item({ classes: { root: 'text-error-500' } }))).not.toContain('ui:text-delta-700')
    })

    it('keeps the disabled grey under a consumer colour', () => {
        const disabled = classesOf(item({ disabled: true, className: 'text-error-500' }))
        expect(disabled).toContain('ui:text-delta-300')
        expect(disabled).toContain('ui:aria-disabled:text-delta-300')
    })
})

describe('Container — display and gutters', () => {
    const root = (props: Parameters<typeof Container>[0]): Element | null =>
        markup(<Container {...props}>content</Container>).firstElementChild

    it('keeps block and both 16px gutters without a consumer override', () => {
        expect(classesOf(root({}))).toEqual(expect.arrayContaining(['ui:block', 'ui:pl-4', 'ui:pr-4']))
    })

    it('drops block and both gutters for a consumer `flex px-6`', () => {
        const classes = classesOf(root({ className: 'flex px-6' }))
        expect(classes).not.toContain('ui:block')
        expect(classes).not.toContain('ui:pl-4')
        expect(classes).not.toContain('ui:pr-4')
    })

    it('drops only the side a one-sided consumer padding sets', () => {
        const left = classesOf(root({ className: 'pl-0' }))
        expect(left).not.toContain('ui:pl-4')
        expect(left).toContain('ui:pr-4')
        const right = classesOf(root({ className: 'pr-8' }))
        expect(right).toContain('ui:pl-4')
        expect(right).not.toContain('ui:pr-4')
    })

    it('still has no gutters with disableGutters', () => {
        const classes = classesOf(root({ disableGutters: true }))
        expect(classes).not.toContain('ui:pl-4')
        expect(classes).not.toContain('ui:pr-4')
    })
})

describe('StyledTabs — display and position', () => {
    const card = (className?: string): Element | null =>
        markup(
            <StyledTabs value='a' className={className}>
                <StyledTab value='a' label='A' />
            </StyledTabs>,
        ).querySelector('[role="tablist"]')?.parentElement ?? null

    it('keeps flex and relative without a consumer override', () => {
        expect(classesOf(card())).toEqual(expect.arrayContaining(['ui:flex', 'ui:relative']))
    })

    it('drops flex for `hidden` and relative for `sticky`', () => {
        const classes = classesOf(card('hidden sticky top-0'))
        expect(classes).not.toContain('ui:flex')
        expect(classes).not.toContain('ui:relative')
        expect(classes).toEqual(expect.arrayContaining(['hidden', 'sticky']))
    })

    it('drops only the axis the consumer sets', () => {
        const sticky = classesOf(card('sticky'))
        expect(sticky).toContain('ui:flex')
        expect(sticky).not.toContain('ui:relative')
    })
})

describe('StyledSelectItem — display', () => {
    const option = (className?: string): Element | null =>
        markup(<StyledSelectItem className={className}>Option</StyledSelectItem>).querySelector('[role="option"]')

    it('keeps flex without a consumer display and drops it for `hidden`', () => {
        expect(classesOf(option())).toContain('ui:flex')
        expect(classesOf(option('gap-2'))).toContain('ui:flex')
        expect(classesOf(option('hidden'))).not.toContain('ui:flex')
    })
})

// The field roots carry `display: flex` and the width step inline; inline beats a non-important class.
const DEFAULT_WIDTH = 'width:100%'
const DEFAULT_MAX_WIDTH = 'max-width:var(--field-width-full)'

describe('StyledInputField — inline display and width', () => {
    const root = (props: Partial<Parameters<typeof StyledInputField>[0]>): Element | null =>
        markup(<StyledInputField dataTest='f' label='Duration' {...props} />).querySelector('[data-field-width]')

    it('keeps display:flex and the width step without a consumer class', () => {
        const style = styleOf(root({ className: 'mt-2' }))
        expect(style).toContain('display:flex')
        expect(style).toContain(DEFAULT_WIDTH)
        expect(style).toContain(DEFAULT_MAX_WIDTH)
    })

    it('drops the width step for a consumer width or max-width, keeping display', () => {
        for (const className of ['w-[60px]', 'w-fit', 'w-full', 'max-w-fit']) {
            const style = styleOf(root({ className }))
            expect(style, className).not.toContain(DEFAULT_WIDTH)
            expect(style, className).not.toContain('max-width')
            expect(style, className).toContain('display:flex')
        }
    })

    it('drops display:flex for a consumer display, keeping the width step', () => {
        const style = styleOf(root({ className: 'hidden' }))
        expect(style).not.toContain('display')
        expect(style).toContain(DEFAULT_MAX_WIDTH)
    })

    it('keeps the width token attribute and lets the caller style win last', () => {
        const element = root({ className: 'w-fit', width: 's', style: { width: 80 } })
        expect(element?.getAttribute('data-field-width')).toBe('s')
        expect(styleOf(element)).toContain('width:80px')
    })
})

describe('StyledFormControl — inline display and width', () => {
    const root = (props: Partial<Parameters<typeof StyledFormControl>[0]>): Element | null =>
        markup(<StyledFormControl {...props}>field</StyledFormControl>).querySelector('[data-field-width]')

    it('keeps display:flex and the width step without a consumer class', () => {
        const style = styleOf(root({}))
        expect(style).toContain('display:flex')
        expect(style).toContain(DEFAULT_MAX_WIDTH)
    })

    it('drops the width step for `max-w-fit` / `w-fit` and display for `hidden`', () => {
        expect(styleOf(root({ className: 'max-w-fit' }))).not.toContain('max-width')
        expect(styleOf(root({ className: 'w-fit' }))).not.toContain(DEFAULT_WIDTH)
        expect(styleOf(root({ className: 'w-fit' }))).toContain('display:flex')
        expect(styleOf(root({ className: 'hidden' }))).not.toContain('display')
    })

    it('lets the caller sx/style win last', () => {
        expect(styleOf(root({ className: 'w-fit', sx: { maxWidth: 120 } }))).toContain('max-width:120px')
    })
})

describe('StyledSelect — display class and inline width', () => {
    const root = (props: Partial<Parameters<typeof StyledSelect>[0]>): Element | null =>
        markup(
            <StyledSelect dataTest='s' value='' {...props}>
                <StyledSelectItem value='a'>A</StyledSelectItem>
            </StyledSelect>,
        ).firstElementChild

    it('keeps flex and the width step without a consumer class', () => {
        const element = root({})
        expect(classesOf(element)).toContain('ui:flex')
        expect(styleOf(element)).toContain(DEFAULT_MAX_WIDTH)
    })

    it('drops the width step for `w-full` and the display class for `hidden`', () => {
        const wide = root({ className: 'w-full' })
        expect(styleOf(wide)).not.toContain('max-width')
        expect(classesOf(wide)).toContain('ui:flex')
        expect(classesOf(root({ className: 'hidden' }))).not.toContain('ui:flex')
        expect(classesOf(root({ variant: 'standard', className: 'hidden' }))).not.toContain('ui:inline-flex')
        expect(classesOf(root({ variant: 'standard' }))).toContain('ui:inline-flex')
    })
})

describe('StyledSelectAutocomplete — inline width', () => {
    const root = (props: { className?: string; wrapperClassName?: string }): Element | null =>
        markup(
            <StyledSelectAutocomplete
                dataTest='ac'
                options={['a', 'b']}
                renderInput={(params) => <StyledInputField {...params} dataTest='ac-input' label='Team' />}
                {...props}
            />,
        ).firstElementChild

    it('keeps the width step without a consumer class', () => {
        expect(styleOf(root({}))).toContain(DEFAULT_MAX_WIDTH)
    })

    it('drops it for a width class in className or wrapperClassName', () => {
        expect(styleOf(root({ className: 'w-full' }))).not.toContain('max-width')
        expect(styleOf(root({ wrapperClassName: 'max-w-xs' }))).not.toContain('max-width')
    })
})

describe('StyledTextarea — containerClassName display and inline width', () => {
    const root = (containerClassName?: string): Element | null =>
        markup(<StyledTextarea dataTest='t' label='Notes' containerClassName={containerClassName} />).querySelector(
            '[data-field-width]',
        )

    it('keeps flex and the width step without a consumer class', () => {
        const element = root()
        expect(classesOf(element)).toContain('ui:flex')
        expect(styleOf(element)).toContain(DEFAULT_MAX_WIDTH)
    })

    it('drops the width step for `w-full` and flex for `hidden`', () => {
        expect(styleOf(root('w-full'))).not.toContain('max-width')
        expect(classesOf(root('w-full'))).toContain('ui:flex')
        expect(classesOf(root('hidden'))).not.toContain('ui:flex')
    })
})

describe('Skeleton — inline width, height and background', () => {
    const root = (props: Parameters<typeof Skeleton>[0]): Element | null =>
        markup(<Skeleton {...props} />).firstElementChild

    it('keeps the inline defaults without a consumer class', () => {
        const style = styleOf(root({ width: '100%' }))
        expect(style).toContain('width:100%')
        expect(style).toContain('height:auto')
        expect(style).toContain('background-color:rgba(0,0,0,0.11)')
    })

    it('drops height and width for `h-4 w-2/3`, keeping the background', () => {
        const style = styleOf(root({ width: '100%', className: 'h-4 w-2/3' }))
        expect(style).not.toContain('height')
        expect(style).not.toContain('width')
        expect(style).toContain('background-color')
    })

    it('drops only the background for `bg-gray-100`, keeping the size props', () => {
        const style = styleOf(root({ variant: 'rectangular', width: '100%', height: 32, className: 'bg-gray-100' }))
        expect(style).not.toContain('background-color')
        expect(style).toContain('width:100%')
        expect(style).toContain('height:32px')
    })

    it('does not read a background-size class as a colour', () => {
        expect(styleOf(root({ className: 'bg-cover' }))).toContain('background-color')
    })
})

describe('Avatar — inline background and size', () => {
    const root = (props: Parameters<typeof Avatar>[0]): Element | null =>
        markup(<Avatar {...props}>AB</Avatar>).firstElementChild

    it('keeps the inline defaults without a consumer class', () => {
        const style = styleOf(root({}))
        for (const declaration of [
            'width:40px',
            'height:40px',
            'font-size:1.25rem',
            'background-color:#bdbdbd',
            'color:#fff',
        ]) {
            expect(style).toContain(declaration)
        }
    })

    it('drops only the background for `bg-white`', () => {
        const style = styleOf(root({ className: 'bg-white' }))
        expect(style).not.toContain('background-color')
        expect(style).toContain('width:40px')
        expect(style).toContain('color:#fff')
    })

    it('drops width and height for `size-6`, keeping the background and type', () => {
        const style = styleOf(root({ className: 'size-6' }))
        expect(style).not.toContain('width')
        expect(style).not.toContain('height')
        expect(style).toContain('background-color:#bdbdbd')
        expect(style).toContain('font-size:1.25rem')
    })

    it('lets the caller style win last', () => {
        const style = styleOf(root({ className: 'bg-white', style: { backgroundColor: 'red' } }))
        expect(style).toContain('background-color:red')
    })
})
