import { useState } from 'react'
import { StyledButton } from '../../inputs/button'
import type { SaveStatusValue } from './saveStatus'
import { StyledSaveStatus } from './StyledSaveStatus'
import { useSaveStatus } from './useSaveStatus'

export default {
    title: 'Feedback/SaveStatus',
    component: StyledSaveStatus,
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: Saving status (33977:231364). The one save status of every editor (ASMA-9880): No changes, Unsaved changes, Saving... (after 0.4 s), Saved, Saved as draft, Not saved. 14/20 text, 20px icon 8px before it. Screen readers hear the start and result of a save, never "Unsaved changes".',
            },
        },
    },
}

const ALL: SaveStatusValue[] = ['no-changes', 'unsaved', 'saving', 'saved', 'saved-as-draft', 'not-saved']

export const AllStatuses = (): JSX.Element => (
    <div className='ui:m-6 ui:flex ui:flex-wrap ui:items-center ui:gap-10'>
        {ALL.map((status) => (
            <StyledSaveStatus key={status} status={status} />
        ))}
    </div>
)

export const Norwegian = (): JSX.Element => (
    <div className='ui:m-6 ui:flex ui:flex-wrap ui:items-center ui:gap-10'>
        {ALL.map((status) => (
            <StyledSaveStatus key={status} status={status} locale='no' />
        ))}
    </div>
)

export const WithSave = (): JSX.Element => {
    const [value, setValue] = useState('')
    const [saved, setSaved] = useState('')
    const [fail, setFail] = useState(false)
    const saveStatus = useSaveStatus({ isDirty: value !== saved })

    const save = (): void => {
        void saveStatus
            .track(
                new Promise<void>((resolve, reject) =>
                    setTimeout(() => (fail ? reject(new Error('Down')) : resolve()), 1200),
                ),
            )
            .then(() => setSaved(value))
            .catch(() => undefined)
    }

    return (
        <div className='ui:m-6 ui:flex ui:flex-col ui:gap-4'>
            <div className='ui:flex ui:flex-wrap ui:items-center ui:justify-end ui:gap-x-4 ui:gap-y-2'>
                <StyledSaveStatus status={saveStatus.status} />
                <StyledButton dataTest='save' variant='contained' onClick={save}>
                    Save
                </StyledButton>
            </div>
            <input
                aria-label='Name'
                className='ui:border ui:border-solid ui:border-delta-300 ui:p-2'
                value={value}
                onChange={(event) => setValue(event.target.value)}
            />
            <label className='ui:flex ui:items-center ui:gap-2'>
                <input type='checkbox' checked={fail} onChange={(event) => setFail(event.target.checked)} />
                Make the next save fail
            </label>
        </div>
    )
}
