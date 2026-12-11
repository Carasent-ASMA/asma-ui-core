import { useContext, useMemo, useState, type ReactNode } from 'react'

import { DialogBusyContext, useReportDialogBusy, WAIT_UNTIL_SAVED } from '../DialogBusyContext'

import { DotsVerticalIcon } from 'src/components/icons'
import { StyledTooltip } from 'src/components/data-display/tooltip/StyledTooltip'
import { StyledButton, type StyledButtonType } from 'src/components/inputs/button'
import { StyledMenu } from 'src/components/navigation/menu/StyledMenu'
import { StyledMenuItem } from 'src/components/navigation/menu/StyledMenuItem'
import { cn } from 'src/helpers/cn'
import { consumerOverrides } from 'src/helpers/classOverride'
import { useElementWidthPx } from 'src/hooks/useElementWidthPx'
import { useMaxXsMediaQuery } from 'src/hooks/useMediaQuery.hook'
import { useWidthRegistry } from 'src/hooks/useWidthRegistry'

import {
    planToolbarActions,
    type DynamicToolbarAction,
    type PlannedToolbarActions,
} from '../../../custom/module/header-layout/planToolbarActions'
import { overflowItemState, ToolbarActionButton } from '../../../custom/module/header-layout/ToolbarActionGroup'
import { useToolbarTranslations, type ToolbarLocale } from '../../../custom/module/header-layout/useTranslations'

/**
 * Figma states the left cluster by action COUNT, not by available width: at the same 600px
 * frame it draws both `State=Edit` (one action, inline and labelled) and `State=More` (the
 * icon-only overflow trigger). So from two actions up the cluster is always the More menu,
 * even on a wide dialog. A lone action stays inline and only its *label* answers to width —
 * Figma `Mobile=on, State=Edit` is that same Delete rendered icon-only.
 */
const OVERFLOW_FROM_ACTION_COUNT = 2

/**
 * Figma specifies only the two endpoints of the responsive band — the 600px desktop
 * footer (16px padding/gap) and the 360px mobile footer (8px padding/gap). The switch
 * point between them is ours; 470 matches the container query the one existing
 * hand-rolled implementation already shipped (`adopus-app-directory` NoteFormFooter),
 * so migrating it is a visual no-op.
 */
const COMPACT_BREAKPOINT_PX = 470
const GAP_PX = 8
const KEY_RIGHT_CLUSTER = 'dialog-footer-right'
const KEY_MORE_BUTTON = 'dialog-footer-more'
const actionKey = (id: string, showLabel: boolean): string => `dialog-footer-action:${id}:${showLabel ? 'label' : 'icon'}`

/** One of the two right-cluster buttons (Figma "Right": Cancel + primary). */
export interface StyledDialogFooterButton {
    label: string
    onClick?: () => void
    /** Rendered as `aria-disabled`, not native `disabled`: the button stays focusable, so keyboard users reach its `tooltip`. A click does nothing. */
    disabled?: boolean
    /** `submit` lets the footer drive the surrounding `<form>` without a click handler. */
    type?: 'button' | 'submit' | 'reset'
    /** Overrides the cluster default (`contained` for primary, `outlined` for secondary). */
    variant?: StyledButtonType
    /** Renders in the destructive palette (Figma `Danger = on`). */
    tone?: 'default' | 'danger'
    icon?: ReactNode
    /** Trailing icon. `loading` supplies its own and wins. */
    endIcon?: ReactNode
    /**
     * Marks the button busy: a spinner sits centred over the label, which stays in the layout
     * (invisible, still the accessible name), so the button keeps its width. It keeps focus and
     * ignores activation. Consumers previously swapped the label *for* a spinner, which changed
     * the button's width mid-submit — hence the hard-coded `w-[98px]` workarounds in the footers
     * this replaces.
     */
    loading?: boolean
    /**
     * Pass a constant `tooltip` (e.g. 'Locked for editing') and toggle `disabled` separately.
     * With `disabled` it is the reason the action is unavailable (`disabledReason`):
     * the button stays focusable and shows it on hover, focus and tap. Otherwise it is a plain
     * hint anchored on a wrapper.
     */
    tooltip?: ReactNode
    dataTest?: string
    ariaLabel?: string
}

