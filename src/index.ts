import './styles/index.css'

export * from './helpers'
// data-display
export * from './components/data-display/badge'
export * from './components/data-display/card'
export * from './components/data-display/chip'
export * from './components/data-display/interactive-chip'
export * from './components/data-display/tooltip'
export * from './components/data-display/virtualized-list'
export * from './components/icons'
export * from './components/data-display/typography'
export * from './components/data-display/form-label'
export * from './components/data-display/read-only-text'
export * from './components/data-display/empty-value'
export * from './components/data-display/ai-disclosure'
// feedback
export * from './components/feedback/dialog'
export * from './components/feedback/empty-page/StyledEmptyPage'
export * from './components/feedback/filtered-empty-state'
export * from './components/feedback/loading/StyledLoading'
export * from './components/feedback/alert'
export * from './components/feedback/snack-bar'
export * from './components/feedback/save-status'
export * from './components/feedback/unsaved-changes-dialog'
// inputs
export * from './components/inputs/button'
export * from './components/inputs/checkbox'
export * from './components/inputs/input-field'
export * from './components/inputs/search-field'
export * from './components/inputs/textarea'
// export * from './components/inputs/rich-input'
export * from './components/inputs/select'
export * from './components/inputs/select-autocomplete'
export * from './components/inputs/full-screen-picker'
export * from './components/inputs/slider'
export * from './components/inputs/switch'
export * from './components/inputs/radio-button'
export * from './components/inputs/label'
export * from './components/inputs/dynamic-select'
export * from './components/inputs/emoji-choice'
export * from './components/inputs/phone-field'
export * from './components/inputs/form-layout'

// pickers
export * from './datetime/components/date-picker'
export * from './datetime/components/time-picker'
export * from './datetime/helpers/date.helper'

// miscellaneous
export * from './components/miscellaneous/StyledFormControl'
export * from './components/miscellaneous/StyledFormControlLabel'
export * from './components/miscellaneous/StyledFormHelperText'
export * from './components/miscellaneous/StyledInputLabel'
export * from './components/miscellaneous/StyledFormGroup'
// navigation
export * from './components/navigation/drawer'
export * from './components/navigation/menu'
export * from './components/navigation/link'
export * from './components/navigation/tabs'
export * from './components/navigation/title-chevron'
export * from './components/navigation/listbox'
// surfaces
export * from './components/utils/accordion'
// table
export * from './table'
// utils
export * from './components/utils/popover'
export * from './components/utils/bottom-sheet'
export * from './components/utils/filter-menu'
export * from './components/utils/copy-wrapper'
export * from './components/utils/virtual-list'
//widgets
export * from './components/custom/widget/widget-title/StyledWidgetTitle'
export * from './components/custom/widget/widget-header/StyledWidgetHeader'
export * from './components/custom/widget/widget/StyledWidget'
//modules
export * from './components/custom/module/module-title/StyledModuleTitle'
export * from './components/custom/module/header-layout'
export * from './components/custom/page/page-header'
export * from './components/feedback/minimizable-dialog'
export * from './components/custom/pathfinder-card/PathfinderCard'

// hooks
export * from './hooks/focusPageHeading'
export * from './hooks/usePopupState'
export * from './hooks/useRouteHeadingFocus'

// ASMA-8737: the shared pieces of pinned bars, for overlays that build their own header.
export { useOnScreenKeyboardOpen, isOnScreenKeyboardOpen } from './hooks/useOnScreenKeyboard'
export { useElementHeightPx } from './hooks/useElementHeightPx'
export { useVisualViewportHeight } from './hooks/useVisualViewportHeight'
export { useLayoutViewportHeight } from './hooks/useLayoutViewportHeight'
export { useShortScreenMediaQuery } from './hooks/useMediaQuery.hook'
export {
    useDialogHeaderPinning,
    PINNED_HEADER_MAX_VIEWPORT_SHARE,
    type DialogHeaderPinning,
} from './components/feedback/dialog/useDialogHeaderPinning'

// ASMA-8471: an app with an overlay that is NOT a ui-core component wires it into the Back stack
// with this hook. Named exports, not `export *`: `registerOverlayBackCloser` and
// `requestCloseTopOverlayBack` are the internal arbitration and stay private, because calling them
// directly bypasses the React lifecycle this hook owns.
export {
    useBackCloses,
    OverlayBackOwnerContext,
    type OverlayBackRequestClose,
    type UseBackClosesOptions,
} from './hooks/useBackCloses.hook'

// MUI-free reimplementations (TASK-102/403).
export {
    Paper,
    ClickAwayListener,
    Avatar,
    Skeleton,
    Container,
    Stack,
    FormLabel,
    Fade,
    Popper,
} from './components/mui-compat'
