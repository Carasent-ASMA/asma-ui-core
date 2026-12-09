import type { AutocompleteRenderInputParams } from '../StyledSelectAutocomplete'
import type { StoryObj, Meta } from '@storybook/react-vite'
import { StyledSelectAutocomplete, type StyledSelectAutocompleteProps } from '../StyledSelectAutocomplete'
import { ControlledAutocomplete, top100Films, type Film } from './components/StyledSelectAutocompleteExample'
import {
    useEffect,
    useMemo,
    useState,
    type AriaRole,
    type ComponentProps,
    type CSSProperties,
    type FC,
    type SyntheticEvent,
} from 'react'
import { StyledInputField } from '../../input-field'
import { expect, within, type UserEventObject } from 'storybook/test'
import { generateOptions, withRenderCounter } from './test-utils/perf'

declare global {
    interface Window {
        __getRenderCount: () => number
    }
}

/**
 * `renderInput` that gives the field an accessible name. `params.slotProps.htmlInput` carries the
 * combobox wiring (role, aria-expanded, aria-activedescendant, the reference ref), so the name has
 * to be merged into that slot rather than replace it — and it has to be a name, not a visible
 * `label`/`placeholder`, to keep these stories' pixels unchanged (axe `label`, ASMA-8143).
 */
const namedInput =
    (accessibleName: string) =>
    (params: AutocompleteRenderInputParams): JSX.Element => (
        <StyledInputField
            {...params}
            dataTest='input'
            slotProps={{
                ...params.slotProps,
                htmlInput: { ...params.slotProps.htmlInput, 'aria-label': accessibleName },
            }}
        />
    )

const meta = {
    title: 'Inputs/Styled Select Autocomplete',
    component: StyledSelectAutocomplete,
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Autocomplete](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=20474-27966) / Recipients pattern node 35715-151456.',
            },
        },
    },
    args: {
        dataTest: 'autocomplete',
        autoHeight: true,
        multiple: true,
        size: 'small',
    },
    argTypes: {
        autoHeight: { control: 'boolean' },
        allowSelectAll: { control: 'boolean' },
        multiple: { control: 'boolean' },
        selectAllLabel: { control: 'text' },
        size: { control: 'radio', options: ['small', 'medium'] },
        rowSize: { control: 'radio', options: ['compact', 'regular'] },
    },
} satisfies Meta<typeof StyledSelectAutocomplete>

export default meta
type Story = StoryObj<typeof StyledSelectAutocomplete<Film, true, false, false>>
type SingleStory = StoryObj<typeof StyledSelectAutocomplete<Film, false, false, false>>

const getAutocomplete = (canvasElement: HTMLElement) => {
    const canvas = within(canvasElement.ownerDocument.body)
    const input = canvas.getByRole('combobox')

    return { canvas, input }
}

const openAutocomplete = async (input: HTMLElement, userEvent: UserEventObject): Promise<void> => {
    await userEvent.click(input)
}

const selectOption = async (
    canvas: { findByRole: (role: AriaRole, opts: { name: string }) => Promise<HTMLElement> },
    userEvent: UserEventObject,
    name: string,
): Promise<void> => {
    const option = await canvas.findByRole('option', { name })
    await userEvent.click(option)
}

export const OpensOnClick: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)

        const listbox = await canvas.findByRole('listbox')
        await expect(listbox).toBeInTheDocument()
    },
}

/**
 * The combobox input must carry `autocomplete="off"` (as MUI's `useAutocomplete` did) — otherwise the
 * browser's form-history dropdown opens on top of the option list. It is declared on the `htmlInput`
 * slot, which `StyledInputField` used to overwrite with its own `undefined` top-level prop.
 */
export const SuppressesBrowserAutofill: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement }) => {
        const { input } = getAutocomplete(canvasElement)

        await expect(input).toHaveAttribute('autocomplete', 'off')
    },
}

