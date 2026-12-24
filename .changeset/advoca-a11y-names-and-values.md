---
'asma-ui-core': minor
---

Screen-reader names and values (WCAG 4.1.2), found in the Ad Voca audit:

- `StyledSlider`: new `getAriaValueText(value, thumbIndex)`, set as `aria-valuetext`. Without it, the plain-text label of the mark at the current value is read, so an empty scale step drawn as "-" is no longer read as "0". A label that only repeats the number adds nothing.
- `StyledTable`: a row checkbox is named after its row, "Select Workspace A" / "Velg Workspace A". The name comes from the new `getRowSelectionLabel(row)` option, else from the text of the first data column in the column definitions. The table's own checkbox, chevron, full-text, drag and actions columns are skipped, and so are columns without an accessor (a custom checkbox or chevron) and columns with an empty header (a spacer that keeps the row id). It falls back to "Select row N" when there is no plain text. The blank header of the show-full-text column is named "Show full text" / "Vis full tekst" for screen readers.
- `StyledMenu`: the menu is named by the button that opened it (its `aria-labelledby`, id, `aria-label` or text), or by the new `aria-label` / `aria-labelledby` props. `StyledMenuList` takes the same two props.
- `StyledTabs`: new `aria-label` / `aria-labelledby` props for the tablist (MUI `Tabs` parity).
