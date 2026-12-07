# App-compat utilities (`dist/style.css`)

This file documents the **frozen 14-utility app-compat set** kept in the package CSS by ASMA-9228.
It is an allowlist in the same spirit as [`docs/a11y-allowlist.md`](./a11y-allowlist.md): the entries
are known debt, they are visible, and adding to the list is not allowed.

The package build now excludes story and test sources (`*.stories.*`, `story/**`, `stories/**`,
`*.test.*`, `test-utils/**`). That removes 221 classes from `dist/asma-ui-core.css`. Fourteen
utilities stay because apps currently depend on the **unlayered `!important`** copy that every app's
bundled ui-core stylesheet provides. They are declared with `@source inline(...)` in
`src/styles/index.css`; the emitted declarations and Tailwind order are 3.155.1's.

## Why this exists

ui-core utilities are unlayered `!important` rules. The package has always scanned stories and tests;
from 3.148.0 it began shipping more story-only utilities, so a class used only by a story still reached
every app and could beat an app's layered Tailwind copy. ASMA-9228 removes that leak, but apps have
real reliance on some of the leaked copies:

- **`shadow-md` is the clearest case.** 59 page/card surfaces in 8 apps paint a shadow only because
  ui-core's unlayered `!important` `.shadow-md` wins. The app's own `.shadow-md` lives in
  `@layer utilities`, and the chat app loads `asma-ui-richeditor@0.11.4` globally. That richeditor
  sheet contains an **unlayered v3 reset** (`*,:before,:after,::backdrop { --tw-shadow: 0 0 #0000 }`),
  so the app's layered copy sets `--tw-shadow` but the reset wins the variable. Only the unlayered
  `!important` ui-core copy paints the shadow. This was measured headlessly and in the Nov-28 app
  runs; ASMA-9272 retires it by migrating richeditor to v4.
