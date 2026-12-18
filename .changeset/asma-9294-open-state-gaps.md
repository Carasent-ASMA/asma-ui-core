---
'asma-ui-core': minor
---

ASMA-9294: close the open-state gaps on menu, popover and side-panel triggers.

- `ToolbarActionGroup` `MoreTriggerButton` sets `aria-expanded` and `aria-controls` on the More menu trigger; the overflow menu passes its open state and menu id.
- `bindTrigger` from `usePopupState` adds `aria-expanded: state.isOpen` for popover triggers (poppers unchanged).
- `useToggleMenuVisibility` (all three copies) returns additive `triggerProps: { 'aria-haspopup': 'menu', 'aria-expanded': open }`.
- `StyledFilterMenu` `anchorNode` clones `aria-haspopup`, `aria-expanded` and `aria-controls` onto the custom anchor with `onClick`.
- `DynamicToolbarAction` gains `expanded?: boolean`; when defined, the inline action button gets `aria-haspopup='dialog'` and `aria-expanded={expanded}` (overflow menu items ignore it).
- `MinimizableDialog` (V1) gains the same controlled minimized pair as V2 — `minimizedState?: boolean` and `handleMinimizedState?: (minimized: boolean) => void` — so an opener can bind `aria-expanded = open && !minimized`; uncontrolled usage is unchanged.
- Selects never take the open look: `role="combobox"` / `aria-haspopup="listbox"` triggers are excluded from the open look and the expanded fill, so the table pagination and row-count selects keep the field focus border with no fill and a turned chevron while open. Date-picker month and year selects are unchanged.
- Dev-only once-per-element `console.warn` when `StyledPopover` / `StyledMenu` opens on a `<button>` or `role="button"` anchor missing `aria-expanded`, or with `aria-expanded` but no non-false `aria-haspopup` / `data-popover-trigger` (select anchors skipped).
