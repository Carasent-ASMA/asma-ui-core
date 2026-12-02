---
'asma-ui-core': patch
---

ASMA-9011: `StyledChip` no longer throws in a consumer's jsdom unit test. Its wrap measurement
feature-detects `Range.getClientRects` and keeps the one-line layout when the API is absent, as in
jsdom; a real browser still switches to the first-line row when the label wraps.
