import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createScopedNameGenerator } from './css-module-name.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CHECKBOX = join(ROOT, 'src/components/inputs/checkbox/base-ui/StyledCheckbox.module.scss')
const IDENTIFIER = /^[A-Za-z_][\w-]*$/

const generate = createScopedNameGenerator(ROOT)

describe('createScopedNameGenerator (ASMA-9277)', () => {
    it('ignores the CSS text, so an edit never renames a class', () => {
        assert.equal(
            generate('Checkbox', CHECKBOX, '.Checkbox { color: red; }'),
            generate('Checkbox', CHECKBOX, '.Wrapper {}\n\n.Checkbox { color: blue; }'),
        )
    })

    it('pins the published name, so a release cannot rename it by accident', () => {
        assert.equal(generate('Checkbox', CHECKBOX, ''), 'asma-ui-core_StyledCheckbox_Checkbox_38661c94')
    })

    it('hashes the package-relative path, so the checkout location does not matter', () => {
        const elsewhere = createScopedNameGenerator('/tmp/other-checkout')
        const file = '/tmp/other-checkout/src/components/inputs/checkbox/base-ui/StyledCheckbox.module.scss'
        assert.equal(elsewhere('Checkbox', file, ''), generate('Checkbox', CHECKBOX, ''))
    })

    it('ignores Vite query strings on the module id', () => {
        assert.equal(generate('Checkbox', `${CHECKBOX}?used`, ''), generate('Checkbox', CHECKBOX, ''))
    })

    it('keeps two modules with the same basename apart', () => {
        const table = generate('root', join(ROOT, 'src/table/index.module.scss'), '')
        const menu = generate('root', join(ROOT, 'src/components/navigation/menu/index.module.scss'), '')
        assert.notEqual(table, menu)
        assert.match(table, /^asma-ui-core_index_root_[0-9a-f]{8}$/)
    })

    it('gives every module in src/ its own name for the same local', () => {
        const modules = readdirSync(join(ROOT, 'src'), { recursive: true })
            .map(String)
            .filter((file) => file.endsWith('.module.scss'))
        assert.ok(modules.length >= 44, `found ${modules.length} modules`)
        const names = new Set(modules.map((file) => generate('root', join(ROOT, 'src', file), '')))
        assert.equal(names.size, modules.length)
    })

    it('keeps the local verbatim between underscores and always returns a CSS identifier', () => {
        for (const local of ['t-cell__fixed', 'expanded_row', 'Input--singleLine', 'RadioCircle', 'a:b', '0start']) {
            const name = generate(local, CHECKBOX, '')
            assert.match(name, IDENTIFIER)
            if (/^[\w-]+$/.test(local)) assert.ok(name.includes(`_${local}_`), name)
        }
    })

    it('still matches the substring selectors apps and tests use', () => {
        const table = join(ROOT, 'src/table/components/StyledTable.module.scss')
        assert.ok(generate('action-cell', table, '').includes('action-cell_'))
        assert.ok(generate('resizer', table, '').includes('_resizer_'))
        assert.ok(generate('CheckboxWrapper', CHECKBOX, '').includes('CheckboxWrapper'))
    })
})