const ErrorAutocomplete = (args: StyledSelectAutocompleteProps<Film, true, false, false>): JSX.Element => {
    const [value, setValue] = useState<Film[]>([])
    return (
        <StyledSelectAutocomplete
            {...args}
            options={top100Films}
            value={value}
            onChange={(_, next) => setValue(next)}
            getOptionLabel={(option) => option?.title || ''}
            renderInput={(params) => <StyledInputField {...params} dataTest='input' label='Favorites' />}
        />
    )
}

export const Error: Story = {
    args: { error: true, helperText: 'Error text' },
    render: (args) => <ErrorAutocomplete {...args} />,
}

/** ASMA-8561: error + focused = 1px error-500 border + 2px inset error-500 edge (3px, layout-neutral). */
export const ErrorFocused: Story = {
    args: { error: true, helperText: 'Error text' },
    render: (args) => <ErrorAutocomplete {...args} />,
    play: async ({ canvasElement }) => {
        const { input } = getAutocomplete(canvasElement)
        input.focus()

        await expect(input).toHaveFocus()
        await expect(input).toHaveAttribute('aria-invalid', 'true')
    },
}

export const SingleSelectVariant: SingleStory = {
    render: () => {
        const singleSelectOptions = top100Films.slice(0, 3)

        const Wrapper = () => {
            const [value, setValue] = useState<Film | null>(null)

            return (
                <StyledSelectAutocomplete
                    autoHeight
                    dataTest='single-autocomplete'
                    options={singleSelectOptions}
                    size='small'
                    value={value}
                    onChange={(_, nextValue) => setValue(nextValue)}
                    getOptionLabel={(option) => option.title}
                    renderInput={(params) => (
                        <StyledInputField {...params} dataTest='input' placeholder='Pick one film' />
                    )}
                />
            )
        }

        return <Wrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)
        await selectOption(canvas, userEvent, 'The Godfather')

        await expect(input).toHaveValue('The Godfather')
        await expect(canvas.queryByTestId('single-autocomplete-select-all')).not.toBeInTheDocument()
    },
}

/**
 * Read-only must not open the popper: neither clicking the input nor pressing ArrowDown should
 * mount the `listbox`. Read-only is a display state (selected value(s) shown, no interaction).
 */
export const ReadOnlyDoesNotOpen: SingleStory = {
    render: () => {
        const Wrapper = () => {
            const [value] = useState<Film | null>(top100Films?.[0] || null)
            return (
                <StyledSelectAutocomplete
                    dataTest='readonly-autocomplete'
                    readOnly
                    options={top100Films.slice(0, 3)}
                    size='small'
                    value={value}
                    getOptionLabel={(option) => option.title}
                    renderInput={namedInput('Read-only films')}
                />
            )
        }
        return <Wrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.click(input)
        await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()

        input.focus()
        await userEvent.keyboard('{ArrowDown}')
        await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()
    },
}

export const FiltersWhenTyping: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.type(input, 'Godfather')

        const option = await canvas.findByRole('option', {
            name: 'The Godfather',
        })

        await expect(option).toBeInTheDocument()
    },
}

export const KeyboardSelect: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        input.focus()
        await expect(input).toHaveFocus()

        await userEvent.keyboard('{ArrowDown}')
        await userEvent.keyboard('{Enter}')

        await expect(canvas.getByRole('button', { name: 'Remove The Shawshank Redemption' })).toBeInTheDocument()
    },
}

export const KeyboardToggleAndClose: Story = {
    args: { disableCloseOnSelect: true },
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        input.focus()
        await userEvent.keyboard('{ArrowDown}')
        await expect(input).toHaveFocus()
        await expect(input).toHaveAttribute('aria-activedescendant', 'autocomplete-option-0')

        await userEvent.keyboard(' ')
        await expect(canvas.getByRole('listbox')).toBeInTheDocument()

        await userEvent.keyboard('{Enter}')
        await expect(canvas.queryByRole('listbox')).not.toBeInTheDocument()
    },
}

