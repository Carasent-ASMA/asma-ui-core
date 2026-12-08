---
'asma-ui-core': major
---

ASMA-9277: ui-core's stylesheet now styles only ui-core's own markup. Every utility is `ui:`-prefixed,
the app-compat set is gone, and component class names stay the same across releases, so apps can
share one ui-core stylesheet.

**Prefixed utilities.** Components write `ui:flex`, `ui:hover:bg-delta-100`, …, and
`dist/asma-ui-core.css` emits them as `.ui\:flex { … !important }`. The package used to ship every
utility it used (and some it only mentioned in comments) as an unlayered `!important` rule named
like the app's own classes, so `.mt-4`, `.text-gray-500` or `.flex` on an app element was restyled by
whichever ui-core copy loaded last. Now no unprefixed utility ships: 745 `ui:` utilities, 306 component
classes and 5 hand-written global classes (`asma-touch-ready`, `asma-pressable`, `asma-hit-area`,
`asma-touch-target`, `rdp-custom-caption`). Your own `className`s stay unprefixed and come from your
app's Tailwind build. Tailwind's theme variables in the stylesheet are renamed with the prefix too
(`--spacing` → `--ui-spacing`, `--text-sm` → `--ui-text-sm`, …); `--tw-*` and the ASMA tokens
(`--colors-*`, `--font-size-*`, …) keep their names.

**App-compat set removed.** The 14 utilities kept for apps in ASMA-9228 (`shadow-md`, `mb-4`, `mt-4`,
`ml-1`, `mt-2`, `border-2`, `bg-error-500`, `pl-5`, `text-gray-500`, `text-red-500`, `text-amber-700`,
`bg-gray-100`, `bg-gray-200`, `border-gray-200`) are no longer shipped; their docs page and rule
snapshot are deleted.

**What changes in apps.** An app element looks different wherever it relied on a ui-core copy:

- the class is missing from the app's own build (not in its Tailwind `content`, or its theme has no
  such colour): it loses the style, e.g. `text-gray-500` or `bg-gray-100` in an app whose `colors`
  replace Tailwind's palette;
- the app's own rule is weaker than ui-core's `!important` copy (not important, or layered): the app's
  own value now applies, e.g. an app's non-important `.mt-4` that ui-core's copy used to override;
- the app writes one of ui-core's custom utilities, which are `ui:` only now: `noselect`, `allselect`,
  `absolute-center`, `flip-180`, `overflow-wrap-anywhere`, `overflow-scroll`, `border-solid`,
  `border-{t,r,b,l,y}-solid`;
- the app writes one of master's v3 spellings that ui-core kept generating (`!block`, `z-[1]`,
  `flex-shrink-0`, `data-[pressed]:…`, …): they are `ui:` only now as well.

Fix in the app: let its own Tailwind build generate what it uses (`content` covers its sources,
`important: true` as in the README), spread the updated `twConfigs.colors`, write its own rule for
the custom utilities, and delete the ASMA-9239 compat block and similar shims that worked around
ui-core's copies. Components inside the app are not affected; they render the `ui:` classes.

**v3 palette in `twConfigs.json`.** `colors` now has Tailwind v3's `gray-100` (#f3f4f6), `gray-200`
(#e5e7eb), `gray-500` (#6b7280), `red-500` (#ef4444) and `amber-700` (#b45309), the same literals
ui-core pins in `@theme inline`, so an app that spreads `colors` builds the classes it used to borrow.
An app on Tailwind v4 that used v4's oklch `gray-100` … gets these v3 values instead. ui-core's own
colours do not change.

**Stable component class names.** The CSS-module classes were Vite's `_[local]_[contenthash]_[line]`
(`_Checkbox_vsqqy_1`), renamed whenever their file changed. They are now
`asma-ui-core_<file>_<local>_<path hash>` (`asma-ui-core_StyledCheckbox_Checkbox_38661c94`): the hash
comes from the file's path inside the package, so a name stays the same across builds and releases
unless the file moves or the class is renamed. `@keyframes` names follow the same scheme, and the
`_<local>_` underscores keep substring matches such as `[class*="action-cell_"]`, `_resizer_` and
`CheckboxWrapper` working. Matches against the old leading `_` or the hash (`[class^="_"]`,
`_vsqqy_`) do not, and `[class*="Checkbox_"]` now also matches every class of
`StyledCheckbox.module.scss`. A host that loads `dist/style.css` now styles the ui-core components of
a widget it renders without a second copy; all consumers must be on the same release line, and the
names stay implementation details, not selectors to write against.

**Major:** class names that apps matched are no longer in the stylesheet, custom utilities and theme
variables are renamed, and every component class name changes once.

`consumerOverrides` also recognises `ui:` classes that one ui-core component passes to another; an
app's classes still pass through unprefixed. `scripts/check-package-css.mjs` now fails the build if
the package CSS has a class that is neither `ui:`-prefixed, a stable component class nor one of the
listed globals, if a utility from 3.156.0 (`scripts/package-css-classes-3.156.0.txt`) is back without
the prefix, or if a component class is content-hashed or malformed. `pnpm test:scripts` runs its
tests and those of the class-name generator.
