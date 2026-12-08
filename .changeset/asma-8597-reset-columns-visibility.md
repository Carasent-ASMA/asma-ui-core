---
'asma-ui-core': minor
---

ASMA-8597: **Reset columns** now also restores which columns are shown, on every `StyledTable` (designer ruling 2026-12-08).
Before, only a table that opts in with `persistColumnLayout` got its visibility back, and any other table kept the columns the
user had hidden.

- **A table that leaves the visibility to `StyledTable`** (no `state.columnVisibility`, no `onColumnVisibilityChange`) goes back
  to its `initialState.columnVisibility`.
- **A table whose app owns the visibility** gets the reset through its own `onColumnVisibilityChange`, as an updater, so the
  app saves it as it saves any other change. New prop `defaultColumnVisibility`: the defaults that app starts from, for
  example `{ category: false }` for a column hidden until the user shows it. Without it, Reset shows every column the user can
  hide.
- **Only the columns the user can show or hide** in the column settings change. A column the app hides itself (not hideable,
  or without a header) and the select column keep what the app gives them.
- **The column settings dot** compares with the same defaults. A column hidden by default no longer shows the dot on a table
  that leaves the visibility to `StyledTable` or declares `defaultColumnVisibility`. Opted-in tables are unchanged.

**Apps:** a table whose app owns the visibility and hides columns by default should pass `defaultColumnVisibility` with the same
defaults when it bumps to this version, or Reset will show those columns too.
