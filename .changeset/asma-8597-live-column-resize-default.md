---
'asma-ui-core': minor
---

ASMA-8597: `StyledTable` resizes columns live by default. A table that does not pass `columnResizeMode` now follows the
pointer while the handle is dragged, instead of keeping the old width until release and then jumping (TanStack's own
default, `'onEnd'`). To keep the old behaviour, pass `columnResizeMode='onEnd'`; an explicit value always wins. Tables that
already pass `columnResizeMode='onChange'` are unaffected, and the prop is now redundant there. Widths are still saved at
the end of a drag only (`enableColumnResizing` with a `uniqueKey`), never while it is in progress.
