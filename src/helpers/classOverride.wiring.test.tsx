// @vitest-environment jsdom
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { StyledDialogContent } from 'src/components/feedback/dialog/StyledDialogContent'
import { StyledDialogFooter } from 'src/components/feedback/dialog/dialog-footer/StyledDialogFooter'
import { StyledInputField } from 'src/components/inputs/input-field/StyledInputField'
import { StyledSelect } from 'src/components/inputs/select/StyledSelect'
import { StyledSelectItem } from 'src/components/inputs/select/StyledSelectItem'
import { StyledSelectAutocomplete } from 'src/components/inputs/select-autocomplete/StyledSelectAutocomplete'
import { StyledTextarea } from 'src/components/inputs/textarea/StyledTextarea'
import { StyledFormControl } from 'src/components/miscellaneous/StyledFormControl'
import { StyledFormControlLabel } from 'src/components/miscellaneous/StyledFormControlLabel'
import { Avatar } from 'src/components/mui-compat/Avatar'
import { Container } from 'src/components/mui-compat/Container'
import { FormLabel } from 'src/components/mui-compat/FormLabel'
import { Skeleton } from 'src/components/mui-compat/Skeleton'
import { StyledMenuItem } from 'src/components/navigation/menu/StyledMenuItem'
import { StyledTab } from 'src/components/navigation/tabs/StyledTab'
import { StyledTabs } from 'src/components/navigation/tabs/StyledTabs'

// ASMA-9277: each component drops a default (class or inline style) on exactly the axes the
// consumer's className sets, and keeps it otherwise. The initial server markup is what the browser
// paints first and carries no effects, so these read it directly; the select listbox exists only
// while open, so that one is mounted and opened.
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