- **Margin and border races.** `mb-4`, `mt-4`, `ml-1` and `border-2` are used next to ui-core
  `m-0!` / `border!` rules (for example `StyledFormHelperText`'s root `m-0`). Chat also ships its own
  unlayered `!important` copies, so on Ad Opus the result is stylesheet-order dependent. ASMA-9239
  removes those competing copies and makes the Ad Opus result deterministic, but it does **not** retire
  these classes: after it, the app's layered copy reliably loses to ui-core's `m-0!`/`border!`. They
  leave only when every listed app site uses its important variant (`mb-4!`, `mt-4!`, `ml-1!`,
  `border-2!`) or a component spacing/border prop; track in ASMA-9275.
- **`mt-2` on the FormatNumber input.** The editor site is next to the ui-core CSS-module rule
  `._Input--singleLine` (`margin: 0`). It retires when that input stops competing — the same important
  variant or a component prop; track in ASMA-9275.
- **Pinned default-palette colours.** `text-gray-500`, `text-red-500`, `text-amber-700`, `bg-gray-100`,
  `bg-gray-200` and `border-gray-200` are v3 hex values pinned in `@theme inline`. The app's v4 copy
  resolves the redesigned oklch palette, so removing the leak changes the computed colour. A shared
  v3 palette in `tw-configs/twConfigs.json` retires them once, instead of editing 84 sites; track in
  ASMA-9275. The six `text-red-500` race sites also need `text-red-500!` at the app site before the
  class can leave.
- **Per-app surfaces.** `bg-error-500` (checkbox fill) and `pl-5` (MUI `TreeItem` indent) are single
  app surfaces where the app copy loses to a ui-core CSS-module / MUI emotion rule. They retire with
  the editor fixes, not by widening this list; track in ASMA-9275.

## The frozen set

Counts are element sites / apps from the ASMA-9228 audit
(`~/claude-6514/runs/audit-9228/reliance-final.json`, 1,518 sites). The five intended layout changes
(`grid-cols-1` and `gap-8` in directory/consents) are deliberately **not** in this set: keeping those
would keep the ASMA-8701 bug.

| Utility | Sites (apps) | Why it is kept | Retires with |
| --- | ---: | --- | --- |
| `shadow-md` | 59 (artifact 20, directory 13, storage 8, crm 7, editor 7, adopus-directory 2, advoca 1, calendar 1) | card/page shadow; richeditor's unlayered v3 `--tw-shadow` reset beats the app's layered copy | ASMA-9272 (richeditor v4) |
| `mb-4` | 3 (editor 2, directory 1) | 16px next to ui-core `m-0!`; employee-form gap seen in the app | ASMA-9275 — site uses `mb-4!` or a component spacing prop; ASMA-9239 makes Ad Opus deterministic first |
| `mt-4` | 4 (artifact 2, directory 1, editor 1) | 16px next to ui-core `m-0!` | ASMA-9275 — site uses `mt-4!` or a component spacing prop; ASMA-9239 first |
| `ml-1` | 1 (editor) | 4px next to ui-core `m-0!` | ASMA-9275 — site uses `ml-1!` or a component spacing prop; ASMA-9239 first |
| `mt-2` | 1 (editor) | 8px on the FormatNumber `<input>`; the `._Input--singleLine` module rule sets `margin: 0` | ASMA-9275 — FormatNumber stops competing via `mt-2!` or a component prop |
| `border-2` | 2 (chat 1, editor 1) | 2px next to ui-core `border` 1px; chat SystemMessage + editor WorkspaceHistoryDiff | ASMA-9275 — site uses `border-2!` or a component border prop; ASMA-9239 first |
| `bg-error-500` | 1 (editor) | checkbox fill; the StyledCheckbox module background wins without the leak | ASMA-9275 — editor per-app fix |
| `pl-5` | 1 (editor) | TreeItem indent; MUI emotion supplies `paddingLeft` | ASMA-9275 — editor per-app fix |
| `text-gray-500` | 36 (editor 29, directory 2, crm 2, storage 1, adopus-directory 1, advoca 1) | v3 `#6b7280` vs v4 oklch | ASMA-9275 — shared v3 palette in `tw-configs/twConfigs.json` |
| `text-red-500` | 21 (editor 14, artifact 3, directory 3, advoca 1) | 6 race sites against `text-delta-*!` plus 15 value sites; v3 `#ef4444` vs v4 red-500 | ASMA-9275 — shared v3 palette plus `text-red-500!` at the six race sites |
| `text-amber-700` | 5 (editor) | v3 `#b45309` vs v4 amber-700 | ASMA-9275 — shared v3 palette in `tw-configs/twConfigs.json` |
| `bg-gray-100` | 8 (editor 3, directory 1, crm 1, calendar 1, storage 1, adopus-directory 1) | v3 `#f3f4f6` vs v4 oklch | ASMA-9275 — shared v3 palette in `tw-configs/twConfigs.json` |
| `bg-gray-200` | 7 (editor 4, advoca 2, directory 1) | v3 `#e5e7eb` vs v4 oklch | ASMA-9275 — shared v3 palette in `tw-configs/twConfigs.json` |
| `border-gray-200` | 7 (editor 4, crm 2, directory 1) | v3 `#e5e7eb` vs v4 oklch | ASMA-9275 — shared v3 palette in `tw-configs/twConfigs.json` |

A class leaves this set only when every consumer site no longer needs it **and** both the masked and
unmasked in-app comparisons (G3 and G4) pass. A ticket closure alone is not the exit condition.

## Ground rules

- **Do not add names to this list.** A new class means the app surface is fixed, or a retirement
  ticket is widened deliberately — not that the compat set grows.
- **Do not hand-write declarations.** The classes are emitted by `@source inline(...)`; the check
  compares the rule text with 3.155.1's. Editing CSS by hand defeats the declaration snapshot.
- **Removing a name is the goal.** Delete it from the `@source inline` block, remove it from `COMPAT`
  in `scripts/check-package-css.mjs`, and remove its row here — in that order; `--write` stops with
  “compat class … is missing” while `COMPAT` still lists it. Then regenerate the two snapshots with
  `node scripts/check-package-css.mjs --write` and update the changeset.
- The compatibility set is owned by the **ui-core maintainers**. App teams report a missing relied-on
  class; they do not edit this file.

## What the check guards

`pnpm build` runs `scripts/check-package-css.mjs` after Vite. It reads `dist/asma-ui-core.css` (the
real output; `dist/style.css` is only an `@import` pointer) and fails when:

1. any of the 14 compat rules is absent, its rule text differs from
   `scripts/package-css-compat-rules.txt` (the 3.155.1 snapshot), or a class has more than one base
   rule (including a duplicate nested in `@media`);
2. `.mb-4`, `.mt-4`, `.ml-1` or `.mt-2` is emitted before `.m-0`, `.border-2` before `.border`, or
   `.text-red-500` before `.text-delta-700`/`.text-delta-800`;
3. a sample of story/test-only classes is present (`m-50`, `row-39`, `size-21`, `w-[1240px]`,
   `grid-cols-1`, `grid-cols-3`, `gap-8`, `pt-16`, `w-48`, `w-56`, `h-14`);
4. the full non-module utility class list differs from `scripts/package-css-classes.txt` — any
   regrowth or accidental removal shows up in review;
5. the 14 rows in the `## The frozen set` table differ from `COMPAT` in either direction, or the row
   count differs — the docs and the code list must match.

The expected gated+compat build is A minus 221 classes: **1,328 → 1,107 class names** (1,022 → 801
non-module utility names; the 306 CSS-module names are unchanged and excluded from the snapshot).
The default non-library build (`pnpm exec vite build` without the flag) still emits A's class list
byte-for-byte for Storybook, VRT and vitest.

## Retirement chain

| Owner ticket | Retires | Exit condition |
| --- | --- | --- |
| **ASMA-9272** — richeditor v4 | `shadow-md` (59 sites, 8 apps) | richeditor no longer ships the unlayered v3 `--tw-shadow` reset |
| **ASMA-9275** — app-side compat retirement | `mb-4`, `mt-4`, `ml-1`, `border-2` (11 sites) | every listed app site uses the important variant or a component prop; ASMA-9239 (chat utilities) is a prerequisite so Ad Opus is deterministic, not the retirement |
| **ASMA-9275** | `mt-2` (1 site, editor FormatNumber) | the input stops competing with `._Input--singleLine` via `mt-2!` or a component prop |
| **ASMA-9275** | `text-red-500` (21 sites) | shared v3 palette plus `text-red-500!` at the six race sites |
| **ASMA-9275** | `text-gray-500`, `text-amber-700`, `bg-gray-100`, `bg-gray-200`, `border-gray-200` (63 sites) | shared v3 palette in `tw-configs/twConfigs.json` |
| **ASMA-9275** | `bg-error-500`, `pl-5` (2 sites) | editor per-app fixes; separately the five CHANGE-FIX layout sites (`grid-cols-1` ×3, `gap-8` ×2) are not in this set and take their app layout |

When a row is retired, shrink the frozen set and the snapshots in the same PR. The target is an
empty table, not a stable one.
