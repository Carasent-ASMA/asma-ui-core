import { StyledButton } from 'src/components/inputs/button'
import React, { useId, useLayoutEffect, useRef, useState } from 'react'
import { firstTabbable } from 'src/helpers/focusable'
import clsx from 'clsx'
import { cn } from 'src/helpers/cn'
import styles from './MinimizableDialog.module.scss'
import { StyledMenu, StyledMenuItem } from 'src/components/navigation/menu'
import { useToggleMenuVisibility } from 'src/hooks/useToggleMenuVisibility.hook'
import { useFocusTrap } from 'src/hooks/useFocusTrap.hook'
import { focusMostRecentDockedDialog, useMinimizableDialogEscape } from 'src/hooks/useMinimizableDialogEscape.hook'
import { OverlayBackOwnerContext, useBackCloses } from 'src/hooks/useBackCloses.hook'
import { StyledTooltip } from 'src/components/data-display/tooltip'
import type { IMinimizableDialogProps } from './types'
import { fullScreenFieldWidthVars } from 'src/components/inputs/field-styles'
import { useDialogHeaderPinning } from 'src/components/feedback/dialog/useDialogHeaderPinning'
import {
    DIALOG_HEADER_ACTIONS_ROW_CLASSES,
    DIALOG_HEADER_BUTTONS_CLASSES,
    DIALOG_HEADER_CLASSES,
    DIALOG_HEADER_LABEL_CLASSES,
    DIALOG_HEADER_ROW_TITLE_BOX_CLASSES,
    DIALOG_HEADER_TITLE_ROW_CLASSES,
    DIALOG_TITLE_CLASSES,
    dialogContentFlowClasses,
    dialogScrollerStyle,
} from 'src/components/feedback/dialog/dialogHeaderStyles'
import {
    ArrowExpandIcon,
    ArrowShrinkIcon,
    CloseIcon,
    DotsVerticalIcon,
    KeyboardCapslockIcon,
    MinimizeIcon,
} from 'src/components/icons'

