---
'asma-ui-core': patch
---

ASMA-9228: stop shipping story/test-only CSS and keep a frozen 14-utility app-compat set.

The package build now sets `ASMA_UI_CORE_LIBRARY_BUILD=1`, which adds five `!content` negations
(`*.stories.*`, `story/**`, `stories/**`, `*.test.*`, `test-utils/**`) to the Tailwind scan. The
ungated Storybook/VRT/vitest path still scans everything and stays byte-identical to 3.155.1.
235 story/test-only class names are excluded by the gating; 221 stay removed after the 14 compat classes
are restored (115 unused by apps, 106 used without reliance).

Fourteen utilities stay as a documented, frozen app-compat set because apps rely on the unlayered
`!important` copy: `shadow-md`, `mb-4`, `mt-4`, `ml-1`, `mt-2`, `border-2`, `bg-error-500`, `pl-5`,
`text-gray-500`, `text-red-500`, `text-amber-700`, `bg-gray-100`, `bg-gray-200`, `border-gray-200`.
They are emitted with `@source inline(...)` with 3.155.1's declarations and order. See
`docs/app-compat-utilities.md` for the counts, reasons and retirement tickets (ASMA-9272, ASMA-9275,
with ASMA-9239 as a prerequisite for the Ad Opus races).

Eight theme variables leave `:root` (`--container-xs`, `--container-sm`, `--container-lg`,
`--container-xl`, `--tracking-wide`, `--radius-xs`, `--radius-md`, `--radius-2xl`) and
`@property --tw-space-y-reverse` disappears, because only the removed utilities used them; nothing in
ui-core `src/` or the 15 app checkouts references them.

`scripts/check-package-css.mjs` runs after the library build and fails if a compat rule or declaration
drifts from `scripts/package-css-compat-rules.txt`, if the margin/border order changes, if a sampled
story/test class returns, or if the full emitted class list differs from
`scripts/package-css-classes.txt`.