export const StaysOpenOnSelect: Story = {
    args: { disableCloseOnSelect: true },
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)

        await selectOption(canvas, userEvent, 'The Godfather')

        await expect(canvas.getByRole('listbox')).toBeInTheDocument()
    },
}

export const SelectAllTogglesAllOptions: Story = {
    args: {
        allowSelectAll: true,
        selectAllLabel: 'Select every film',
    },
    render: (args) => {
        const selectAllOptions = top100Films.slice(0, 3)

        const Wrapper = () => {
            const [value, setValue] = useState<Film[]>([])

            return (
                <StyledSelectAutocomplete
                    {...args}
                    multiple
                    disableCloseOnSelect
                    options={selectAllOptions}
                    value={value}
                    onChange={(_, nextValue) => setValue(nextValue)}
                    getOptionLabel={(option) => option.title}
                    renderInput={(params) => <StyledInputField {...params} dataTest='input' placeholder='Favorites' />}
                />
            )
        }

        return <Wrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)

        // Select all is an option row in the trigger-owned combobox, not an independently focusable
        // checkbox (ASMA-8087 KBD-07) — its checkbox visual is decorative and renders no <input>.
        const selectAll = await canvas.findByRole('option', { name: 'Select every film' })
        await expect(selectAll).toHaveAttribute('aria-selected', 'false')

        await userEvent.click(selectAll)
        await expect(selectAll).toHaveAttribute('aria-selected', 'true')

        // The chip itself is not a button (a delete-only chip is a plain container, StyledChip's
        // `interactive` rule); only its delete control is, named "Remove <title>". Exact names:
        // /The Godfather/ would also match "The Godfather: Part II" (two chips).
        await expect(canvas.getByRole('button', { name: 'Remove The Shawshank Redemption' })).toBeInTheDocument()
        await expect(canvas.getByRole('button', { name: 'Remove The Godfather' })).toBeInTheDocument()
        await expect(canvas.getByRole('button', { name: 'Remove The Godfather: Part II' })).toBeInTheDocument()

        await userEvent.click(selectAll)

        await expect(canvas.queryByRole('button', { name: 'Remove The Shawshank Redemption' })).not.toBeInTheDocument()
        await expect(canvas.queryByRole('button', { name: 'Remove The Godfather' })).not.toBeInTheDocument()
        await expect(canvas.queryByRole('button', { name: 'Remove The Godfather: Part II' })).not.toBeInTheDocument()
    },
}

/**
 * `rowSize='regular'` gives the option rows a roomier 48px min-height (vs the default 40px `'compact'`
 * that matches the Figma Menus item). The popper is left open so the taller rows are captured.
 */
export const RegularRowSize: Story = {
    args: { rowSize: 'regular', disableCloseOnSelect: true },
    render: (args) => {
        const regularOptions = top100Films.slice(0, 4)

        const Wrapper = () => {
            const [value, setValue] = useState<Film[]>([])

            return (
                <StyledSelectAutocomplete
                    {...args}
                    multiple
                    options={regularOptions}
                    value={value}
                    onChange={(_, nextValue) => setValue(nextValue)}
                    getOptionLabel={(option) => option.title}
                    renderInput={(params) => <StyledInputField {...params} dataTest='input' placeholder='Regular rows' />}
                />
            )
        }

        return <Wrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)

        const listbox = await canvas.findByRole('listbox')
        await expect(listbox).toBeInTheDocument()

        const option = await canvas.findByRole('option', { name: 'The Godfather' })
        await expect(option).toBeInTheDocument()
    },
}

export const RemovesChip: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.type(input, 'Godfather')
        await userEvent.keyboard('{ArrowDown}')
        await userEvent.keyboard('{Enter}')

        const chip = canvas.getByTestId('selected-chip-The Godfather')
        await expect(chip).toBeInTheDocument()

        const deleteIcon = canvas.getByTestId(
            `selected-chip-${top100Films.find((f) => f.title === 'The Godfather')?.title}-delete`,
        )
        await userEvent.click(deleteIcon)

        await expect(canvas.queryByText('The Godfather')).not.toBeInTheDocument()
    },
}

