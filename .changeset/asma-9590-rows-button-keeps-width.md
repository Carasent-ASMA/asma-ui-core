---
'asma-ui-core': patch
---

ASMA-9590: the table's "rows per page" button now always keeps the room of its longest option ("100 rows" / "100 rader"), so its width no longer changes with the chosen number, and the menu, which stays exactly as wide as the button, shows every option in full. Before, "5 rows" made the narrowest button and menu and clipped "10 rows" to "100 rows" without an ellipsis. This replaces the 3.163.3 change that let the menu grow wider than its button: the menu is again exactly the button's width. The button's text and accessible name stay the chosen label.
