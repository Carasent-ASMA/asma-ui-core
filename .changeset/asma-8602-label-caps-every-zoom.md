---
'asma-ui-core': patch
---

StyledLabel: keep the uppercase text vertically centred at every zoom level. The previous 1px padding nudge was right at 100% only; at 300% browser zoom the capitals sat 4 screen pixels low. The text is now trimmed to its capitals (`text-box: trim-both cap alphabetic`), so flex centring centres the glyphs themselves. Browsers without `text-box` keep the padding nudge. The text sits in a new inner span, which also gives long labels an ellipsis when the consumer lets the label shrink (`min-w-0`).
