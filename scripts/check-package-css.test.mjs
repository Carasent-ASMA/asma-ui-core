import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MODULE_CLASS, classNames, moduleClassErrors } from './check-package-css.mjs'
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
