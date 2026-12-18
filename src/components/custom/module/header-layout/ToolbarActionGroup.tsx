import { useId, useState, type ReactNode } from 'react'
import { useReportDialogBusy } from 'src/components/feedback/dialog/DialogBusyContext'
import { StyledButton } from 'src/components/inputs/button'
import { DotsVerticalIcon } from 'src/components/icons'
import { StyledMenu } from 'src/components/navigation/menu/StyledMenu'
import { StyledMenuItem } from 'src/components/navigation/menu/StyledMenuItem'
import { cn } from 'src/helpers/cn'
import type { DynamicToolbarAction, PlannedToolbarActions } from './planToolbarActions'

const DEFAULT_IN_PROGRESS = 'In progress'

/** More-menu item state: a running action is disabled with the busy reason (disabled-states DIS-8). */
export function overflowItemState(
    action: DynamicToolbarAction,
    inProgressLabel = DEFAULT_IN_PROGRESS,
): { disabled?: boolean; disabledReason?: ReactNode; 'aria-busy'?: boolean } {
    if (!action.loading) return { disabled: action.disabled, disabledReason: action.disabledReason }
    return { disabled: true, disabledReason: inProgressLabel, 'aria-busy': true }
}

/** True when the plan renders anything (inline buttons or the More menu). */
export function hasPlannedActions(plan?: PlannedToolbarActions): boolean {
    return plan != null && (plan.inlineActions.length > 0 || plan.showMoreMenu)
}

export function ToolbarActionButton({
    action,
    showLabel,
    selectionTone = false,
    inProgressLabel,
}: {
    action: DynamicToolbarAction
    showLabel: boolean
    selectionTone?: boolean
    /** Busy announcement of a `loading` action, in the toolbar locale. */
    inProgressLabel?: string
}): JSX.Element {
    if (action.render) {
        return action.render({ showLabel })
    }

    const accessibleLabel = action.ariaLabel ?? action.label

    return (
        <StyledButton
            dataTest={action.dataTest ?? `dynamic-toolbar-action-${action.id}`}
            variant={action.variant ?? (selectionTone ? 'text' : 'outlined')}
            error={action.tone === 'danger'}
            size={action.size ?? 'large'}
            /* An action button runs its own onClick — it must never be the submit button of a
             * surrounding <form>. StyledButton sets no default, so a bare <button> would be
             * `type="submit"`, which fires the form instead (StyledDialogFooter footers commonly
             * sit inside one). */
            type='button'
            /* A reasoned action is soft-disabled by StyledButton itself (reason on hover, focus and
             * tap); a reasonless one still stays in the Tab order with `aria-disabled` and its click
             * removed, so a keyboard user can find it (disabled-states DIS-3). */
            disabled={Boolean(action.disabled) && Boolean(action.disabledReason)}
            aria-disabled={action.disabled ? true : undefined}
            disabledReason={action.disabledReason}
            loading={action.loading}
            holdsDialog={action.holdsDialog}
            loadingAnnouncement={inProgressLabel}
            startIcon={action.icon}
            onClick={action.disabled ? undefined : action.onClick}
            aria-haspopup={action.expanded !== undefined ? 'dialog' : undefined}
            aria-expanded={action.expanded}
            /* An explicit ariaLabel always wins (e.g. a badge count appended to the name);
             * otherwise the visible label is the accessible name and needs no duplication. */
            aria-label={showLabel && action.ariaLabel == null ? undefined : accessibleLabel}
        >
            {showLabel ? action.label : undefined}
        </StyledButton>
    )
}

