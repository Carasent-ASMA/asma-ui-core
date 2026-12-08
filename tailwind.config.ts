import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'
import twConfigs from './tw-configs/twConfigs.json'

const boxShadow = twConfigs.boxShadow,
    animation = twConfigs.animation,
    keyframes = twConfigs.keyframes,
    fontFamily = twConfigs.fontFamily,
    width = twConfigs.width,
    maxWidth = twConfigs.maxWidth

/* The published CSS reaches every app on the page as unlayered `!important` rules, so the package
 * build (`ASMA_UI_CORE_LIBRARY_BUILD=1`) leaves out classes that only stories and tests use. A story's
 * `grid-cols-1` beat the apps' layered `tablet:grid-cols-*` and stacked workspace columns (ASMA-8701).
 * Storybook, VRT and the vitest projects still scan everything. The 14 explicit app-compat classes in
 * `src/styles/index.css` are kept on purpose; see `docs/app-compat-utilities.md` (ASMA-9228). */
const STORY_AND_TEST_SOURCES = [
    '!src/**/*.stories.{js,jsx,ts,tsx}',
    '!src/**/story/**',
    '!src/**/stories/**',
    '!src/**/*.test.{js,jsx,ts,tsx}',
    '!src/test-utils/**',
]
const isLibraryBuild = process.env['ASMA_UI_CORE_LIBRARY_BUILD'] === '1'

export default {
    // mode: 'jit',
    important: true,
    future: {
        // `hover:` / `group-hover:` / `peer-hover:` only where a real pointer hovers (`(hover: hover)
        // and (pointer: fine)`). On a touch screen the browser keeps an emulated pointer at the last
        // tap: when a picker or menu closed on a tap, the element underneath took the hover style and
        // kept it (ASMA-8468). v4 IGNORES `future`, so the behaviour is redefined with
        // `@custom-variant hover` in `src/styles/index.css`; both stay until the team decides.
        hoverOnlyWhenSupported: true,
    },
    blocklist: ['rotate-180'],
    content: ['src/**/*.{js,jsx,ts,tsx}', ...(isLibraryBuild ? STORY_AND_TEST_SOURCES : [])],
    theme: {
        fontFamily,
        extend: {
            colors: { ...twConfigs.colors },
            boxShadow,
            animation,
            keyframes,
            width,
            maxWidth,
        },
    },
    darkMode: 'media',
    // Preflight and the scrollbar plugin live in `src/styles/index.css` (`@plugin
    // 'tailwind-scrollbar'`); v4 does not read them from here.
    plugins: [
        /* `max-xs:` — below xs (320px), narrower than any phone, e.g. a 320px window at 200% zoom
         * (WCAG 1.4.10, ASMA-8630).
         * - Strictly below 320px: `max-[320px]:` would also match 320px.
         * - Skips content inside table cells: tables scroll horizontally instead.
         * - `theme` layer: beats apps' `!important` utilities in the later `utilities` layer. */
        plugin(({ addVariant }) => {
            addVariant(
                'max-xs',
                "@layer theme { @media not all and (min-width: 320px) { &:not(:is(td, th, [role='cell'], [role='gridcell'], [role='columnheader'], [role='rowheader']) *) } }",
            )
            /* Dialog header switches at 744px (Figma), not Tailwind's `md` (768). Each side is its
             * own variant, so a micro-app's later `.py-3` cannot shrink the desktop header.
             * 743.98, not 744: `(width<=744px)` would also match the desktop query. */
            addVariant('max-dialog', '@media (width<=743.98px)')
            addVariant('dialog', '@media (width>=744px)')
        }),
    ],
} satisfies Config
