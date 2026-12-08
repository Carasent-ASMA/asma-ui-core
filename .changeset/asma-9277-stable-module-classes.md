---
'asma-ui-core': minor
---

ASMA-9277: component class names no longer change with every edit, so apps can share one ui-core
stylesheet.

The CSS-module classes behind the component styles were Vite's `_[local]_[contenthash]_[line]`
(`_Checkbox_vsqqy_1`), which renamed a class whenever its file changed. They are now
`asma-ui-core_<file>_<local>_<path hash>` (`asma-ui-core_StyledCheckbox_Checkbox_38661c94`). The hash
comes from the file's path inside the package, not its content, so a name stays the same across builds
and releases unless the style file moves or the class is renamed. `@keyframes` names in those files
follow the same scheme. The local keeps the `_<local>_` underscores around it, so substring matches
such as `[class*="action-cell_"]`, `_resizer_` and `CheckboxWrapper` keep working.

A host that already loads `asma-ui-core/dist/style.css` now also styles the ui-core components inside a
widget it renders, so the widget does not need to embed its own copy of the stylesheet. The class names
remain implementation details: share the stylesheet, do not write selectors against them.

Minor rather than patch: sharing one stylesheet across apps is a new supported way to consume the
package, and every component class name changes once in this release. Matches against the local name
keep working; matches against the old leading `_` or the hash (`[class^="_"]`, `_vsqqy_`) do not, and
`[class*="Checkbox_"]` now also matches every class of `StyledCheckbox.module.scss`.

`scripts/check-package-css.mjs` now fails the build if the package CSS contains a content-hashed module
class (`_Name_abcde_1`) or a malformed `asma-ui-core_*` one. The generator and the check have tests in
`scripts/*.test.mjs`; run them with `pnpm test:scripts`.
