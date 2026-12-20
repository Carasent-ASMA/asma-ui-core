---
'asma-ui-core': patch
---

ASMA-9590: the table's "rows per page" menu now shows every option in full. It was fixed to the width of its trigger, so the option labels, which also carry a check slot, were clipped without an ellipsis ("100 rows" showed as "100 row"). The menu is now at least as wide as the trigger and grows to fit the longest option.