export function MoreTriggerButton({
    overflowMenuLabel,
    onOpen,
    expanded = false,
    controls,
}: {
    overflowMenuLabel: string
    onOpen?: (anchor: HTMLElement) => void
    expanded?: boolean
    controls?: string
}): JSX.Element {
    return (
        <StyledButton
            dataTest='dynamic-toolbar-overflow-actions'
            variant='text'
            size='large'
            /* Opens a menu; never submits a surrounding <form>. */
            type='button'
            endIcon={<DotsVerticalIcon width={20} height={20} />}
            onClick={(event) => onOpen?.(event.currentTarget)}
            aria-label={overflowMenuLabel}
            aria-haspopup='menu'
            aria-expanded={expanded}
            aria-controls={expanded ? controls : undefined}
        >
            {overflowMenuLabel}
        </StyledButton>
    )
}

/** Inline action buttons plus the "More" overflow menu for a planned strip. */
export function ToolbarActionGroup({
    plan,
    overflowMenuLabel,
    className,
    selectionTone = false,
    registerActionWidth,
    inProgressLabel = DEFAULT_IN_PROGRESS,
}: {
    plan: PlannedToolbarActions
    overflowMenuLabel: string
    /** Reason and busy announcement of a `loading` action, in the toolbar locale. */
    inProgressLabel?: string
    className?: string
    selectionTone?: boolean
    /**
     * Width-registry hookup for `measureInStrip: false` actions: their single visible
     * mount is measured here, so the planner budgets the real rendered width and the
     * `estimatedWidthPx` only bridges the gap until the first measurement.
     */
    registerActionWidth?: (actionId: string, showLabel: boolean) => (element: HTMLElement | null) => void
}): JSX.Element | null {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
    const menuId = useId()
    const menuOpen = anchorEl != null
    const { inlineActions, overflowActions, showMoreMenu } = plan
    /* A menu item is not a StyledButton, so a running action in the More menu reports itself here. */
    useReportDialogBusy(
        showMoreMenu && overflowActions.some((action) => Boolean(action.loading) && action.holdsDialog !== false),
    )

    if (!inlineActions.length && !showMoreMenu) {
        return null
    }

    return (
        <div className={cn('ui:flex ui:shrink-0 ui:flex-nowrap ui:items-center ui:gap-2', className)}>
            {inlineActions.map(({ action, showLabel }) => {
                const button = (
                    <ToolbarActionButton
                        key={action.id}
                        action={action}
                        showLabel={showLabel}
                        selectionTone={selectionTone}
                        inProgressLabel={inProgressLabel}
                    />
                )

                if (registerActionWidth == null || action.measureInStrip !== false) {
                    return button
                }

                return (
                    <span
                        key={action.id}
                        ref={registerActionWidth(action.id, showLabel)}
                        className='ui:inline-flex ui:shrink-0'
                    >
                        {button}
                    </span>
                )
            })}

            {showMoreMenu && (
                <>
                    {/* The trigger toggles: pressing it again closes the menu it opened. `StyledPopover`
                        excludes the anchor from its outside-press handler on purpose, so the press
                        reaches this button with the anchor still set — dismissal is ours to do. */}
                    <MoreTriggerButton
                        overflowMenuLabel={overflowMenuLabel}
                        expanded={menuOpen}
                        controls={menuId}
                        onOpen={(anchor) => setAnchorEl((current) => (current ? null : anchor))}
                    />

                    <StyledMenu
                        id={menuId}
                        anchorEl={anchorEl}
                        open={menuOpen}
                        onClose={() => setAnchorEl(null)}
                        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                    >
                        {overflowActions.map((action) => (
                            <StyledMenuItem
                                key={action.id}
                                {...overflowItemState(action, inProgressLabel)}
                                onClick={() => {
                                    setAnchorEl(null)
                                    action.onClick()
                                }}
                            >
                                <div
                                    className={cn(
                                        'ui:flex ui:items-center ui:gap-2',
                                        action.tone === 'danger' ? 'ui:text-beta-500' : 'ui:text-delta-700',
                                    )}
                                >
                                    {action.icon}
                                    <span>{action.label}</span>
                                </div>
                            </StyledMenuItem>
                        ))}
                    </StyledMenu>
                </>
            )}
        </div>
    )
}