export interface StyledDialogFooterProps {
    /**
     * Left cluster (Figma "Left"): destructive and utility actions.
     *
     * One action renders inline, keeping its label while it fits and collapsing to icon-only
     * when it does not. Two or more always collapse into the icon-only "More" menu, matching
     * the Figma `More` state — so the caller never branches on count or width itself.
     */
    leftActions?: DynamicToolbarAction[]
    /** Replaces the planned left cluster with arbitrary content — Figma's "Checkbox+Label" left variant, or footer info text. */
    leadingSlot?: ReactNode
    /** Outlined action left of the primary — Cancel. */
    secondaryAction?: StyledDialogFooterButton
    /** Rightmost contained action — Save changes / Add new …. */
    primaryAction?: StyledDialogFooterButton
    /** Pins the footer to the bottom of its scroll container, separated by its top border only. */
    fixed?: boolean
    /** Bottom corners rounded to sit flush inside a dialog paper. Pass `false` for a full-bleed page footer. */
    rounded?: boolean
    locale?: ToolbarLocale
    className?: string
    dataTest?: string
}

/**
 * Developer: alexandr.doicov@carasent.com
 *
 * @figmaNode wXrXt5uKNNzV2DnQCgyYZH#26769-135283
 * @remarks Figma "Dialog footer" component set. The Figma `State` property
 * (Create/Edit/More/Reset filter) is **not** a prop — it follows from the actions the caller
 * passes: one left action is `Edit`, two or more is `More`. `Mobile` is derived from the
 * **container** width, not the viewport, so a footer inside a narrow popover compacts even on
 * a desktop screen.
 *
 * Layout: `Left` cluster (planned, adaptive) · `Right` cluster (Cancel + primary, always
 * visible and never overflowed — the primary action must stay reachable).
 *
 * @param leftActions - left cluster; one action inline, two or more behind the More menu
 * @param leadingSlot - arbitrary left content, replaces `leftActions`
 * @param secondaryAction - outlined Cancel
 * @param primaryAction - contained primary
 * @param fixed - sticky bottom, separated by the top border only
 * @param rounded - rounded bottom corners (default `true`)
 */
