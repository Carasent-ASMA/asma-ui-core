import React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { StyledInputField } from 'src/components/inputs/input-field'
import { StyledFormLabel } from 'src/components/data-display/form-label'

const meta = {
    title: '*/Form Inputs',
    component: StyledInputField,
    tags: [],
    argTypes: {},
    args: {},
} satisfies Meta<typeof StyledInputField>

export default meta

// The four bare fields below are deliberate "no visible label" samples; name them so the matrix
// does not ship unlabelled controls (axe `label`, ASMA-8143). The name goes on `htmlInput`
// because that is the slot the real <input> gets, and it renders nothing visible.
export const FormInputs = (): JSX.Element => {
    return (
        <div>
            <h2>Not filled</h2>
            <StyledFormLabel title='Enabled' size='xl' />
            <div className={'ui:flex ui:max-w-lg ui:flex-col ui:gap-5'}>
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    slotProps={{ htmlInput: { 'aria-label': 'Not filled - enabled, no label' } }}
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    label='Not filled - only label'
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    placeholder='Not filled - only placeholder'
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    label='Not filled - label and placeholder'
                    placeholder='Not filled - label and placeholder'
                />
                <h5>Error</h5>
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    error
                    slotProps={{ htmlInput: { 'aria-label': 'Not filled - error, no label' } }}
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    error
                    placeholder='Not filled, only placeholder'
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    error
                    label='Not filled'
                    placeholder='Not filled'
                />
                <h5>Disabled</h5>
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    disabled
                    slotProps={{ htmlInput: { 'aria-label': 'Not filled - disabled, no label' } }}
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    disabled
                    placeholder='Not filled'
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    disabled
                    label='Not filled'
                    placeholder='Not filled'
                />
                <h5>Readonly</h5>
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    readOnly
                    slotProps={{ htmlInput: { 'aria-label': 'Not filled - read-only, no label' } }}
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    readOnly
                    placeholder='Not filled'
                />
                <StyledInputField
                    autoComplete='off'
                    size='small'
                    dataTest='not-filled'
                    readOnly
                    label='Not filled'
                    placeholder='Not filled'
                />
            </div>
        </div>
    )
}

/** Every outlined single-line field in the matrix must measure 40px (Figma standard). */
// axe: color-contrast (text/background contrast below the 4.5:1 threshold); heading-order (heading levels are not in descending order); label-title-only (form element is labelled only by title/aria-describedby). ASMA-8136 allowlist - see docs/a11y-allowlist.md
FormInputs.parameters = { a11y: { test: 'todo' } }

export const FormInputsHeightConsistency: StoryObj<typeof StyledInputField> = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold); heading-order (heading levels are not in descending order); label-title-only (form element is labelled only by title/aria-describedby). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => <FormInputs />,
    play: async ({ canvas }) => {
        const shells = canvas.getAllByTestId('not-filled-shell')
        await expect(shells.length).toBeGreaterThan(0)
        for (const shell of shells) {
            await expect(shell.getBoundingClientRect().height).toBe(40)
        }
    },
}
