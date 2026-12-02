---
'asma-ui-core': patch
---

ASMA-8698: `StyledTable` rebuilds its row values when the `locale` prop changes. TanStack caches each row's accessor
value and rebuilds the rows only when the `data` array changes, so a label column whose accessor reads the current
language kept sorting by the previous language's labels after a language switch, until the data changed. The table now
hands TanStack a new array of the same rows when `locale` changes. Row ids, selection, expanded rows, focus, column
sizing and sorting are kept. On a table with pagination the page goes back to the first, as it does when the data changes.