export function StyledDialogFooter({
    leftActions = [],
    leadingSlot,
    secondaryAction,
    primaryAction,
    fixed = false,
    rounded = true,
    locale = 'en',
    className,
    dataTest = 'styled-dialog-footer',
}: StyledDialogFooterProps): JSX.Element {
    const dialogBusy = useContext(DialogBusyContext)
    const t = useToolbarTranslations(locale)
    const { ref: containerRef, widthPx: containerWidth } = useElementWidthPx<HTMLDivElement>()
    const { register, widths } = useWidthRegistry()
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

    const compact = containerWidth > 0 && containerWidth < COMPACT_BREAKPOINT_PX
    const paddingPx = compact ? 8 : 16

    /**
     * An icon-less action has nothing left to render once its label collapses — it would
     * become a blank button. Such an action keeps its label and moves into the More menu
     * instead. An explicit `canHideLabel` from the caller still wins.
     *
     * ponytail: the same hazard exists in `collapseLabelsFromLeft` for every planner
     * consumer (a `DynamicToolbar`/`PageHeader` action without an icon collapses to an
     * empty button too); fixing it there would change those components' width decisions,
     * so it is guarded here and reported separately.
     */
    const visibleLeftActions = useMemo(
        () =>
            leftActions
                .filter((action) => !action.hidden)
                .map((action) =>
                    action.icon == null && action.canHideLabel == null
                        ? { ...action, canHideLabel: false }
                        : action,
                ),
        [leftActions],
    )

    /* The right cluster is measured rather than estimated: its labels are caller-supplied
     * and never collapse, so whatever it takes is simply unavailable to the left cluster. */
    const rightClusterWidth = widths[KEY_RIGHT_CLUSTER] ?? 0
    const hasRightCluster = secondaryAction != null || primaryAction != null
    /* Narrower than a phone the right-hand buttons wrap one by one after the left cluster (`max-xs:`
     * classes below), so the left cluster is planned against the whole line. */
    const belowXs = useMaxXsMediaQuery()
    const leftAvailableWidth = Math.max(
        0,
        containerWidth - paddingPx * 2 - (belowXs ? 0 : rightClusterWidth + (hasRightCluster ? GAP_PX : 0)),
    )

    const plan = useMemo<PlannedToolbarActions>(() => {
        /* Two or more actions are the Figma `More` state outright — no width measurement,
         * so the menu does not appear and disappear as the dialog is resized. */
        if (visibleLeftActions.length >= OVERFLOW_FROM_ACTION_COUNT) {
            return { inlineActions: [], overflowActions: visibleLeftActions, showMoreMenu: true }
        }

        /* A lone action: width still decides label vs icon-only, and whether even the icon fits. */
        const planned = planToolbarActions({
            actions: visibleLeftActions,
            availableWidth: leftAvailableWidth,
            collapseLabels: true,
            resolveActionWidth: (action, showLabel) => widths[actionKey(action.id, showLabel)],
            moreButtonWidthPx: widths[KEY_MORE_BUTTON],
        })

        /* Figma `Mobile`: the left action is icon-only even when its label would fit (ASMA-8259).
         * The label stays its accessible name. An action that may not hide its label keeps it. */
        if (!compact) return planned
        return {
            ...planned,
            inlineActions: planned.inlineActions.map((planAction) =>
                planAction.action.canHideLabel === false ? planAction : { ...planAction, showLabel: false },
            ),
        }
    }, [visibleLeftActions, leftAvailableWidth, widths, compact])

    /* A running action in the More menu holds the dialog too: its menu item is not a StyledButton,
     * so StyledButton's own reporting never sees it. Inline actions already report through their
     * StyledButton. `leadingSlot` replaces the left cluster, so its actions cannot be running. */
    useReportDialogBusy(
        leadingSlot == null &&
            plan.overflowActions.some((action) => Boolean(action.loading) && action.holdsDialog !== false),
    )

    const renderButton = (
        button: StyledDialogFooterButton,
        fallbackVariant: StyledButtonType,
        key: string,
    ): JSX.Element => {
        /* On a disabled button the tooltip is the reason it is unavailable: StyledButton keeps it
         * focusable and shows the reason on hover, focus and tap (disabled-states DIS-1…DIS-4).
         * Loading keeps focus on the button instead of disabling it (submit-buttons §6). A disabled
         * button without a reason is still `aria-disabled`, not native `disabled`, so it stays in
         * the Tab order (DIS-3); its click is blocked here, and `preventDefault` also stops a
         * `type="submit"` button submitting its form. */
        const busySecondary = key === 'secondary' && dialogBusy?.busy
        const disabled = Boolean(button.disabled) || Boolean(busySecondary)
        const disabledReason = busySecondary ? (dialogBusy.busyReason ?? WAIT_UNTIL_SAVED[locale]) : button.tooltip
        const blocked = disabled || Boolean(button.loading)
        const element = (
            <StyledButton
                locale={locale}
                dataTest={button.dataTest ?? `${dataTest}-${key}`}
                variant={button.variant ?? fallbackVariant}
                error={button.tone === 'danger'}
                size='medium'
                type={button.type ?? 'button'}
                disabled={disabled && Boolean(disabledReason)}
                aria-disabled={blocked || undefined}
                disabledReason={disabledReason}
                loading={Boolean(button.loading)}
                startIcon={button.icon}
                endIcon={button.endIcon}
                onClick={blocked ? (event) => event.preventDefault() : button.onClick}
                aria-label={button.ariaLabel}
            >
                {button.label}
            </StyledButton>
        )

        return (
            <StyledTooltip arrow title={button.tooltip} open={disabled || !button.tooltip ? false : undefined}>
                <span className='ui:inline-flex'>{element}</span>
            </StyledTooltip>
        )
    }

    return (
        <div
            ref={containerRef}
            data-testid={dataTest}
            // Inside a `StyledDialog` the footer stays pinned while header and content scroll (ASMA-8737).
            data-dialog-footer=''
            className={cn(
                /* `self-stretch` is load-bearing: a footer is a full-width bar, but with no explicit
                 * cross-axis sizing it inherits the parent's align-items. A parent that centres or
                 * packs its cross axis (e.g. `flex flex-col items-center`) shrinks the footer to its
                 * buttons, leaving the separator floating mid-dialog instead of spanning it.
                 * `self-stretch` overrides that for this item only. Deliberately not `w-full`: with
                 * the footer's own `p-4`, a 100% width overflows the parent wherever box-sizing is
                 * content-box — which also perturbs the width the action planner measures. */
                'ui:border-delta-200 ui:flex ui:items-center ui:justify-end ui:self-stretch ui:border-0 ui:border-t ui:border-solid ui:bg-white',
                // Narrower than a phone: the left cluster and each right-hand button wrap one by one instead
                // of pushing the secondary button off the left edge (`justify-end` + nowrap) — the right
                // cluster dissolves into this row (`contents`), so e.g. Delete stays beside Cancel when they
                // fit. The left cluster keeps to the left edge (`mr-auto`), the buttons to the right.
                'ui:max-xs:flex-wrap ui:max-xs:gap-y-2',
                compact ? 'ui:gap-2 ui:p-2' : 'ui:gap-4 ui:p-4',
                rounded && 'ui:rounded-b-lg',
                /* Pinned to the bottom of the scroll container. The ASMA design system separates a
                 * fixed footer with the top border alone — no drop shadow. ASMA-9277: a consumer z-index
                 * (`z-10` over sticky content) replaces the default layer. */
                fixed && cn('ui:sticky ui:bottom-0', !consumerOverrides(className, 'z-index') && 'ui:z-1'),
                className,
            )}
        >
            {/* Narrower than a phone: the left cluster may shrink to the line, so a leading checkbox label
             * wraps instead of being pushed off the left edge. */}
            <div className='ui:max-xs:mr-auto ui:max-xs:min-w-0 ui:max-xs:shrink ui:flex ui:shrink-0 ui:flex-nowrap ui:items-center ui:gap-2'>
                {leadingSlot ?? (
                    <>
                        {plan.inlineActions.map(({ action, showLabel }) => (
                            <span
                                key={action.id}
                                ref={register(actionKey(action.id, showLabel))}
                                className='ui:inline-flex ui:shrink-0'
                            >
                                <ToolbarActionButton action={action} showLabel={showLabel} inProgressLabel={t.inProgress} />
                            </span>
                        ))}

                        {plan.showMoreMenu && (
                            <>
                                {/* Figma "More": outlined, icon-only, 40x40 — never labelled in a footer. */}
                                <span ref={register(KEY_MORE_BUTTON)} className='ui:inline-flex ui:shrink-0'>
                                    <StyledButton
                                        locale={locale}
                                        dataTest={`${dataTest}-more`}
                                        variant='outlined'
                                        size='medium'
                                        type='button'
                                        onClick={(event) => setAnchorEl(event.currentTarget)}
                                        aria-label={t.more}
                                        aria-haspopup='menu'
                                        aria-expanded={anchorEl != null}
                                        startIcon={<DotsVerticalIcon width={24} height={24} />}
                                    />
                                </span>

                                {/* Opens upward: a footer sits at the bottom edge of its container. */}
                                <StyledMenu
                                    anchorEl={anchorEl}
                                    open={anchorEl != null}
                                    onClose={() => setAnchorEl(null)}
                                    anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
                                    transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                                >
                                    {plan.overflowActions.map((action) => (
                                        <StyledMenuItem
                                            key={action.id}
                                            {...overflowItemState(action, t.inProgress)}
                                            onClick={() => {
                                                setAnchorEl(null)
                                                action.onClick()
                                            }}
                                        >
                                            {/* Figma "More" menu items are label-only: an action's icon
                                             * belongs to its inline button, not to its overflow row. */}
                                            <span className={action.tone === 'danger' ? 'ui:text-beta-500' : 'ui:text-delta-700'}>
                                                {action.label}
                                            </span>
                                        </StyledMenuItem>
                                    ))}
                                </StyledMenu>
                            </>
                        )}
                    </>
                )}
            </div>

            {hasRightCluster && (
                /* Figma "Right": flex-1 + justify-end, so it claims the slack and pins itself to the
                 * right edge while the Left cluster stays at the left edge. The measured node is the
                 * inner, non-growing span — measuring the flex-1 wrapper would report the width it
                 * grew to rather than the width the buttons need, leaving the left cluster no budget. */
                <span
                    className={cn(
                        'ui:flex ui:min-w-px ui:flex-1 ui:flex-nowrap ui:items-center ui:justify-end',
                        // Narrower than a phone the cluster dissolves into the footer row (see above).
                        'ui:max-xs:contents',
                    )}
                >
                    <span
                        ref={register(KEY_RIGHT_CLUSTER)}
                        className={cn(
                            'ui:flex ui:shrink-0 ui:flex-nowrap ui:items-center ui:gap-2',
                            'ui:max-xs:contents',
                        )}
                    >
                        {secondaryAction && renderButton(secondaryAction, 'outlined', 'secondary')}
                        {primaryAction && renderButton(primaryAction, 'contained', 'primary')}
                    </span>
                </span>
            )}
        </div>
    )
}
