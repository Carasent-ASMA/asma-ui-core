---
'asma-ui-core': patch
---

ASMA-9129: the editable `StyledDatePicker` uses slashes again, for single, range and compact
pickers — the mask, placeholder, default hint (*DD/MM/YYYY* / *DD/MM/ÅÅÅÅ*), typed value and the
built-in invalid-format message all show `/`. A typed or pasted dot date still validates and is
rewritten with slashes. Read-only, locked and read-only-value dates keep dots (*26.02.2026*), as
Figma specifies. This supersedes the ASMA-8073 "dots everywhere" note for the editable field only.