export const AriaExpandedLifecycle: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { input } = getAutocomplete(canvasElement)

        await expect(input).toHaveAttribute('aria-expanded', 'false')

        await openAutocomplete(input, userEvent)

        await expect(input).toHaveAttribute('aria-expanded', 'true')

        await userEvent.keyboard('{Escape}')

        await expect(input).toHaveAttribute('aria-expanded', 'false')
        await expect(input).not.toHaveAttribute('aria-activedescendant')

        await userEvent.keyboard('{Enter}')
        await expect(input).toHaveAttribute('aria-expanded', 'true')
        await expect(input).not.toHaveAttribute('aria-activedescendant')
        await userEvent.keyboard('{Escape}')
    },
}

export const ActiveDescendant: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { input } = getAutocomplete(canvasElement)

        input.focus()
        await expect(input).toHaveFocus()

        await userEvent.keyboard('{ArrowDown}')
        await expect(input).toHaveAttribute('aria-activedescendant', 'autocomplete-option-0')
        await userEvent.keyboard('{End}')
        await expect(input).toHaveAttribute('aria-activedescendant', 'autocomplete-option-99')
        await userEvent.keyboard('{Home}')

        const activeId = input.getAttribute('aria-activedescendant')
        await expect(activeId).toBeTruthy()

        const activeOption = document.getElementById(activeId!)
        await expect(activeOption).toHaveAttribute('role', 'option')
    },
}

export const AutoHeightApplies: Story = {
    render: (args) => <ControlledAutocomplete {...args} />,
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await openAutocomplete(input, userEvent)

        const listbox = await canvas.findByRole('listbox')

        await expect(listbox.style.maxHeight).toBeTruthy()
    },
}

export const LargeDataset: Story = {
    render: (args) => {
        const bigOptions = Array.from({ length: 2000 }).map((_, i) => ({
            title: `Film ${i}`,
            year: 2000 + i,
        }))

        return (
            <StyledSelectAutocomplete
                {...args}
                options={bigOptions}
                getOptionLabel={(opt) => (opt as { title: string }).title}
                renderInput={namedInput('Films')}
            />
        )
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.type(input, 'Film 1999')

        const option = await canvas.findByRole('option', {
            name: 'Film 1999',
        })

        await expect(option).toBeInTheDocument()
    },
}

export const AsyncLoading: Story = {
    render: (args) => {
        const AsyncWrapper = () => {
            const [options, setOptions] = useState<{ title: string; year: number }[]>([])
            const [loading, setLoading] = useState(false)
            const [value, setValue] = useState<{ title: string; year: number }[]>([])

            const fetchOptions = async (query: string) => {
                setLoading(true)

                await new Promise((r) => setTimeout(r, 300))

                setOptions([
                    { title: `${query} Result 1`, year: 2020 },
                    { title: `${query} Result 2`, year: 2021 },
                ])

                setLoading(false)
            }

            return (
                <StyledSelectAutocomplete
                    {...args}
                    multiple
                    loading={loading}
                    options={options}
                    value={value}
                    onInputChange={(_, val) => {
                        if (val) fetchOptions(val)
                    }}
                    onChange={(_, val) => setValue(val)}
                    getOptionLabel={(o) => o.title}
                    renderInput={(params) => <StyledInputField {...params} dataTest='input' placeholder='Search...' />}
                />
            )
        }

        return <AsyncWrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.type(input, 'Test')

        const option = await canvas.findByRole('option', {
            name: 'Test Result 1',
        })

        await expect(option).toBeInTheDocument()
    },
}

