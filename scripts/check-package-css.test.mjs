import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compile } from 'tailwindcss'
import {
    GLOBAL_CLASSES,
    MODULE_CLASS,
    classNames,
    moduleClassErrors,
    prefixErrors,
    structuralErrors,
} from './check-package-css.mjs'
import { createScopedNameGenerator } from './css-module-name.mjs'

const STABLE = '.asma-ui-core_StyledCheckbox_Checkbox_38661c94{display:flex}'

describe('MODULE_CLASS (ASMA-9277)', () => {
    it('matches the stable name and not the content-hashed one', () => {
        assert.match('asma-ui-core_StyledCheckbox_Checkbox_38661c94', MODULE_CLASS)
        assert.doesNotMatch('_Checkbox_vsqqy_1', MODULE_CLASS)
        assert.doesNotMatch('asma-ui-core_Checkbox_38661c94', MODULE_CLASS)
    })

    it('matches what the generator emits', () => {
        const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
        const generate = createScopedNameGenerator(root)
        for (const local of ['Checkbox', 't-cell__fixed', 'Input--singleLine', 'action-cell']) {
            assert.match(generate(local, join(root, 'src/table/components/StyledTable.module.scss'), ''), MODULE_CLASS)
        }
    })
})

describe('moduleClassErrors (ASMA-9277)', () => {
    it('accepts stable module names next to utilities', () => {
        assert.deepEqual(moduleClassErrors(classNames(`${STABLE}.mt-4{margin-top:1rem!important}`)), [])
    })

    it('fails on a content-hashed module name (seeded defect)', () => {
        const errors = moduleClassErrors(classNames(`${STABLE}._Name_abcde_1{color:red}`))
        assert.equal(errors.length, 1)
        assert.match(errors[0], /content-hashed CSS-module class names.*_Name_abcde_1/)
    })

    it('fails on a stable-prefixed name without the path hash', () => {
        const errors = moduleClassErrors(classNames(`${STABLE}.asma-ui-core_StyledCheckbox_Checkbox{color:red}`))
        assert.equal(errors.length, 1)
        assert.match(errors[0], /malformed.*asma-ui-core_StyledCheckbox_Checkbox$/)
    })

    it('fails when no stable module name is emitted at all', () => {
        const errors = moduleClassErrors(classNames('.mt-4{margin-top:1rem}'))
        assert.deepEqual(errors, ['no asma-ui-core_* CSS-module class names found'])
    })
})

// A package stylesheet that passes: every global, a stable module class and a prefixed utility.
const BASE =
    [...GLOBAL_CLASSES].map((name) => `.${name}{color:inherit}`).join('') +
    STABLE +
    '.ui\\:flex{display:flex!important}.ui\\:hover\\:bg-delta-100:hover{background:red!important}'

describe('structuralErrors (ASMA-9277)', () => {
    it('accepts prefixed utilities, the listed globals and stable module names', () => {
        assert.deepEqual(structuralErrors(classNames(BASE), ['mt-4', 'asma-touch-ready']), [])
    })

    it('reads no class out of an at-rule prelude', () => {
        const names = classNames(`@media (width<=743.98px){.ui\\:py-0{padding:0}}${BASE}`)
        assert.ok(!names.has('98px'))
        assert.ok(names.has('ui:py-0'))
    })

    it('fails on an unprefixed utility rule (seeded defect)', () => {
        const errors = structuralErrors(classNames(`${BASE}.flex{display:flex!important}`))
        assert.equal(errors.length, 1)
        assert.match(errors[0], /1 classes without the ui: prefix.*: flex$/)
    })

    it('fails on a variant utility that lost its ui: prefix (seeded defect)', () => {
        const errors = structuralErrors(classNames(`${BASE}.hover\\:bg-delta-100:hover{background:red!important}`))
        assert.equal(errors.length, 1)
        assert.match(errors[0], /without the ui: prefix.*hover:bg-delta-100/)
    })

    it('fails on a 3.156.0 utility that is back without the prefix (seeded defect)', () => {
        const errors = prefixErrors(classNames(`${BASE}.mt-4{margin-top:1rem!important}`), ['mt-4', 'asma-touch-ready'])
        assert.equal(errors.length, 2)
        assert.match(errors[1], /1 utilities from 3\.156\.0 are back without the prefix: mt-4$/)
    })

    it('fails on a content-hashed module class (seeded defect)', () => {
        const errors = structuralErrors(classNames(`${BASE}._Name_abcde_1{color:red}`))
        assert.equal(errors.length, 1)
        assert.match(errors[0], /content-hashed CSS-module class names.*_Name_abcde_1/)
    })

    it('fails when a listed global is no longer emitted', () => {
        const errors = structuralErrors(classNames(BASE.replace('.rdp-custom-caption{color:inherit}', '')))
        assert.deepEqual(errors, ['GLOBAL_CLASSES lists classes the package no longer emits: rdp-custom-caption'])
    })
    it('fails when no ui: utility is emitted at all (seeded defect)', () => {
        const withoutUtilities = [...GLOBAL_CLASSES].map((name) => `.${name}{color:inherit}`).join('') + STABLE
        const errors = structuralErrors(classNames(withoutUtilities))
        assert.deepEqual(errors, ['no ui: utility classes found; the Tailwind prefix or import is broken'])
    })
})

describe('GLOBAL_CLASSES (ASMA-9277)', () => {
    it('lists no name that Tailwind would generate as a utility', async () => {
        const require = createRequire(import.meta.url)
        const tailwind = await compile('@import "tailwindcss/theme.css"; @import "tailwindcss/utilities.css";', {
            base: dirname(fileURLToPath(import.meta.url)),
            loadStylesheet: async (id) => {
                const path = require.resolve(id)
                return { path, base: dirname(path), content: readFileSync(path, 'utf8') }
            },
        })
        // Sanity: the same compiler does generate a real utility.
        assert.match(tailwind.build(['flex']), /\.flex\s*\{/)
        const generated = classNames(tailwind.build([...GLOBAL_CLASSES]))
        assert.deepEqual([...GLOBAL_CLASSES].filter((name) => generated.has(name)), [])
    })
})
