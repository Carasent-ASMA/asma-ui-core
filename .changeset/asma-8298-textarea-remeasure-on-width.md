---
'asma-ui-core': patch
---

ASMA-8298: `StyledTextarea` keeps fitting its text after zoom, rotation or a window resize, so it no longer shows a second scrollbar inside itself.

The field sized itself only when its text changed. Zooming in made it narrower, the text wrapped onto more lines, and the old height stayed until the next keystroke. Now it measures again when its width changes (as `StyledInputField multiline` already does), when it is shown after being hidden, and when web fonts finish loading. While it is hidden it keeps its last good height.