export const Performance_RenderCount: Story = {
    render: (args) => {
        const { Wrapped, getRenderCount } =
            withRenderCounter<StyledSelectAutocompleteProps<Film, true, false, false>>(StyledSelectAutocomplete)

        const Wrapper = () => {
            const [value, setValue] = useState<Film[]>([])

            return (
                <Wrapped
                    {...args}
                    multiple
                    options={top100Films}
                    value={value}
                    onChange={(_event: SyntheticEvent, nextValue: Film[]) => setValue(nextValue)}
                    getOptionLabel={(option: Film) => option.title}
                    renderInput={namedInput('Films')}
                />
            )
        }

        window.__getRenderCount = getRenderCount

        return <Wrapper />
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        await userEvent.click(input)
        await userEvent.type(input, 'Inception')

        const renders = window.__getRenderCount()

        await expect(renders).toBeLessThan(2)
    },
}

export const Performance_LargeDataset: Story = {
    render: (args) => {
        const options = useMemo(() => generateOptions(3000), [])

        return (
            <StyledSelectAutocomplete
                {...args}
                options={options}
                getOptionLabel={(opt) => opt.title}
                renderInput={namedInput('Films')}
            />
        )
    },
    play: async ({ canvasElement, userEvent }) => {
        const { canvas, input } = getAutocomplete(canvasElement)

        const start = performance.now()

        await userEvent.type(input, 'Movie 29')

        const option = await canvas.findByRole('option', { name: 'Movie 29' })

        const end = performance.now()

        await expect(option).toBeInTheDocument()
        await expect(end - start).toBeLessThan(1000)

        const options = document.querySelectorAll('[role="option"]')

        await expect(options.length).toBeLessThan(112)
    },
}

export const Performance_MultipleChips: Story = {
    render: (args) => {
        const options = useMemo(() => generateOptions(1000), [])

        const Wrapper = () => {
            const [value, setValue] = useState(options.slice(0, 50))

            return (
                <StyledSelectAutocomplete
                    {...args}
                    multiple
                    options={options}
                    value={value}
                    onChange={(_, v) => setValue(v)}
                    getOptionLabel={(o) => o.title}
                    renderInput={namedInput('Films')}
                />
            )
        }

        return <Wrapper />
    },

    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement.ownerDocument.body)

        const chips = canvas.getAllByRole('button') // chips are buttons
        expect(chips.length).toBeGreaterThan(40)
    },
}

// ─── Gallery ────────────────────────────────────────────────────────────────
// Figma Autocomplete (node 20474-29075) draws State (Enabled/Hovered/Focused/Error/Read-only) ×
// Filled (off = placeholder · on = tag chips). This gallery replicates that matrix with visible grid
// borders. The trigger is a `StyledInputField`, so hover is forced via the pseudo-state class; the
// live open/type/select behaviour is covered by the interaction stories above.
const GalleryCell: FC<{
    filled: boolean
    error?: boolean
    disabled?: boolean
    readOnly?: boolean
    fieldClassName?: string
}> = ({ filled, error, disabled, readOnly, fieldClassName }) => {
    const [value, setValue] = useState<Film[]>(filled ? top100Films.slice(0, 3) : [])

    return (
        <StyledSelectAutocomplete<Film, true, false, false>
            dataTest='gallery-autocomplete'
            multiple
            size='small'
            autoHeight
            options={top100Films}
            value={value}
            onChange={(_, val) => setValue(val)}
            disabled={disabled}
            readOnly={readOnly}
            getOptionLabel={(option) => option?.title || ''}
            renderInput={(params) => (
                <StyledInputField
                    {...params}
                    dataTest='gallery-autocomplete-input'
                    label='Recipients'
                    placeholder='Favorites'
                    error={error}
                    className={fieldClassName}
                />
            )}
        />
    )
}

