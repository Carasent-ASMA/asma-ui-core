import { useState } from 'react'
import { MinimizableDialog } from '../MinimizableDialog'
import { StyledButton } from 'src/components/inputs/button'
import { StyledSelectExample } from 'src/components/inputs/select/story/components/StyledSelectExample'
import { cn } from 'src/helpers/cn'

const meta = {
    title: 'Feedback/Dialog Minimizable',
}

export default meta

export const DialogMinimizable = (): JSX.Element => {
    const [open, setOpen] = useState(false)
    const [fullScreen, setFullScreen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const handleClose = () => {
        setIsSaving(true)
        setTimeout(() => {
            setIsSaving(false)
            setOpen(false)
        }, 1500)
    }

    return (
        <div>
            <StyledButton dataTest='open-minimize-dialog-button' onClick={() => setOpen(true)}>
                Open minimizable dialog
            </StyledButton>
            <MinimizableDialog
                dataTest='test'
                fullScreenState={fullScreen}
                handleFullScreenState={() => setFullScreen(!fullScreen)}
                // onCloseText='Close'
                // onMinimizeText='Minimize'
                // onExpandText='Expand'
                // onFullScreenText='Full screen'
                title='Ny stilling og utplassering'
                open={open}
                onClose={handleClose}
                label='Adevinta ASA'
                // className='w-[600px] max-h-[800px]'
                className={cn('ui:max-w-[850px]')}
                primaryButtonText={isSaving ? '' : 'Save'}
                primaryButtonLoading={isSaving}
                onPrimaryButtonClick={handleClose}
                secondaryButtonText='Cancel'
                onSecondaryButtonClick={handleClose}
                actionNode={
                    <StyledButton dataTest='edit-button' variant='text'>
                        Edit
                    </StyledButton>
                }
                // extraActionsText='More Actions'
                // extraActions={[
                //     { label: 'Duplicate', onClick: () => console.log('duplicate') },
                //     { label: 'Delete', className: 'text-red-500', onClick: () => console.log('delete') },
                // ]}
                btnContainerClassName='ui:w-full'
                footerClassName='ui:gap-2 ui:pl-8'
                footerInfo={
                    <div className='ui:flex ui:w-full ui:items-center ui:justify-between ui:gap-4'>
                        <div className='ui:flex ui:flex-col ui:gap-0.5'>
                            <span className='ui:text-sm ui:font-semibold ui:text-delta-800'>Sist optdatert</span>
                            <span className='ui:text-sm'>03.04.2024 kl. 14.13</span>
                            <span className='ui:text-sm'>av KristianAO</span>
                        </div>

                        <div className='ui:flex ui:flex-col ui:gap-1'>
                            <span className='ui:text-sm ui:font-semibold ui:text-delta-800'>Lagt til i registeret</span>
                            <span className='ui:text-sm'>05.04.2024 kl. 14.13</span>
                            <span className='ui:text-sm'>av Kristian Thyholdt</span>
                        </div>
                    </div>
                }
            >
                {(props) => (
                    <>
                        <div className='ui:px-4 ui:text-delta-800'>{JSON.stringify(props)}</div>
                        <div className='ui:flex ui:flex-col ui:gap-y-3 ui:overflow-y-scroll ui:p-4'>
                            <div>
                                Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum
                                has been the industry's standard dummy text ever since the 1500s, when an unknown
                                printer took a galley of type and scrambled it to make a type specimen book. It has
                                survived not only five centuries, but also the leap into electronic typesetting,
                                remaining essentially unchanged. It was popularised in the 1960s with the release of
                                Letraset sheets containing Lorem Ipsum passages, and more recently with desktop
                                publishing software like Aldus PageMaker including versions of Lorem Ipsum.
                            </div>
                            <StyledSelectExample />
                            <div>
                                Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum
                                has been the industry's standard dummy text ever since the 1500s, when an unknown
                                printer took a galley of type and scrambled it to make a type specimen book. It has
                                survived not only five centuries, but also the leap into electronic typesetting,
                                remaining essentially unchanged. It was popularised in the 1960s with the release of
                                Letraset sheets containing Lorem Ipsum passages, and more recently with desktop
                                publishing software like Aldus PageMaker including versions of Lorem Ipsum.
                            </div>
                            <div>
                                Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum
                                has been the industry's standard dummy text ever since the 1500s, when an unknown
                                printer took a galley of type and scrambled it to make a type specimen book. It has
                                survived not only five centuries, but also the leap into electronic typesetting,
                                remaining essentially unchanged. It was popularised in the 1960s with the release of
                                Letraset sheets containing Lorem Ipsum passages, and more recently with desktop
                                publishing software like Aldus PageMaker including versions of Lorem Ipsum.
                            </div>
                            <StyledSelectExample />
                            <div>
                                Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum
                                has been the industry's standard dummy text ever since the 1500s, when an unknown
                                printer took a galley of type and scrambled it to make a type specimen book. It has
                                survived not only five centuries, but also the leap into electronic typesetting,
                                remaining essentially unchanged. It was popularised in the 1960s with the release of
                                Letraset sheets containing Lorem Ipsum passages, and more recently with desktop
                                publishing software like Aldus PageMaker including versions of Lorem Ipsum.
                            </div>
                            <div>
                                Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum
                                has been the industry's standard dummy text ever since the 1500s, when an unknown
                                printer took a galley of type and scrambled it to make a type specimen book. It has
                                survived not only five centuries, but also the leap into electronic typesetting,
                                remaining essentially unchanged. It was popularised in the 1960s with the release of
                                Letraset sheets containing Lorem Ipsum passages, and more recently with desktop
                                publishing software like Aldus PageMaker including versions of Lorem Ipsum.
                            </div>
                        </div>
                    </>
                )}
            </MinimizableDialog>
        </div>
    )
}

/** Saving (DIS-8): the primary button is busy; Cancel and X wait with "Wait until saved". */
export const BusyFooter = (): JSX.Element => (
    <MinimizableDialog
        dataTest='busy-dialog'
        open
        title='Ny stilling'
        onClose={() => undefined}
        className='ui:w-[520px]'
        primaryButtonText='Save'
        primaryButtonLoading
        onPrimaryButtonClick={() => undefined}
        secondaryButtonText='Cancel'
        onSecondaryButtonClick={() => undefined}
    >
        <p className='ui:p-4'>Content</p>
    </MinimizableDialog>
)
