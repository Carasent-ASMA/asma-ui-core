/**
 * Stable CSS-module class names (ASMA-9277).
 *
 * Vite's default scoped name is `_[local]_[contenthash]_[line]`: the hash changes whenever the file is
 * edited, so a host page's ui-core stylesheet could not style the ui-core components a widget bundles
 * from another release, and every app had to embed its own copy. The name generated here depends only
 * on the module's package-relative path and the local name:
 *
 *   asma-ui-core_<file basename>_<local>_<8-hex hash of the path>
 *
 * The local stays verbatim and keeps Vite's `_<local>_` underscores around it: app styles and tests
 * match substrings such as `[class*="action-cell_"]`, `_resizer_` and `CheckboxWrapper`. The path hash
 * keeps two modules with the same basename apart; the CSS text is ignored, so an edit never renames a
 * class. Moving or renaming the file, or renaming the local, does change the name.
 *
 * `scripts/check-package-css.mjs` fails the build if the package CSS holds a name in any other shape.
 */

import { createHash } from 'node:crypto'
import { basename, relative, sep } from 'node:path'

export const MODULE_CLASS_PREFIX = 'asma-ui-core_'

/** Locals and basenames are already identifiers today; anything else becomes `_` so the output always is. */
const identifierPart = (value) => value.replace(/[^\w-]/g, '_')

export function createScopedNameGenerator(root) {
    return (local, filename) => {
        const file = filename.replace(/[?#].*$/, '')
        const modulePath = relative(root, file).split(sep).join('/')
        const fileSlug = identifierPart(basename(file).replace(/\.module\.[^.]+$/, ''))
        const pathHash = createHash('sha256').update(modulePath).digest('hex').slice(0, 8)
        return `${MODULE_CLASS_PREFIX}${fileSlug}_${identifierPart(local)}_${pathHash}`
    }
}