export const Gallery: Story = {
    // axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
    parameters: { a11y: { test: 'todo' } },
    render: () => {
        const cell: CSSProperties = { padding: 16, border: '1px solid #bdc4cf', verticalAlign: 'top', width: 340 }
        const head: CSSProperties = {
            ...cell,
            width: 'auto',
            textAlign: 'left',
            fontWeight: 600,
            color: '#49525f',
            whiteSpace: 'nowrap',
            background: '#f0f2f4',
        }

        const ROWS: { label: string; props: Partial<ComponentProps<typeof GalleryCell>> }[] = [
            { label: 'Enabled', props: {} },
            { label: 'Hovered', props: { fieldClassName: 'pseudo-hover' } },
            { label: 'Error', props: { error: true } },
            { label: 'Disabled', props: { disabled: true } },
            { label: 'Read-only', props: { readOnly: true } },
        ]
        const COLS = [
            { key: 'off', label: 'Filled = off', filled: false },
            { key: 'on', label: 'Filled = on', filled: true },
        ] as const

        return (
            <div>
                <h3 style={{ marginBottom: 12 }}>Autocomplete — State × Filled</h3>
                <table style={{ borderCollapse: 'collapse' }}>
                    <thead>
                        <tr>
                            <th style={head}>State \ Filled</th>
                            {COLS.map((c) => (
                                <th key={c.key} style={head}>
                                    {c.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {ROWS.map((row) => (
                            <tr key={row.label}>
                                <th scope='row' style={head}>
                                    {row.label}
                                </th>
                                {COLS.map((col) => (
                                    <td key={col.key} style={cell}>
                                        <GalleryCell filled={col.filled} {...row.props} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        )
    },
}

const PRESSED_SINGLE = ['Option name', 'Hovered', 'Pressed', 'Selected and pressed']
const PRESSED_MULTIPLE = ['Option name', 'Hovered', 'Pressed', 'Selected', 'Selected and pressed']

/** Forces each open row into the state its label names: `pseudo-hover`, or the `data-pressed` a real press sets. */
const useMarkedOptionRows = (expected: number): void =>
    useEffect(() => {
        let frame = 0
        const mark = (): void => {
            const rows = Array.from(document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]'))
            if (rows.length < expected) {
                frame = requestAnimationFrame(mark)
                return
            }
            for (const row of rows) {
                const label = row.textContent ?? ''
                if (/Hovered|ressed/.test(label)) row.classList.add('pseudo-hover')
                if (/ressed/.test(label)) row.setAttribute('data-pressed', '')
            }
        }
        mark()
        return () => cancelAnimationFrame(frame)
    }, [expected])

const PressedOptionRowsExample: FC = () => {
    useMarkedOptionRows(PRESSED_SINGLE.length + PRESSED_MULTIPLE.length)
    return (
        <div className='ui:flex ui:min-h-[340px] ui:items-start ui:gap-10'>
            <div className='ui:w-60'>
                <StyledSelectAutocomplete<string, false, false, false>
                    dataTest='pressed-single'
                    open
                    options={PRESSED_SINGLE}
                    value='Selected and pressed'
                    onChange={() => undefined}
                    renderInput={namedInput('Single select')}
                />
            </div>
            <div className='ui:w-60'>
                <StyledSelectAutocomplete<string, true, false, false>
                    dataTest='pressed-multiple'
                    open
                    multiple
                    options={PRESSED_MULTIPLE}
                    value={['Selected', 'Selected and pressed']}
                    onChange={() => undefined}
                    renderInput={namedInput('Multiple select')}
                />
            </div>
        </div>
    )
}

/**
 * ASMA-9003 — the option rows of an open single (check mark) and multiple (checkbox) autocomplete, each row in
 * the state its label names: hover forced with `pseudo-hover`, pressed with the `data-pressed` attribute a real
 * press sets. Same look as the menu item: gama-200 overlay, gama-700 label, check and checkbox; selected rows
 * rest on bg/selected (gama-25).
 */
export const PressedOptionRows: Story = {
    // The pressed cells show a momentary state, whose contrast is checked at the accepted momentary level
    // (pattern-pressed-state.md, Accessibility; src/a11y/contrast) — axe holds them to the 4.5:1 rest level.
    parameters: { a11y: { context: { include: ['body'], exclude: ['[data-pressed]'] } } },
    render: () => <PressedOptionRowsExample />,
}
