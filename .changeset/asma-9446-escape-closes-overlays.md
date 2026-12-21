---
'asma-ui-core': minor
---

ASMA-9446: Escape now does what ✕ does in every `MinimizableDialog` and `MinimizableDialogV2` state:
focus inside a docked or minimized dialog closes it, Escape on the page closes one docked or
minimized dialog per press (open before minimized, newest first, busy skipped), and an inner
select, menu, tooltip or dialog keeps its own press. `useFocusTrap` no longer handles Escape.