export const MinimizableDialog: React.FC<IMinimizableDialogProps> = ({
    onCloseText = '',
    onMinimizeText = '',
    onExpandText = '',
    onFullScreenText = '',
    showCloseIcon = true,
    showMinimizeIcon = true,
    showExpandIcon = true,
    showFullScreenIcon = true,
    title,
    label,
    children,
    open,
    onClose,
    className = '',
    primaryButtonText,
    primaryButtonLoading = false,
    primaryButtonDisabled,
    primaryButtonDisabledReason,
    secondaryButtonText,
    onPrimaryButtonClick,
    onSecondaryButtonClick,
    dataTest,
    actionNode,
    extraActions,
    extraActionsText,
    btnContainerClassName,
    footerClassName,
    footerInfo,
    locale = 'en',
    enableFullscreen = true,
    fullscreenLockedReason,
    fullScreenState,
    handleFullScreenState,
    minimizedState,
    handleMinimizedState,
}) => {
    const [internalMinimized, setInternalMinimized] = useState(false)
    const minimized = minimizedState ?? internalMinimized
    const setMinimized = (next: boolean) =>
        handleMinimizedState ? handleMinimizedState(next) : setInternalMinimized(next)
    const [fullscreen, setFullscreen] = useState(false)
    const { open: extraActionsOpen, anchorEl, handleOpen, handleClose, triggerProps: extraActionsTriggerProps } = useToggleMenuVisibility()
    const panelRef = useRef<HTMLDivElement | null>(null)
    const minimizedPanelRef = useRef<HTMLDivElement | null>(null)
    const wasOpenRef = useRef(false)
    const returnFocusRef = useRef<HTMLElement | null>(null)
    const titleId = useId()
    // ASMA-8737: header + content scroll together; the header is sticky only while pinned.
    const bodyRef = useRef<HTMLDivElement>(null)
    const {
        headerRef,
        pinned,
        hidden: headerHidden,
        scrollPaddingTop,
        scrollPaddingBottom,
    } = useDialogHeaderPinning(bodyRef)

    // A running primary action keeps the panel open (Esc / X would hide the running request).
    const busyReason = locale === 'en' ? 'Wait until saved' : 'Vent til lagringen er ferdig'
    const closeWhenIdle = (): false | void => {
        if (primaryButtonLoading) return false
        onClose()
    }

    const fullScreen = fullScreenState ?? fullscreen
    const isFullScreenActive = fullScreen && !minimized
    /** A dialog that only runs fullscreen: the toggle is shown disabled, never taken away. */
    const isFullscreenLocked = Boolean(fullscreenLockedReason)

    // Only the fullscreen state shows a page-covering backdrop (below) and is actually modal — the
    // default corner-docked panel is a non-modal floating widget that must NOT trap focus.
    useFocusTrap(open && isFullScreenActive, panelRef)

    // Back closes this panel only in fullscreen, through `closeWhenIdle`, the same callback as ✕
    // (BACK-3). Windowed or minimized it is part of the page, so Back navigates as usual (BACK-1,
    // PAGE-4, ASMA-8471 AC9). The registry skips an entry covered by an open native modal <dialog>,
    // so a `StyledDialog` on top keeps the Back press however late this panel mounted (`panelRef`).
    useBackCloses({ active: open && isFullScreenActive, requestClose: closeWhenIdle, ownerRef: panelRef })

    // Escape follows ✕ in every state: fullscreen it closes the top Back layer (itself or an inner
    // one), docked or minimized it closes itself when focused and otherwise the newest docked dialog
    // not busy.
    const closedFromPageRef = useMinimizableDialogEscape({
        open,
        coversPage: isFullScreenActive,
        minimized,
        busy: primaryButtonLoading,
        requestClose: closeWhenIdle,
        panelRef,
        barRef: minimizedPanelRef,
    })

    // Closing unmounts the panel; unless focus already went somewhere on purpose, hand it back to
    // whatever opened the dialog instead of dropping it on <body> (WCAG 2.4.3).
    useLayoutEffect(() => {
        const justOpened = open && !wasOpenRef.current
        const justClosed = !open && wasOpenRef.current
        wasOpenRef.current = open

        if (justClosed) {
            const opener = returnFocusRef.current
            returnFocusRef.current = null
            const closedFromPage = closedFromPageRef.current
            closedFromPageRef.current = false
            const focusWasLost = !document.activeElement || document.activeElement === document.body
            if (focusWasLost && !closedFromPage) {
                if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true })
                else focusMostRecentDockedDialog()
            }
            return
        }

        if (!justOpened) return
        returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }, [closedFromPageRef, open])

    // Both panels stay mounted — the `hidden` class is only `h-0 w-0`, so the hidden one's controls
    // would still be tabbable. `inert` is what actually removes it from the tab order, and it is set
    // here rather than as a prop because React 18 has no boolean `inert`: `inert={false}` renders
    // `inert="false"`, which HTML still reads as inert.
    useLayoutEffect(() => {
        panelRef.current?.toggleAttribute('inert', minimized)
        minimizedPanelRef.current?.toggleAttribute('inert', !minimized)
    }, [minimized])

    if (!open) return null

    const fullScreenDialogStyle: React.CSSProperties | undefined = isFullScreenActive
        ? {
              right: 'auto',
              bottom: 'auto',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 'min(1000px, calc(100vw - 32px))',
              height: '95dvh',
              ...fullScreenFieldWidthVars,
          }
        : undefined

    const fullScreenTooltipTitle = fullScreen
        ? locale === 'en'
            ? 'Exit full screen'
            : 'Avslutt fullskjerm'
        : locale === 'en'
        ? 'Full screen'
        : 'Fullskjerm'

    const showPrimaryButton = primaryButtonText ?? primaryButtonLoading

    const showButtons = showPrimaryButton || secondaryButtonText

    // While the primary action runs, the secondary action waits with the same reason as Esc and X (DIS-8).
    const footerButtons = (
        <>
            {secondaryButtonText && onSecondaryButtonClick && (
                <StyledButton
                    dataTest='cancel-button'
                    variant='outlined'
                    disabled={primaryButtonLoading}
                    disabledReason={busyReason}
                    onClick={onSecondaryButtonClick}
                >
                    {secondaryButtonText}
                </StyledButton>
            )}
            {showPrimaryButton && onPrimaryButtonClick && (
                <StyledButton
                    dataTest='save-button'
                    loading={primaryButtonLoading}
                    locale={locale}
                    disabled={primaryButtonDisabled}
                    disabledReason={primaryButtonDisabledReason}
                    onClick={onPrimaryButtonClick}
                >
                    {primaryButtonText}
                </StyledButton>
            )}
        </>
    )

    // Toggling makes the panel holding the just-pressed button inert, so focus has to be handed to
    // the panel that became visible or it dies there (WCAG 2.4.3). Aim for the counterpart toggle;
    // fall back to whatever is reachable, because that toggle is optional — hidden on mobile, or by
    // `showMinimizeIcon`/`showExpandIcon`.
    const toggleMinimized = (): void => {
        const revealed = minimized ? panelRef : minimizedPanelRef
        setMinimized(!minimized)
        requestAnimationFrame(() => {
            const panel = revealed.current
            if (!panel) return
            const counterpart = panel.querySelector<HTMLElement>('[data-testid="minimize-button"]')
            ;(counterpart ?? firstTabbable(panel))?.focus({ preventScroll: true })
        })
    }

    const titleNode = (
        <div id={titleId} className={DIALOG_TITLE_CLASSES}>
            {title}
        </div>
    )

    return (
        <>
            {isFullScreenActive && <div className='ui:fixed ui:inset-0 ui:z-51 ui:bg-[rgb(98,110,126)]/70' />}

            <div
                ref={minimizedPanelRef}
                style={{ zIndex: 51 }}
                className={cn(
                    styles['dialog'],
                    !minimized && styles['hidden'],
                    // Narrower than a phone: the minimized bar fits the screen (right-4 + a 16px left gap).
                    minimized && 'ui:max-xs:w-[calc(100vw-32px)]',
                )}
            >
                <div
                    className={clsx('ui:flex ui:items-center ui:justify-between', !minimized && 'ui:hidden')}
                    data-testid={dataTest}
                >
                    {/* The bar alone stays one line; the full title shows on hover and on keyboard focus. */}
                    <StyledTooltip title={title} placement='top'>
                        <div
                            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a keyboard user reaches the truncated title's tooltip here
                            tabIndex={0}
                            data-testid='minimized-title'
                            // Inset ring: the bar clips overflow, so an outside outline would be cut off.
                            className='ui:text-delta-800 ui:min-w-0 ui:truncate ui:text-lg ui:font-semibold ui:focus-visible:-outline-offset-2'
                        >
                            {title}
                        </div>
                    </StyledTooltip>
                    <div className='ui:flex ui:items-center ui:gap-x-1'>
                        {showExpandIcon && (
                            <StyledTooltip title={locale === 'en' ? 'Expand' : 'Utvid'}>
                                <div>
                                    <StyledButton
                                        dataTest='minimize-button'
                                        aria-label={!onExpandText ? (locale === 'en' ? 'Expand' : 'Utvid') : undefined}
                                        variant='text'
                                        size='small'
                                        onClick={toggleMinimized}
                                        endIcon={<KeyboardCapslockIcon height={20} width={20} color='text-gama-500' />}
                                    >
                                        {onExpandText}
                                    </StyledButton>
                                </div>
                            </StyledTooltip>
                        )}
                        {showCloseIcon && (
                            <StyledTooltip
                                title={locale === 'en' ? 'Close' : 'Lukk'}
                                open={primaryButtonLoading ? false : undefined}
                            >
                                <div>
                                    <StyledButton
                                        dataTest='close-button'
                                        aria-label={!onCloseText ? (locale === 'en' ? 'Close' : 'Lukk') : undefined}
                                        variant='textGray'
                                        size='small'
                                        disabled={primaryButtonLoading}
                                        disabledReason={busyReason}
                                        onClick={closeWhenIdle}
                                        endIcon={<CloseIcon height={20} width={20} color='text-delta-700' />}
                                    >
                                        {onCloseText}
                                    </StyledButton>
                                </div>
                            </StyledTooltip>
                        )}
                    </div>
                </div>
            </div>
            <div
                ref={panelRef}
                style={fullScreenDialogStyle}
                // Semantic dialog identity only while actually modal (backdrop shown) — the corner-
                // docked state is a non-modal widget and shouldn't announce as a dialog.
                role={isFullScreenActive ? 'dialog' : undefined}
                aria-modal={isFullScreenActive ? true : undefined}
                aria-labelledby={isFullScreenActive ? titleId : undefined}
                className={cn(
                    'ui:fixed ui:right-4 ui:bottom-4 ui:z-51 ui:rounded-lg ui:bg-white ui:shadow-[0_4px_40px_0px_rgba(34,33,51,0.4)] ui:transition-all ui:duration-300',
                    // Narrower than a phone: the docked panel (shrink-to-fit, pinned right) stays on screen.
                    'ui:max-xs:max-w-[calc(100vw-32px)]',
                    className && !minimized && !fullScreen ? className : '',
                    minimized && 'ui:size-0! ui:opacity-0 ui:duration-0',
                    isFullScreenActive && 'ui:fixed ui:duration-0',
                )}
                data-testid={dataTest}
            >
                <OverlayBackOwnerContext.Provider value={panelRef}>
                <div className={clsx('ui:flex ui:flex-col', fullScreen && !minimized && 'ui:h-full')}>
                {/* ASMA-8737: the header scrolls in here with the content, and is sticky only while it is
                    pinned; the footer below stays put. */}
                <div
                    ref={bodyRef}
                    data-dialog-body=''
                    className={cn(
                        'ui:flex ui:min-h-0 ui:grow ui:flex-col ui:overflow-y-auto ui:overscroll-contain',
                        'ui:**:data-dialog-footer:sticky ui:**:data-dialog-footer:bottom-0 ui:**:data-dialog-footer:z-2 ui:**:data-dialog-footer:bg-white',
                    )}
                    style={dialogScrollerStyle(scrollPaddingTop, scrollPaddingBottom)}
                >
                <div
                    ref={headerRef}
                    data-dialog-header=''
                    data-header-pinned={pinned ? 'true' : 'false'}
                    aria-hidden={headerHidden || undefined}
                    hidden={headerHidden}
                    className={cn(
                        DIALOG_HEADER_CLASSES,
                        'ui:rounded-t-lg',
                        pinned && 'ui:sticky ui:top-0 ui:z-2',
                        headerHidden && 'ui:hidden',
                    )}
                >
                    <div className={label ? DIALOG_HEADER_ACTIONS_ROW_CLASSES : DIALOG_HEADER_TITLE_ROW_CLASSES}>
                        {label && (
                            <div className={DIALOG_HEADER_LABEL_CLASSES}>{label}</div>
                        )}

                        {!label && <div className={DIALOG_HEADER_ROW_TITLE_BOX_CLASSES}>{titleNode}</div>}
                        <div
                            className={cn(
                                DIALOG_HEADER_BUTTONS_CLASSES,
                                'ui:max-xs:flex-wrap ui:max-xs:justify-end ui:max-xs:gap-y-1',
                            )}
                        >
                            {actionNode}
                            {/* Offered in fullscreen too: taking it away left the header's learned
                                triad a control short, and a dialog the user had sent fullscreen could
                                only be closed, not parked (hide-or-disable HOD-4). */}
                            {showMinimizeIcon && (
                                <StyledTooltip title={locale === 'en' ? 'Minimize' : 'Minimer'}>
                                    <div>
                                        <StyledButton
                                            dataTest='minimize-button'
                                            aria-label={
                                                !onMinimizeText ? (locale === 'en' ? 'Minimize' : 'Minimer') : undefined
                                            }
                                            variant='textGray'
                                            size='small'
                                            onClick={toggleMinimized}
                                            endIcon={<MinimizeIcon height={20} width={20} color='text-delta-700' />}
                                        >
                                            {onMinimizeText}
                                        </StyledButton>
                                    </div>
                                </StyledTooltip>
                            )}
                            {/* A locked dialog keeps the control and explains itself, rather than
                                dropping it — see `fullscreenLockedReason`. */}
                            {(enableFullscreen || isFullscreenLocked) && showFullScreenIcon && (
                                <StyledTooltip
                                    title={fullScreenTooltipTitle}
                                    open={isFullscreenLocked ? false : undefined}
                                >
                                    <div>
                                        <StyledButton
                                            dataTest='fullscreen-button'
                                            aria-label={!onFullScreenText ? fullScreenTooltipTitle : undefined}
                                            variant='textGray'
                                            size='small'
                                            disabled={isFullscreenLocked}
                                            disabledReason={fullscreenLockedReason}
                                            onClick={() => {
                                                if (fullScreenState !== undefined && handleFullScreenState) {
                                                    handleFullScreenState(!fullScreen)
                                                } else {
                                                    setFullscreen(!fullscreen)
                                                }
                                            }}
                                            endIcon={
                                                fullScreen ? (
                                                    <ArrowShrinkIcon width={20} height={20} color='text-delta-700' />
                                                ) : (
                                                    <ArrowExpandIcon width={20} height={20} color='text-delta-700' />
                                                )
                                            }
                                        >
                                            {onFullScreenText}
                                        </StyledButton>
                                    </div>
                                </StyledTooltip>
                            )}

                            {showCloseIcon && (
                                <StyledTooltip
                                    title={locale === 'en' ? 'Close' : 'Lukk'}
                                    open={primaryButtonLoading ? false : undefined}
                                >
                                    <div>
                                        <StyledButton
                                            dataTest='close-button'
                                            aria-label={!onCloseText ? (locale === 'en' ? 'Close' : 'Lukk') : undefined}
                                            variant='textGray'
                                            size='small'
                                            disabled={primaryButtonLoading}
                                            disabledReason={busyReason}
                                            onClick={closeWhenIdle}
                                            endIcon={<CloseIcon height={20} width={20} color='text-delta-700' />}
                                        >
                                            {onCloseText}
                                        </StyledButton>
                                    </div>
                                </StyledTooltip>
                            )}
                        </div>
                    </div>

                    {/* Its own full-width row under a label, never truncated or clamped (ASMA-8737). */}
                    {label && titleNode}
                </div>
                <div data-dialog-content-flow='' className={pinned ? 'ui:isolate ui:grow' : dialogContentFlowClasses(pinned)}>
                    {typeof children === 'function' ? children({ fullScreen }) : children}
                </div>
                </div>


                    {(((Array.isArray(extraActions) && extraActions.length) || typeof extraActions === 'function') &&
                        extraActionsText) ||
                    footerInfo ? (
                        <div
                            className={cn(
                                'ui:border-delta-200 ui:flex ui:items-center ui:justify-between ui:border-0 ui:border-t ui:border-solid ui:bg-white ui:p-4',
                                footerClassName,
                            )}
                        >
                            {Array.isArray(extraActions) && extraActions.length && extraActionsText ? (
                                <>
                                    <StyledButton
                                        dataTest='extra-actions-button'
                                        variant='textGray'
                                        startIcon={<DotsVerticalIcon width={24} height={24} />}
                                        {...extraActionsTriggerProps}
                                        onClick={handleOpen}
                                    >
                                        {extraActionsText}
                                    </StyledButton>

                                    <StyledMenu open={extraActionsOpen} anchorEl={anchorEl} onClose={handleClose}>
                                        {extraActions.map((a) => (
                                            <StyledMenuItem key={a.label} className={a.className} onClick={a.onClick}>
                                                {a.label}
                                            </StyledMenuItem>
                                        ))}
                                    </StyledMenu>
                                </>
                            ) : (
                                extraActionsText &&
                                typeof extraActions === 'function' && (
                                    <StyledButton dataTest='extra-action-button' variant='text' onClick={extraActions}>
                                        {extraActionsText}
                                    </StyledButton>
                                )
                            )}{' '}
                            {footerInfo}
                            {showButtons ? (
                                <div className={cn('ui:flex ui:justify-end ui:gap-x-2', btnContainerClassName)}>
                                    {footerButtons}
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <>
                            {showButtons ? (
                                <div
                                    className={cn(
                                        'ui:border-delta-200 ui:flex ui:justify-end ui:gap-x-2 ui:border-t ui:p-4',
                                        btnContainerClassName,
                                    )}
                                >
                                    {footerButtons}
                                </div>
                            ) : null}
                        </>
                    )}
                </div>
                </OverlayBackOwnerContext.Provider>
            </div>
        </>
    )
}
