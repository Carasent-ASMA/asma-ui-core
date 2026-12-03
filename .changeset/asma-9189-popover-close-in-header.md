---
'asma-ui-core': patch
---

ASMA-9189: `PopoverSheet` puts the Close button in the title row and lowers the max-width from 472px to 448px.

The Close sits 4px from the top and right edges, like the footer buttons; an untitled popover gives it a 48px column beside the body. The body keeps 16px padding on both sides and its scrollbar sits at its right edge, below the title. While a popover is open its `StyledButton` trigger stays at rest — no focus ring, no expanded fill (`triggerProps` now carries `data-popover-trigger`).
