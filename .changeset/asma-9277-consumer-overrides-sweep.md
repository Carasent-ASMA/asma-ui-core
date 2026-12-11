---
'asma-ui-core': patch
---

ASMA-9277: component defaults yield to a consumer `className` on the same axis.

Since 3.156.4 an app's own utilities no longer get help from ui-core's unprefixed `!important`
copies, so wherever a component hardcodes a default on the element that also takes the consumer's
`className`, the default wins: a `ui:` class by being `!important`, an inline style by being inline.
These components now drop the default for exactly the axes the consumer's class sets, and keep it
otherwise:

| component | default | dropped when `className` sets |
|---|---|---|
| `StyledMenuItem` | `text-delta-700` (enabled rows only) | a text colour (`text-error-500`); also read from `classes.root` |
| `Container` | `block`, 16px gutters | display (`flex`); left/right padding, per side (`px-6`, `pl-0`) |
| `StyledTabs` | `flex`, `relative` | display (`hidden`), position (`sticky`) |
| `StyledSelectItem` | `flex` | display (`hidden`) |
| `StyledInputField`, `StyledFormControl` | inline `display: flex`, width step | display; width or max-width (`w-fit`, `w-[60px]`, `max-w-fit`) |
| `StyledSelect` | `flex` / `inline-flex`, width step | display; width or max-width (`w-full`) |
| `StyledSelectAutocomplete` | width step | width or max-width in `className` or `wrapperClassName` |
| `StyledTextarea` | `flex`, width step | display; width or max-width, both read from `containerClassName` |
| `Skeleton` | inline `width`, `height`, `background-color` | width, height, background colour (`h-4`, `w-2/3`, `bg-gray-100`) |
| `Avatar` | inline 40×40 and `#bdbdbd` | width, height (`size-6`), background colour (`bg-white`) |

A disabled menu item stays grey under a consumer colour. A component renders as before when its
`className` sets none of these axes, so the VRT baselines do not move. A caller's `style`/`sx` still
spreads last and wins.

**Field width precedence:** a width or max-width class on a field root now takes precedence over the
`width` prop and its step token; `data-field-width` is still set. To keep the step, do not pass a
width class.

`consumerOverrides` gains the axes `padding-top`, `padding-bottom`, `padding-left`, `padding-right`,
`height`, `position`, `gap`, `overflow`, `z-index`, `text-color`, `background` and `hover-background`.
`text-*` and `bg-*` count only as colours: `text-sm`, `text-left`, `text-ellipsis`, `text-[14px]`,
`bg-cover`, `bg-gradient-to-r` and `bg-[url(…)]` do not. A variant class gates only a default with the
same variant: `hover:text-…` leaves the base text colour alone, and only `hover:bg-…` matches
`hover-background`. `size-*` counts as both width and height, and the important `!` is read in front
or behind.
