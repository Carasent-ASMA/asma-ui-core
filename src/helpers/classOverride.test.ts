import { describe, expect, it } from 'vitest'
import { consumerOverrides } from './classOverride'

describe('consumerOverrides — reliable overrides without tailwind-merge', () => {
    it('is false for empty / undefined className', () => {
        expect(consumerOverrides(undefined, 'padding')).toBe(false)
        expect(consumerOverrides('', 'padding-x')).toBe(false)
        expect(consumerOverrides('flex items-center', 'padding')).toBe(false)
        expect(consumerOverrides('   ', 'text-color')).toBe(false)
    })

    it('reads classes with surrounding and repeated whitespace', () => {
        expect(consumerOverrides('  mt-2\n  hidden  ', 'display')).toBe(true)
    })

    describe('padding (any axis)', () => {
        it('matches every padding utility incl. the p- shorthand', () => {
            for (const c of ['p-4', 'px-0', 'py-2', 'pt-1', 'pr-3', 'pb-2', 'pl-4', 'ps-2', 'pe-2']) {
                expect(consumerOverrides(c, 'padding')).toBe(true)
            }
        })
        it('matches with surrounding classes and the ! important prefix', () => {
            expect(consumerOverrides('flex px-0 gap-2', 'padding')).toBe(true)
            expect(consumerOverrides('w-fit p-4!', 'padding')).toBe(true)
        })
        it('does not match margin or unrelated classes', () => {
            expect(consumerOverrides('mx-2 gap-1', 'padding')).toBe(false)
        })
    })

    describe('padding-x (horizontal-affecting only)', () => {
        it('matches p-, px-, pl-, pr-, ps-, pe-', () => {
            for (const c of ['p-4', 'px-0', 'pl-2', 'pr-2', 'ps-1', 'pe-1']) {
                expect(consumerOverrides(c, 'padding-x')).toBe(true)
            }
        })
        it('does NOT match vertical-only padding', () => {
            for (const c of ['py-2', 'pt-1', 'pb-3']) {
                expect(consumerOverrides(c, 'padding-x')).toBe(false)
            }
        })
    })

    describe('padding-y (vertical-affecting only)', () => {
        it('matches p-, py-, pt-, pb-', () => {
            for (const c of ['p-4', 'py-2', 'pt-1', 'pb-3']) {
                expect(consumerOverrides(c, 'padding-y')).toBe(true)
            }
        })
        it('does NOT match horizontal-only padding', () => {
            for (const c of ['px-0', 'pl-2', 'pr-2']) {
                expect(consumerOverrides(c, 'padding-y')).toBe(false)
            }
        })
    })

    describe('margin / width / display', () => {
        it('matches margin incl. the negative -m prefix', () => {
            expect(consumerOverrides('-mt-2', 'margin')).toBe(true)
            expect(consumerOverrides('mx-auto', 'margin')).toBe(true)
            expect(consumerOverrides('px-2', 'margin')).toBe(false)
        })
        it('matches width utilities', () => {
            expect(consumerOverrides('w-fit', 'width')).toBe(true)
            expect(consumerOverrides('w-full', 'width')).toBe(true)
            expect(consumerOverrides('min-w-0', 'width')).toBe(false)
        })
        it('matches max-width utilities', () => {
            expect(consumerOverrides('max-w-fit', 'max-width')).toBe(true)
            expect(consumerOverrides('max-w-full', 'max-width')).toBe(true)
            expect(consumerOverrides('w-fit max-w-xs', 'max-width')).toBe(true)
            expect(consumerOverrides('w-full', 'max-width')).toBe(false)
        })
        it('matches display utilities as whole words only', () => {
            expect(consumerOverrides('flex items-center', 'display')).toBe(true)
            expect(consumerOverrides('grid', 'display')).toBe(true)
            expect(consumerOverrides('hidden', 'display')).toBe(true)
            expect(consumerOverrides('inline-flex', 'display')).toBe(true)
            // not a display class, just shares a prefix
            expect(consumerOverrides('flex-col gap-2', 'display')).toBe(false)
            expect(consumerOverrides('table-fixed', 'display')).toBe(false)
        })
    })

    describe('per-side padding', () => {
        it('padding-top matches p-, py-, pt- only', () => {
            for (const c of ['p-4', 'py-2', 'pt-1']) expect(consumerOverrides(c, 'padding-top')).toBe(true)
            for (const c of ['pb-2', 'px-4', 'pl-2', 'pr-2']) expect(consumerOverrides(c, 'padding-top')).toBe(false)
        })
        it('padding-bottom matches p-, py-, pb- only', () => {
            for (const c of ['p-4', 'py-2', 'pb-1']) expect(consumerOverrides(c, 'padding-bottom')).toBe(true)
            for (const c of ['pt-2', 'px-4', 'pl-2', 'pr-2']) expect(consumerOverrides(c, 'padding-bottom')).toBe(false)
        })
        it('padding-left matches p-, px-, pl-, ps- only', () => {
            for (const c of ['p-4', 'px-6', 'pl-0', 'ps-2']) expect(consumerOverrides(c, 'padding-left')).toBe(true)
            for (const c of ['pr-3', 'pe-2', 'py-2', 'pt-1']) expect(consumerOverrides(c, 'padding-left')).toBe(false)
        })
        it('padding-right matches p-, px-, pr-, pe- only', () => {
            for (const c of ['p-4', 'px-6', 'pr-3', 'pe-2']) expect(consumerOverrides(c, 'padding-right')).toBe(true)
            for (const c of ['pl-0', 'ps-2', 'py-2', 'pb-1']) expect(consumerOverrides(c, 'padding-right')).toBe(false)
        })
    })

    describe('height / size', () => {
        it('matches h- and size- utilities', () => {
            for (const c of ['h-4', 'h-[50px]', 'h-full', 'size-6', 'size-full']) {
                expect(consumerOverrides(c, 'height')).toBe(true)
            }
        })
        it('does not match min/max height or the hidden display class', () => {
            for (const c of ['min-h-10', 'max-h-80', 'hidden', 'w-4']) {
                expect(consumerOverrides(c, 'height')).toBe(false)
            }
        })
        it('counts size- as a width too', () => {
            expect(consumerOverrides('size-8', 'width')).toBe(true)
            expect(consumerOverrides('size-8', 'max-width')).toBe(false)
        })
    })

    describe('display (extended)', () => {
        it('reads a trailing ! important marker', () => {
            expect(consumerOverrides('hidden!', 'display')).toBe(true)
            expect(consumerOverrides('!flex', 'display')).toBe(true)
        })
        it('matches inline-grid and flow-root', () => {
            expect(consumerOverrides('inline-grid', 'display')).toBe(true)
            expect(consumerOverrides('flow-root', 'display')).toBe(true)
        })
    })

    describe('position', () => {
        it('matches each position keyword as a whole word', () => {
            for (const c of ['static', 'fixed', 'absolute', 'relative', 'sticky top-0']) {
                expect(consumerOverrides(c, 'position')).toBe(true)
            }
        })
        it('does not match look-alikes', () => {
            // `bg-fixed` is background-attachment; `inset-0` / `top-0` are offsets, not a position.
            for (const c of ['bg-fixed', 'inset-0', 'top-0', 'sticky-header']) {
                expect(consumerOverrides(c, 'position')).toBe(false)
            }
        })
    })

    describe('gap / overflow / z-index', () => {
        it('gap matches gap-, gap-x-, gap-y-', () => {
            for (const c of ['gap-2', 'gap-x-6', 'gap-y-1']) expect(consumerOverrides(c, 'gap')).toBe(true)
            for (const c of ['space-x-2', 'grid-cols-2']) expect(consumerOverrides(c, 'gap')).toBe(false)
        })
        it('overflow matches overflow-* but not the v3 text-overflow alias', () => {
            for (const c of ['overflow-hidden', 'overflow-x-auto', 'overflow-y-scroll', 'overflow-visible']) {
                expect(consumerOverrides(c, 'overflow')).toBe(true)
            }
            for (const c of ['overflow-ellipsis', 'text-ellipsis', 'truncate']) {
                expect(consumerOverrides(c, 'overflow')).toBe(false)
            }
        })
        it('z-index matches z- incl. the negative -z- prefix', () => {
            for (const c of ['z-10', 'z-[1300]', '-z-1', 'z-auto']) expect(consumerOverrides(c, 'z-index')).toBe(true)
            for (const c of ['size-4', 'zoom-in']) expect(consumerOverrides(c, 'z-index')).toBe(false)
        })
    })

    describe('text-color (text-* is overloaded)', () => {
        it('matches colour utilities', () => {
            for (const c of [
                'text-error-500',
                'text-delta-800',
                'text-gama-500',
                'text-black',
                'text-white',
                'text-transparent',
                'text-current',
                'text-inherit',
                'text-red-500/50',
                'text-[#e10700]',
                'text-[rgb(0,0,0)]',
                'text-[rgba(0,0,0,0.6)]',
                'text-[color:var(--colors-delta-800)]',
                'text-[var(--colors-delta-800)]',
                'text-(--my-colour)',
            ]) {
                expect(consumerOverrides(c, 'text-color'), c).toBe(true)
            }
        })
        it('does not match font size, alignment, overflow, wrapping or shadow', () => {
            for (const c of [
                'text-xs',
                'text-sm',
                'text-base',
                'text-lg',
                'text-xl',
                'text-2xl',
                'text-9xl',
                'text-sm/6',
                'text-base/[24px]',
                'text-[14px]',
                'text-[1.25rem]',
                'text-[.875rem]',
                'text-[length:var(--font-size-sm)]',
                'text-[calc(1rem+2px)]',
                'text-(length:--my-size)',
                'text-left',
                'text-center',
                'text-right',
                'text-justify',
                'text-start',
                'text-end',
                'text-ellipsis',
                'text-clip',
                'text-wrap',
                'text-nowrap',
                'text-balance',
                'text-pretty',
                'text-shadow-sm',
            ]) {
                expect(consumerOverrides(c, 'text-color'), c).toBe(false)
            }
        })
        it('finds the colour among size/alignment classes', () => {
            expect(consumerOverrides('text-sm text-left font-medium text-error-500', 'text-color')).toBe(true)
            expect(consumerOverrides('text-sm text-left font-medium', 'text-color')).toBe(false)
        })
        it('ignores a variant colour: only a base class gates a base default', () => {
            for (const c of [
                'hover:text-gama-500',
                'aria-disabled:text-delta-300',
                'md:text-black',
                'group-hover:text-white',
            ]) {
                expect(consumerOverrides(c, 'text-color'), c).toBe(false)
            }
        })
    })

    describe('background (bg-* is overloaded)', () => {
        it('matches colour utilities', () => {
            for (const c of [
                'bg-white',
                'bg-black',
                'bg-transparent',
                'bg-gray-100',
                'bg-delta-200',
                'bg-gama-25',
                'bg-black/50',
                'bg-[#bdbdbd]',
                'bg-[rgb(0,0,0)]',
                'bg-[color:var(--colors-delta-50)]',
                'bg-[var(--colors-delta-50)]',
                'bg-(--my-colour)',
            ]) {
                expect(consumerOverrides(c, 'background'), c).toBe(true)
            }
        })
        it('does not match size, position, repeat, attachment, image, clip, origin, blend or opacity', () => {
            for (const c of [
                'bg-cover',
                'bg-contain',
                'bg-auto',
                'bg-center',
                'bg-top',
                'bg-bottom',
                'bg-left',
                'bg-right',
                'bg-left-top',
                'bg-top-left',
                'bg-no-repeat',
                'bg-repeat',
                'bg-repeat-x',
                'bg-fixed',
                'bg-local',
                'bg-scroll',
                'bg-none',
                'bg-gradient-to-r',
                'bg-gradient-to-tl',
                'bg-linear-to-r',
                'bg-linear-45',
                'bg-radial',
                'bg-conic-180',
                'bg-clip-text',
                'bg-origin-border',
                'bg-blend-multiply',
                'bg-opacity-50',
                'bg-size-[auto_100px]',
                'bg-position-[center_top]',
                'bg-[url(/img.png)]',
                'bg-[image:var(--x)]',
                'bg-[length:200px_100px]',
                'bg-[linear-gradient(to_top,var(--colors-delta-200)_1px,transparent_1px)]',
            ]) {
                expect(consumerOverrides(c, 'background'), c).toBe(false)
            }
        })
        it('ignores a variant colour, including hover', () => {
            for (const c of ['hover:bg-gama-50', 'focus:bg-white', 'data-[pressed]:bg-gama-200']) {
                expect(consumerOverrides(c, 'background'), c).toBe(false)
            }
        })
    })

    describe('hover-background (variant-aware)', () => {
        it('matches a hover: background colour', () => {
            for (const c of ['hover:bg-gama-50', 'hover:!bg-gama-50', 'hover:bg-gama-50!', 'hover:bg-[#f0f2f4]']) {
                expect(consumerOverrides(c, 'hover-background'), c).toBe(true)
            }
        })
        it('does not match a base background, another variant or a non-colour hover bg', () => {
            for (const c of [
                'bg-gama-50',
                'focus:bg-gama-50',
                'group-hover:bg-gama-50',
                'hover:bg-cover',
                'hover:text-gama-500',
            ]) {
                expect(consumerOverrides(c, 'hover-background'), c).toBe(false)
            }
        })
    })

    describe('border-top / border-bottom (border-* is overloaded: widths only)', () => {
        it('border-top matches a width on every side, the top or the y axis', () => {
            for (const c of [
                'border',
                'border-0',
                'border-2',
                'border-[3px]',
                'border-[.5px]',
                'border-[length:var(--w)]',
                'border-(length:--w)',
                'border-t',
                'border-t-0',
                'border-t-2',
                'border-t-[3px]',
                'border-y',
                'border-y-0',
                'border-t!',
                '!border-t',
            ]) {
                expect(consumerOverrides(c, 'border-top'), c).toBe(true)
            }
        })
        it('border-bottom matches a width on every side, the bottom or the y axis', () => {
            for (const c of ['border', 'border-2', 'border-b', 'border-b-0', 'border-b-[2px]', 'border-y', 'border-y-2']) {
                expect(consumerOverrides(c, 'border-bottom'), c).toBe(true)
            }
        })
        it('keeps the sides apart', () => {
            for (const c of ['border-b', 'border-b-2', 'border-x', 'border-l', 'border-r', 'border-s', 'border-e']) {
                expect(consumerOverrides(c, 'border-top'), c).toBe(false)
            }
            for (const c of ['border-t', 'border-t-0', 'border-x-2', 'border-l', 'border-r-0']) {
                expect(consumerOverrides(c, 'border-bottom'), c).toBe(false)
            }
        })
        it('does not match a colour, a style, collapse or spacing', () => {
            for (const c of [
                'border-delta-200',
                'border-black/50',
                'border-transparent',
                'border-[#e10700]',
                'border-[rgba(0,0,0,0.12)]',
                'border-[var(--colors-delta-200)]',
                'border-(--my-colour)',
                'border-t-delta-200',
                'border-t-[#fff]',
                'border-b-delta-200',
                'border-y-gama-500',
                'border-solid',
                'border-dashed',
                'border-none',
                'border-hidden',
                'border-collapse',
                'border-separate',
                'border-spacing-2',
            ]) {
                expect(consumerOverrides(c, 'border-top'), c).toBe(false)
                expect(consumerOverrides(c, 'border-bottom'), c).toBe(false)
            }
        })
        it('finds the width among colour classes and ignores a variant width', () => {
            expect(consumerOverrides('border-b border-delta-200', 'border-bottom')).toBe(true)
            expect(consumerOverrides('border-b border-delta-200', 'border-top')).toBe(false)
            for (const c of ['hover:border-t', 'md:border-y', 'last:border-b-0']) {
                expect(consumerOverrides(c, 'border-top'), c).toBe(false)
                expect(consumerOverrides(c, 'border-bottom'), c).toBe(false)
            }
        })
    })

    // ASMA-9277: ui-core's own classes carry `ui:`; one ui-core component passing them to another
    // must gate the default the same way an app's unprefixed class does.
    describe('ui:-prefixed classes', () => {
        it('matches the same axes as the unprefixed class', () => {
            expect(consumerOverrides('ui:px-0', 'padding-x')).toBe(true)
            expect(consumerOverrides('ui:flex ui:py-2', 'padding-y')).toBe(true)
            expect(consumerOverrides('ui:-mt-2', 'margin')).toBe(true)
            expect(consumerOverrides('ui:w-full', 'width')).toBe(true)
            expect(consumerOverrides('ui:max-w-xs', 'max-width')).toBe(true)
            expect(consumerOverrides('ui:hidden', 'display')).toBe(true)
            expect(consumerOverrides('ui:sticky', 'position')).toBe(true)
            expect(consumerOverrides('ui:h-4', 'height')).toBe(true)
            expect(consumerOverrides('ui:text-error-500', 'text-color')).toBe(true)
            expect(consumerOverrides('ui:bg-white', 'background')).toBe(true)
            expect(consumerOverrides('ui:hover:bg-gama-50', 'hover-background')).toBe(true)
            expect(consumerOverrides('ui:pl-0', 'padding-left')).toBe(true)
            expect(consumerOverrides('ui:border-b', 'border-bottom')).toBe(true)
        })
        it('keeps the axis distinctions', () => {
            expect(consumerOverrides('ui:py-2', 'padding-x')).toBe(false)
            expect(consumerOverrides('ui:min-w-0', 'width')).toBe(false)
            expect(consumerOverrides('ui:flex-col', 'display')).toBe(false)
            expect(consumerOverrides('ui:text-sm', 'text-color')).toBe(false)
            expect(consumerOverrides('ui:bg-cover', 'background')).toBe(false)
            expect(consumerOverrides('ui:hover:bg-gama-50', 'background')).toBe(false)
            expect(consumerOverrides('ui:border-delta-200', 'border-bottom')).toBe(false)
        })
    })
})