describe('StyledMenuItem — gutters and hover fill', () => {
    const item = (props: Parameters<typeof StyledMenuItem>[0]): Element | null =>
        markup(<StyledMenuItem {...props}>Les</StyledMenuItem>).querySelector('[role="menuitem"]')

    it('keeps both 16px gutters and the hover fill without a consumer override', () => {
        expect(classesOf(item({}))).toEqual(expect.arrayContaining(['ui:pl-4', 'ui:pr-4', 'ui:hover:bg-delta-50']))
        // Vertical padding, a base background and another variant do not touch them.
        expect(classesOf(item({ className: 'py-0 bg-gama-50 focus:bg-gama-50' }))).toEqual(
            expect.arrayContaining(['ui:pl-4', 'ui:pr-4', 'ui:hover:bg-delta-50']),
        )
    })

    it('drops only the side a one-sided consumer padding sets', () => {
        const left = classesOf(item({ className: 'pl-0' }))
        expect(left).not.toContain('ui:pl-4')
        expect(left).toContain('ui:pr-4')
        const right = classesOf(item({ classes: { root: 'pr-3' } }))
        expect(right).toContain('ui:pl-4')
        expect(right).not.toContain('ui:pr-4')
        const both = classesOf(item({ className: 'px-6' }))
        expect(both).not.toContain('ui:pl-4')
        expect(both).not.toContain('ui:pr-4')
    })

    it('drops the hover fill for a consumer hover background', () => {
        const classes = classesOf(item({ className: 'hover:bg-gama-50' }))
        expect(classes).not.toContain('ui:hover:bg-delta-50')
        expect(classes).toContain('hover:bg-gama-50')
    })

    it('keeps the selected fills and the disabled grey', () => {
        const selected = classesOf(item({ selected: true, className: 'hover:bg-delta-100' }))
        expect(selected).toEqual(expect.arrayContaining(['ui:bg-gama-25', 'ui:hover:bg-gama-50']))
        const disabled = classesOf(item({ disabled: true, className: 'pl-0 hover:bg-gama-50 text-error-500' }))
        expect(disabled).toEqual(expect.arrayContaining(['ui:text-delta-300', 'ui:aria-disabled:text-delta-300']))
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

describe('StyledSelectItem — display and gap', () => {
    const option = (className?: string): Element | null =>
        markup(<StyledSelectItem className={className}>Option</StyledSelectItem>).querySelector('[role="option"]')

    it('keeps flex without a consumer display and drops it for `hidden`', () => {
        expect(classesOf(option())).toContain('ui:flex')
        expect(classesOf(option('gap-2'))).toContain('ui:flex')
        expect(classesOf(option('hidden'))).not.toContain('ui:flex')
    })

    it('keeps the 4px gap without a consumer gap and drops it for `gap-2`', () => {
        expect(classesOf(option())).toContain('ui:gap-1')
        expect(classesOf(option('hidden'))).toContain('ui:gap-1')
        expect(classesOf(option('gap-2'))).not.toContain('ui:gap-1')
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

describe('StyledSelect — listbox padding', () => {
    afterEach(cleanup)

    const openListbox = (props: Partial<Parameters<typeof StyledSelect>[0]>): string[] => {
        cleanup()
        render(
            <StyledSelect dataTest='s' value='' {...props}>
                <StyledSelectItem value='a'>A</StyledSelectItem>
            </StyledSelect>,
        )
        fireEvent.click(screen.getByTestId('s'))
        // jsdom has no top layer, so the popover listbox reads as hidden to `getByRole`.
        return classesOf(screen.getByRole('listbox', { hidden: true }))
    }

    it('keeps zero side padding without a menu class, also under a root `pl-2`', () => {
        expect(openListbox({})).toEqual(expect.arrayContaining(['ui:pl-0', 'ui:pr-0']))
        // The root className stays on the root; it never reaches the listbox.
        expect(openListbox({ className: 'h-10 pl-2' })).toEqual(expect.arrayContaining(['ui:pl-0', 'ui:pr-0']))
    })

    it('drops only the side a MenuProps class pads', () => {
        const left = openListbox({ MenuProps: { className: 'pl-2' } })
        expect(left).not.toContain('ui:pl-0')
        expect(left).toContain('ui:pr-0')
        expect(left).toContain('pl-2')
        const both = openListbox({ MenuProps: { className: 'px-2' } })
        expect(both).not.toContain('ui:pl-0')
        expect(both).not.toContain('ui:pr-0')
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

describe('FormLabel — text colour', () => {
    const label = (className?: string): Element | null =>
        markup(<FormLabel className={className}>Navn</FormLabel>).querySelector('label')

    it("keeps MUI's grey without a consumer colour", () => {
        expect(classesOf(label())).toContain('ui:text-[rgba(0,0,0,0.6)]')
        expect(classesOf(label('text-sm text-left'))).toContain('ui:text-[rgba(0,0,0,0.6)]')
    })

    it('drops it for `text-delta-800` / `text-black`, keeping the font size', () => {
        for (const className of ['text-delta-800', 'text-black']) {
            const classes = classesOf(label(className))
            expect(classes, className).not.toContain('ui:text-[rgba(0,0,0,0.6)]')
            expect(classes, className).toContain('ui:text-[1rem]')
        }
    })
})

describe('StyledFormControlLabel — text colour', () => {
    const root = (props: Partial<Parameters<typeof StyledFormControlLabel>[0]>): Element | null =>
        markup(<StyledFormControlLabel control={<input type='checkbox' />} label='Vis alle' {...props} />).querySelector(
            'label',
        )

    it('keeps the body colour without a consumer colour', () => {
        expect(classesOf(root({}))).toContain('ui:text-delta-700')
        expect(classesOf(root({ className: 'ui:w-fit text-sm' }))).toContain('ui:text-delta-700')
    })

    it('drops it for `text-delta-800`', () => {
        const classes = classesOf(root({ className: 'text-delta-800' }))
        expect(classes).not.toContain('ui:text-delta-700')
        expect(classes).toContain('text-delta-800')
    })

    it('keeps the disabled grey on the label text', () => {
        const element = root({ disabled: true, className: 'text-delta-800' })
        expect(classesOf(element?.querySelector('label > span:last-child > span') ?? null)).toContain('ui:text-delta-300')
    })
})

describe('StyledDialogFooter — z-index', () => {
    const footer = (props: Partial<Parameters<typeof StyledDialogFooter>[0]>): Element | null =>
        markup(<StyledDialogFooter primaryAction={{ label: 'Lagre' }} {...props} />).querySelector('[data-dialog-footer]')

    it('keeps the fixed layer without a consumer z-index', () => {
        expect(classesOf(footer({ fixed: true }))).toEqual(expect.arrayContaining(['ui:sticky', 'ui:z-1']))
        expect(classesOf(footer({}))).not.toContain('ui:z-1')
    })

    it('drops it for `z-10`, keeping sticky', () => {
        const classes = classesOf(footer({ fixed: true, className: 'z-10' }))
        expect(classes).not.toContain('ui:z-1')
        expect(classes).toEqual(expect.arrayContaining(['ui:sticky', 'z-10']))
    })
})

describe('StyledDialogContent — overflow, padding and dividers', () => {
    const content = (props: Parameters<typeof StyledDialogContent>[0]): Element | null =>
        markup(<StyledDialogContent {...props}>body</StyledDialogContent>).querySelector('[data-dialog-content]')
    const PADDING = ['ui:pl-6', 'ui:pr-6', 'ui:pt-4', 'ui:pb-4']

    it('keeps overflow, padding and both dividers without a consumer override', () => {
        expect(classesOf(content({}))).toEqual(expect.arrayContaining(['ui:overflow-auto', ...PADDING]))
        expect(classesOf(content({}))).not.toContain('ui:border-t')
        expect(classesOf(content({ dividers: true }))).toEqual(
            expect.arrayContaining(['ui:border-t', 'ui:border-b', 'ui:border-solid', 'ui:border-[rgba(0,0,0,0.12)]']),
        )
    })

    it('drops overflow for `overflow-hidden`', () => {
        const classes = classesOf(content({ className: 'overflow-hidden' }))
        expect(classes).not.toContain('ui:overflow-auto')
        expect(classes).toEqual(expect.arrayContaining(PADDING))
    })

    it('drops only the padding side a consumer sets', () => {
        const bottom = classesOf(content({ className: 'pb-2' }))
        expect(bottom).not.toContain('ui:pb-4')
        expect(bottom).toEqual(expect.arrayContaining(['ui:pl-6', 'ui:pr-6', 'ui:pt-4']))
        const all = classesOf(content({ className: 'p-4 pb-2' }))
        for (const side of PADDING) expect(all).not.toContain(side)
    })

    it('drops only the divider width a consumer sets, keeping the colour', () => {
        const classes = classesOf(content({ dividers: true, className: 'border-b border-delta-200' }))
        expect(classes).not.toContain('ui:border-b')
        expect(classes).toEqual(expect.arrayContaining(['ui:border-t', 'ui:border-solid', 'ui:border-[rgba(0,0,0,0.12)]']))
        // A colour alone is not a width.
        expect(classesOf(content({ dividers: true, className: 'border-delta-200' }))).toEqual(
            expect.arrayContaining(['ui:border-t', 'ui:border-b']),
        )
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
