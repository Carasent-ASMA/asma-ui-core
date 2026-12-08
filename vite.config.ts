import { readFileSync, readdirSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
/// <reference types="vitest/config" />
import { defineConfig } from 'vitest/config'
import dts from 'vite-plugin-dts'
import packageJson from './package.json'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { createScopedNameGenerator } from './scripts/css-module-name.mjs'

interface AssetEmitterContext {
    emitFile: (file: { type: 'asset'; fileName: string; source: string }) => void
}

const externalPackages = new Set([
    ...Object.keys(packageJson.peerDependencies ?? {}),
    ...Object.keys(packageJson.dependencies ?? {}),
    'react/jsx-runtime',
    'react/jsx-dev-runtime',
])

const isExternalPackage = (id: string) => {
    for (const packageName of externalPackages) {
        if (id === packageName || id.startsWith(`${packageName}/`)) {
            return true
        }
    }

    return false
}

const iconsSourceDirectory = resolve('src', 'components', 'icons')

const collectIconDirectoryNames = (directory: string): string[] => {
    return readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((entryName) => readdirSync(resolve(directory, entryName)).includes('index.ts'))
        .sort()
}

const createJavascriptWrapperSource = (indexFilePath: string): string => {
    const source = readFileSync(indexFilePath, 'utf8')

    return source.replace(/from\s+(['"])(\.\/[^'"]+)\1/g, 'from $1$2.js$1')
}

const emitIconCompatibilityAssets = () => ({
    name: 'emit-icon-compatibility-assets',
    generateBundle(this: AssetEmitterContext) {
        this.emitFile({
            type: 'asset',
            fileName: 'style.css',
            source: '@import "./asma-ui-core.css";\n',
        })

        this.emitFile({
            type: 'asset',
            fileName: 'components/icons/index.js',
            source: createJavascriptWrapperSource(resolve(iconsSourceDirectory, 'index.ts')),
        })

        for (const iconDirectoryName of collectIconDirectoryNames(iconsSourceDirectory)) {
            const iconIndexFilePath = resolve(iconsSourceDirectory, iconDirectoryName, 'index.ts')

            this.emitFile({
                type: 'asset',
                fileName: relative(resolve('src'), iconIndexFilePath).replace(/\.ts$/, '.js'),
                source: createJavascriptWrapperSource(iconIndexFilePath),
            })
        }
    },
})

/** Minimal structural subset of PostCSS's `Root`/`Rule`/`Declaration`, so this file needs no `postcss` dependency. */
interface PostcssDeclaration {
    prop: string
    value: string
    remove: () => void
    clone: (overrides?: { prop?: string; value?: string }) => PostcssDeclaration
}

interface PostcssRule {
    selector: string
    walkDecls: (callback: (declaration: PostcssDeclaration) => void) => void
    append: (declaration: PostcssDeclaration) => unknown
}

interface PostcssRoot {
    walkDecls: (callback: (declaration: PostcssDeclaration) => void) => void
    walkRules: (callback: (rule: PostcssRule) => void) => void
}

/**
 * v3 ran with `corePlugins.preflight: false`, so a width utility (`border`, `border-b`, `border-t`,
 * `border-x`, …) emitted only `border-*-width` and drew nothing — `border-style` kept its initial
 * `none`. Tailwind v4 also emits `border-style: var(--tw-border-style)` (default `solid`) from the
 * same utilities, which paints 1px hairlines and adds 1px to every auto-sized box. That is a
 * production change, not a Storybook one: Ad Voca has a global `*{border:0 solid}` reset, the shell
 * (`shell/asma-app-shell/src/styles/index.scss`) has none, and the committed VRT baselines were
 * captured against v3. Dropping only the generated `var(--tw-border-style)` declarations restores
 * v3 rendering everywhere while keeping every explicit style intact (`border-solid`,
 * `border-dashed`, `border-none`, and our custom `border-*-solid` utilities all emit a literal).
 *
 * Remove this shim once the team adopts v4 border behaviour and re-baselines.
 */
const GENERATED_BORDER_STYLE_PROPERTY = /^border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?-style$/

const stripGeneratedBorderStyles = {
    postcssPlugin: 'asma-strip-generated-border-style',
    Once(root: PostcssRoot) {
        root.walkDecls((declaration) => {
            if (!GENERATED_BORDER_STYLE_PROPERTY.test(declaration.prop)) return
            // PostCSS keeps `!important` on the declaration, not in `value`, so this covers both.
            if (declaration.value.trim() !== 'var(--tw-border-style)') return
            declaration.remove()
        })
    },
}

/**
 * `space-y-*` / `space-x-*` are the second place where v4 assumes preflight reset every margin.
 * v3 spaced the *following* siblings (`> :not([hidden]) ~ :not([hidden])`) with `margin-top` /
 * `margin-left`; v4 spaces every child except the last with `margin-block-end` **and** pins
 * `margin-block-start: 0`, so the user-agent margins of `<p>`/`<ul>`/`<li>` — still present because
 * preflight is off — stop collapsing as they did. A `space-y-2` card holding a `<p>` and a `<ul>`
 * grows by 64px (DataDisplay/AIDisclosure "Documentation"). Rewriting the generated rule back to
 * v3's selector and margin sides restores the baselines; for children without margins the two
 * forms are already equivalent, so nothing else moves.
 *
 * Remove this shim together with the border-style one.
 */
const restoreV3SpaceBetween = {
    postcssPlugin: 'asma-restore-v3-space-between',
    Once(root: PostcssRoot) {
        root.walkRules((rule) => {
            // `.ui\:space-y-2`: every utility carries the `ui:` prefix (ASMA-9277).
            const axis = /\.ui\\:-?space-([xy])-/.exec(rule.selector)?.[1]
            if (axis !== 'y' && axis !== 'x') return
            if (!rule.selector.includes(':not(:last-child)')) return

            const [blockStart, blockEnd, start, end] =
                axis === 'y'
                    ? ['margin-block-start', 'margin-block-end', 'margin-top', 'margin-bottom']
                    : ['margin-inline-start', 'margin-inline-end', 'margin-left', 'margin-right']

            let startOffset: PostcssDeclaration | undefined
            let endOffset: PostcssDeclaration | undefined
            rule.walkDecls((declaration) => {
                if (declaration.prop === blockStart) startOffset = declaration
                if (declaration.prop === blockEnd) endOffset = declaration
            })
            if (!startOffset || !endOffset) return

            // v3: margin-top = spacing * (1 - reverse) (v4's block-end), margin-bottom = spacing * reverse
            rule.append(endOffset.clone({ prop: start }))
            rule.append(startOffset.clone({ prop: end }))
            startOffset.remove()
            endOffset.remove()
            rule.selector = rule.selector.replace(':not(:last-child)', ':not([hidden]) ~ :not([hidden])')
            // v4 wraps the rule in `:where()`, which zeroes its specificity so a margin utility such
            // as `m-0` wins. v3's selector took precedence over those utilities; drop the wrapper so
            // the cascade order matches master (e.g. StyledFormControlLabel's `m-0` inside a
            // `space-y-2` panel).
            const unwrapped = /^:where\((.*)\)$/.exec(rule.selector)
            if (unwrapped?.[1]) rule.selector = unwrapped[1]
        })
    },
}

/*
 * The shims below exist because `dist/style.css` never renders alone in production. Until every micro
 * app upgrades, pinned v3 ui-core copies (and richeditor's v3 utilities) still style the unprefixed
 * class names on the page and set v3 values on Tailwind's shared `--tw-*` properties. Since ASMA-9277
 * this copy's own utilities are `ui:`-prefixed and no longer match app markup, but they read the same
 * `--tw-*` properties, so the v3 values are still restored here.
 */

/**
 * v3 drew `translate-*`, `rotate-*` and `scale-*` through one `transform` declaration; v4 moved them
 * to the separate `translate`, `rotate` and `scale` properties. Next to a v3 copy, an element gets
 * both and moves twice: the vertical Slider's tick labels sat 12px below their dots in Ad Voca, and
 * a Badge would sit a full half-size off its corner. Writing the v3 `transform` back makes both
 * copies set the same property to the same value. The fallbacks cover `--tw-rotate` and
 * `--tw-skew-*`, which v4 never sets. v4 also writes scales as percentages (`75%`) where v3 wrote
 * numbers (`.75`); they are converted so both copies agree.
 *
 * Remove once no app ships a v3 ui-core copy. asma-ui-richeditor bundles its own v3 utilities too, so
 * it has to migrate as well.
 */
const V3_TRANSFORM =
    'translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0)) rotate(var(--tw-rotate, 0)) ' +
    'skewX(var(--tw-skew-x, 0)) skewY(var(--tw-skew-y, 0)) scaleX(var(--tw-scale-x, 1)) scaleY(var(--tw-scale-y, 1))'

const restoreV3TransformUtilities = {
    postcssPlugin: 'asma-restore-v3-transform-utilities',
    Once(root: PostcssRoot) {
        root.walkRules((rule) => {
            rule.walkDecls((declaration) => {
                const value = declaration.value.trim()
                if (/^--tw-scale-[xyz]$/.test(declaration.prop) && value.endsWith('%')) {
                    declaration.value = String(Number.parseFloat(value) / 100)
                } else if (declaration.prop === 'translate' && value === 'var(--tw-translate-x) var(--tw-translate-y)') {
                    declaration.prop = 'transform'
                    declaration.value = V3_TRANSFORM
                } else if (declaration.prop === 'scale' && value === 'var(--tw-scale-x) var(--tw-scale-y)') {
                    declaration.prop = 'transform'
                    declaration.value = V3_TRANSFORM
                } else if (declaration.prop === 'transform' && value.includes('var(--tw-rotate-x,)')) {
                    // `transform`, `transform-cpu` and `transform-gpu`: v4 composes function-valued variables
                    // that a v3 copy's numeric `--tw-skew-x: 0` makes invalid (computed `none`, which also
                    // drops a `scale-*` on the same element). v3 wrote the full composite; `-gpu` used translate3d.
                    declaration.value = value.startsWith('translateZ(0)')
                        ? V3_TRANSFORM.replace(/^translate\((.+?)\) /, 'translate3d($1, 0) ')
                        : V3_TRANSFORM
                } else if (declaration.prop === 'rotate' && /\.ui\\:-?rotate-/.test(rule.selector)) {
                    rule.append(declaration.clone({ prop: 'transform', value: V3_TRANSFORM }))
                    declaration.prop = '--tw-rotate'
                }
            })
        })
    },
}

/**
 * v4's `leading-*` also sets `--tw-leading`, and its `text-*` reads it. v3 set neither, so a v3
 * `text-*` and a `leading-*` simply competed by order. A copy that keeps the variable reaches into
 * other apps' rules too: the chat app ships a layered `!important` `.text-base` that reads
 * `--tw-leading`, so in Ad Opus every multiline input field lost 1px per row and the editor's
 * questionnaires shifted 2px per field. Dropping the variable restores v3's line heights everywhere.
 *
 * Remove together with the transform shim.
 */
const LEADING_FALLBACK = /^var\(--tw-leading,(.+)\)$/

const restoreV3LineHeightUtilities = {
    postcssPlugin: 'asma-restore-v3-line-height-utilities',
    Once(root: PostcssRoot) {
        root.walkRules((rule) => {
            const leadingVariables: PostcssDeclaration[] = []
            let setsLineHeight = false
            rule.walkDecls((declaration) => {
                if (declaration.prop === '--tw-leading') leadingVariables.push(declaration)
                if (declaration.prop !== 'line-height') return
                setsLineHeight = true
                const fallback = LEADING_FALLBACK.exec(declaration.value.trim())?.[1]
                if (fallback) declaration.value = fallback.trim()
            })
            // Only utilities that also set `line-height`: the defaults block's `--tw-leading: initial` is harmless.
            if (setsLineHeight) leadingVariables.forEach((declaration) => declaration.remove())
        })
    },
}

/**
 * v3's bare `outline` set only `outline-style: solid`; v4's also sets `outline-width: 1px`. No component
 * uses the class (the scanner takes the word from comments), but every app copy ships it as an
 * unlayered `!important` rule, and apps pair it with their own width: `outline outline-2` on the
 * selected chat thread card, the directory versions table and the CRM time widget drew 1px instead of
 * 2px whenever a v4 copy loaded after the app's stylesheet. Writing v3's rule back keeps the width the app's.
 *
 * Remove together with the transform shim.
 */
const BARE_OUTLINE_UTILITY = /\.(?:[\w-]+\\:)*outline(?![\w\\-])/

const restoreV3BareOutlineUtility = {
    postcssPlugin: 'asma-restore-v3-bare-outline-utility',
    Once(root: PostcssRoot) {
        root.walkRules((rule) => {
            if (!BARE_OUTLINE_UTILITY.test(rule.selector)) return
            rule.walkDecls((declaration) => {
                if (declaration.prop === 'outline-style' && declaration.value.trim() === 'var(--tw-outline-style)') {
                    declaration.value = 'solid'
                } else if (declaration.prop === 'outline-width' && declaration.value.trim() === '1px') {
                    declaration.remove()
                }
            })
        })
    },
}

/**
 * The same for `outline-none`: v3 drew a 2px transparent outline 2px out, v4 sets `outline-style: none`.
 * The source writes `outline-hidden`, but the name still ships (a test comment uses the word, and the
 * v3 class list keeps `focus:outline-none`), and apps write `outline-none` next to their own focus
 * outline colour: with v4's `none` an unlayered `!important` copy hides that focus ring.
 *
 * Remove together with the transform shim.
 */
const OUTLINE_NONE_UTILITY = /\.(?:[\w-]+\\:)*outline-none(?![\w\\-])/

const restoreV3OutlineNoneUtility = {
    postcssPlugin: 'asma-restore-v3-outline-none-utility',
    Once(root: PostcssRoot) {
        root.walkRules((rule) => {
            if (!OUTLINE_NONE_UTILITY.test(rule.selector)) return
            let outlineStyle: PostcssDeclaration | undefined
            const generated: PostcssDeclaration[] = []
            rule.walkDecls((declaration) => {
                if (declaration.value.trim() !== 'none') return
                if (declaration.prop === 'outline-style') outlineStyle = declaration
                if (declaration.prop === 'outline-style' || declaration.prop === '--tw-outline-style') {
                    generated.push(declaration)
                }
            })
            if (!outlineStyle) return
            rule.append(outlineStyle.clone({ prop: 'outline', value: '2px solid transparent' }))
            rule.append(outlineStyle.clone({ prop: 'outline-offset', value: '2px' }))
            generated.forEach((declaration) => declaration.remove())
        })
    },
}

const currentDirectory =
    typeof import.meta.dirname !== 'undefined' ? import.meta.dirname : path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
    plugins: [
        react({
            jsxRuntime: 'automatic',
        }),
        tailwindcss(),
        dts({
            insertTypesEntry: true,
            //rollupTypes: true,
            exclude: [
                'node_modules/**/*',
                'src/stories/**',
                'src/datetime/stories/**',
                'src/table/stories/**',
                'src/components/icons/stories/**',
                'src/**/*.stories.tsx',
                'src/components/**/makeData.ts',
                // ASMA-8139: keep the keyboard/focus contract suite and its harness out of the
                // published types. Without this the tarball grows by a `.d.ts` per test file, which
                // works against ASMA-8135's tarball reduction. Scoped to the files this ticket adds
                // — the 13 pre-existing `*.test.d.ts` already in dist/ are a separate, older leak
                // and are deliberately left alone rather than fixed in a test-only PR.
                'src/**/*.interaction.test.tsx',
                'src/test-utils/**',
                'src/hooks/useRouteHeadingFocus.test.tsx',
                'src/table/helpers/tableRestoration.test.ts',
                // ASMA-7729: the forms adapter ships under its own entry; its tests must not leak
                // `.d.ts` files into the tarball (same tarball-reduction reason as ASMA-8139 above).
                'src/forms/**/*.test.ts',
                'src/forms/**/*.test.tsx',
            ],
        }),
    ],
    resolve: {
        alias: {
            src: path.resolve(currentDirectory, 'src'),
            'asma-ui-core': path.resolve(currentDirectory, 'src', 'index.ts'),
        },
    },
    css: {
        // ASMA-9277: content-independent module class names, so one ui-core stylesheet can style the
        // ui-core components of every release. See scripts/css-module-name.mjs.
        modules: {
            generateScopedName: createScopedNameGenerator(currentDirectory),
        },
        postcss: {
            plugins: [
                stripGeneratedBorderStyles,
                restoreV3SpaceBetween,
                restoreV3TransformUtilities,
                restoreV3LineHeightUtilities,
                restoreV3BareOutlineUtility,
                restoreV3OutlineNoneUtility,
            ],
        },
    },
    build: {
        minify: 'esbuild',
        lib: {
            entry: {
                index: resolve('src', 'index.ts'),
                'forms/index': resolve('src', 'forms', 'index.ts'),
            },
            name: 'asma-ui-core',
            formats: ['es'],
            fileName: (format) => `asma-ui-core.${format}.js`,
        },
        rollupOptions: {
            external: isExternalPackage,
            plugins: [emitIconCompatibilityAssets()],
            output: {
                entryFileNames: '[name].js',
                globals: {
                    react: 'React',
                    'react/jsx-runtime': 'react/jsx-runtime',
                    'react/jsx-dev-runtime': 'react/jsx-dev-runtime',
                    'react-dom': 'ReactDOM',
                },
                preserveModules: true,
                preserveModulesRoot: 'src',
            },
        },
    },
    test: {
        projects: [
            {
                extends: true,
                test: {
                    name: 'unit',
                    environment: 'node',
                    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
                    // ASMA-8139: the keyboard/focus contract suite is real-browser only (focus traps,
                    // roving tabindex and Tab order are exactly what a Node/jsdom env fakes worst). It
                    // matches the `*.test.tsx` include above, so keep it out of this project explicitly
                    // — it runs in the 'interaction' project below.
                    exclude: ['src/**/*.interaction.test.tsx'],
                },
            },
            {
                extends: true,
                plugins: [
                    storybookTest({
                        configDir: path.join(currentDirectory, '.storybook'),
                    }),
                ],
                test: {
                    name: 'storybook',
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright({}),
                        instances: [
                            {
                                browser: 'chromium',
                            },
                        ],
                    },
                },
            },
            {
                // ASMA-8139 keyboard & focus contract tests (WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 4.1.2,
                // 4.1.3). Same real Chromium as the storybook project, but it holds no stories: adding
                // stories would demand new VRT baselines (visual-tests/stories.spec.ts screenshots every
                // index.json entry) and, once ASMA-8136 lands, axe enforcement on every story it touches.
                // Components are mounted directly instead — see src/test-utils/renderInteraction.tsx.
                extends: true,
                // Every runtime dependency is pre-declared, not discovered lazily. Vitest's
                // browser-mode dep optimizer bundles what it finds in its first scan; a React-using
                // dependency imported later (react-day-picker, notistack, …) triggers a SECOND
                // optimize pass with a fresh `?v=` hash, and the module graph then holds two copies of
                // React — the renderer keeps one dispatcher while the newly bundled component reads
                // the other, which is null. That surfaces as "Cannot read properties of null (reading
                // 'useState'/'useId')" from whichever component happened to load late, i.e. an error
                // that points at the wrong file entirely. Listing them up front keeps it to one pass.
                resolve: { dedupe: ['react', 'react-dom'] },
                optimizeDeps: {
                    include: [
                        'react',
                        'react/jsx-runtime',
                        'react/jsx-dev-runtime',
                        'react-dom',
                        'react-dom/client',
                        ...Object.keys(packageJson.dependencies ?? {}),
                    ],
                },
                test: {
                    name: 'interaction',
                    include: ['src/**/*.interaction.test.tsx'],
                    setupFiles: [path.join(currentDirectory, 'src', 'test-utils', 'interaction.setup.ts')],
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright({}),
                        // Desktop by default, and matching the VRT viewport (visual-tests/
                        // playwright.config.ts uses 1280x720) so both suites judge the same layout.
                        // This is load-bearing, not cosmetic: StyledDatePicker and StyledTimePicker
                        // branch on `useIsMobileView()` (<=768px) and render a bottom-sheet Drawer
                        // instead of the popper below that, and StyledDialog goes fullScreen under
                        // `(max-width: 743px)`. At the default test-iframe width these tests silently
                        // exercised the MOBILE component and would have reported its behaviour as the
                        // desktop contract.
                        viewport: { width: 1280, height: 720 },
                        // A failing assertion here is about focus and ARIA, which a PNG cannot show
                        // — and the artefacts land in `src/**/__screenshots__/`, next to the tests,
                        // where they are easy to commit by accident and easy to mistake for the VRT
                        // baselines in visual-tests/__screenshots__/ that ASMA-8140 owns.
                        screenshotFailures: false,
                        instances: [
                            {
                                browser: 'chromium',
                            },
                        ],
                    },
                },
            },
        ],
    },
})
