---
'asma-ui-core': patch
---

ASMA-9455: keep the table pager inside its footer at phone width. The pagination controls wrap within the footer instead of overflowing its left edge and clipping "50 rader" to "ader"; the footer also wraps a custom footer node and the pager onto separate rows when they do not fit. The current-page combobox now has an accessible name.

Desktop layouts are unchanged.
