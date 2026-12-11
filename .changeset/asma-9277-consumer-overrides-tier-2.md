---
'asma-ui-core': patch
---

ASMA-9277: the rest of the component defaults yield to a consumer class on the same axis.

The same rule as the first part of this release: a default is dropped for exactly the axes the
consumer's class sets, and kept otherwise.

| component | default | dropped when the class sets |
|---|---|---|
| `StyledMenuItem` | 16px left / right padding, per side | left or right padding (`pl-0`, `pr-3`, `px-6`); also read from `classes.root` |
| `StyledMenuItem` | `hover:bg-delta-50` (unselected rows) | a hover background (`hover:bg-gama-50`) |
| `StyledSelectItem` | `gap-1` | a gap (`gap-2`) |
| `StyledSelect` listbox | zero left / right padding, per side | left or right padding in `MenuProps.className` (`pl-2`) |
| `FormLabel` | `text-[rgba(0,0,0,0.6)]` | a text colour (`text-delta-800`, `text-black`) |
| `StyledFormControlLabel` | `text-delta-700` | a text colour (`text-delta-800`) |
| `StyledDialogFooter` | `z-1` when `fixed` | a z-index (`z-10`) |
| `StyledDialogContent` | `overflow-auto` | overflow (`overflow-hidden`) |
| `StyledDialogContent` | 24px left / right, 16px top / bottom padding, per side | that side's padding (`pb-2` keeps the top; `p-4` sets all four) |
| `StyledDialogContent` | the 1px top and bottom `dividers`, per side | that side's border width (`border-b`) |

A disabled menu item stays grey, a selected one keeps its fills, and a disabled
`StyledFormControlLabel` keeps its grey label text. The `dividers` colour is not gated: a
`border-delta-200` next to it does not replace it. A component renders as before when its class sets
none of these axes.

`consumerOverrides` gains the axes `border-top` and `border-bottom`. They read a border width only
(`border`, `border-2`, `border-t`, `border-y-0`, `border-[3px]`); a border colour (`border-delta-200`,
`border-t-[#fff]`), a style (`border-solid`), `border-collapse` and `border-spacing-*` do not count.
