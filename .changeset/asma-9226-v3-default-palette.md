---
'asma-ui-core': patch
---

ASMA-9226: `text-red-500`, `text-amber-700`, `text-gray-500`, `bg-gray-100`, `bg-gray-200` and
`border-gray-200` draw their v3 colours again (#ef4444, #b45309, #6b7280, #f3f4f6, #e5e7eb). 3.155.0
shipped them with Tailwind v4's oklch palette. The stylesheet no longer declares
`--color-red-500`, `--color-amber-700`, `--color-gray-100`, `--color-gray-200` or `--color-gray-500`;
no app reads them.
