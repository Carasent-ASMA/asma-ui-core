---
'asma-ui-core': patch
---

ASMA-6968: a selected `Card` (`selected`) keeps its footer. It shows its `cta` label or `ctaAction` button as an unselected card does; the "Vises nå" / "Viewing now" label that replaced them is gone. The selected look (2px `border/selected` edge, gama-25 tint) and `aria-current="true"` on the link are unchanged.

`CardLabels.viewingNow` and the matching `CARD_LABELS` entries are removed; no app passes it.
