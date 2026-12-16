---
'asma-ui-core': minor
---

ASMA-9294: close the open-state gaps on menu, popover and side-panel triggers.

- `ToolbarActionGroup` `MoreTriggerButton` sets `aria-expanded` and `aria-controls` on the More menu trigger; the overflow menu passes its open state and menu id.
- `bindTrigger` from `usePopupState` adds `aria-expanded: state.isOpen` for popover triggers (poppers unchanged).
- `useToggleMenuVisibility` (all three copies) returns additive `triggerProps: { 'aria-haspopup': 'menu', 'aria-expanded': open }`.
- `StyledFilterMenu` `anchorNode` clones `aria-haspopup`, `aria-expanded` and `aria-controls` onto the custom anchor with `onClick`.
- `DynamicToolbarAction` gains `expanded?: boolean`; when defined, the inline action button gets `aria-haspopup='dialog'` and `aria-expanded={expanded}` (overflow menu items ignore it).
- `MinimizableDialog` (V1) adds `onMinimizedChange?: (minimized: boolean) => void` so an opener can bind `aria-expanded = open && !minimized`; `MinimizableDialogV2` already exposes the minimized state through `minimizedState` / `handleMinimizedState`.
- Date-picker header month and year selects (`StyledSelect variant="standard"`) take the light-button open look while their list is open, using the shared open tokens; other selects keep their focus border.
- Dev-only once-per-element `console.warn` when `StyledPopover` / `StyledMenu` opens on a `<button>` or `role="button"` anchor without `aria-expanded`.
