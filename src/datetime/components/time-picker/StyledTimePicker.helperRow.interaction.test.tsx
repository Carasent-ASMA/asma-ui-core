import { afterEach, describe, it } from 'vitest'
import { expect, waitFor } from 'src/test-utils/interaction-api'
import { cleanup, mount } from 'src/test-utils/renderInteraction'
import { StyledTimePicker } from './StyledTimePicker'

/**
 * ASMA-9687. The time picker's helper row sits flush under its 40px field and is 24px tall, with its own 4px top
 * padding — Figma's Time picker (`Helper text`, 24px, directly under `Input field`) and every other ui-core input.
 *
 * A `mt-1` carried over from MUI's FormHelperText (ASMA-7573) stacked a 4px margin on top of that padding, so a time
 * picker stood 4px taller than the design: the Send SMS card's next field sat 44px under the Time field instead of 40.
 * Measured in Chromium, because this is layout and jsdom has none.
 */
const FIELD_HEIGHT = 40
const HELPER_ROW_HEIGHT = 24

const mountPicker = async (props: { helperText?: string } = {}) => {
    mount(<StyledTimePicker dataTest='helper-row-picker' title='Time' locale='en' onSelect={() => undefined} {...props} />)
    const input = await waitFor(async () => {
        const element = document.querySelector<HTMLElement>('[data-testid="helper-row-picker"]')
        await expect(element).not.toBeNull()
        return element!
    })
    // The field box and the helper row are the two children of the field's column.
    const column = input.closest<HTMLElement>('.ui\\:group')!
    const [fieldBox, helperRow] = Array.from(column.children) as HTMLElement[]
    return { fieldBox: fieldBox!, helperRow: helperRow!, column }
}

describe('StyledTimePicker helper row (ASMA-9687)', () => {
    afterEach(cleanup)

    it('sits flush under the field, with no margin of its own', async () => {
        const { fieldBox, helperRow } = await mountPicker()

        await expect(helperRow.getBoundingClientRect().top).toBe(fieldBox.getBoundingClientRect().bottom)
        await expect(getComputedStyle(helperRow).marginTop).toBe('0px')
    })

    it('keeps an empty row 24px tall, so the field and its row together are 64px', async () => {
        const { fieldBox, helperRow, column } = await mountPicker()

        await expect(fieldBox.getBoundingClientRect().height).toBe(FIELD_HEIGHT)
        await expect(helperRow.getBoundingClientRect().height).toBe(HELPER_ROW_HEIGHT)
        await expect(column.getBoundingClientRect().height).toBe(FIELD_HEIGHT + HELPER_ROW_HEIGHT)
    })

    it('keeps a one-line message in the same 24px row', async () => {
        const { fieldBox, helperRow } = await mountPicker({ helperText: 'Inside the prohibited period' })

        await expect(helperRow.getBoundingClientRect().top).toBe(fieldBox.getBoundingClientRect().bottom)
        await expect(helperRow.getBoundingClientRect().height).toBe(HELPER_ROW_HEIGHT)
    })
})
