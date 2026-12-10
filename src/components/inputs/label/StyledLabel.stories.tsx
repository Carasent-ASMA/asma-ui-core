import {
    CloudDoneOutlineIcon,
    CloudOffOutlineIcon,
    LoadingIcon,
    RefreshIcon,
    SaveIcon,
    VisibilityOutlineIcon,
    WarningAmberOutlineIcon,
} from 'src/components/icons'

import { StyledButton } from '../../inputs/button'
import { StyledLabel } from './StyledLabel'

const HIGHLIGHTING_TABLE_COLUMNS = ['Highlighting labels', 'English', 'Norwegian'] as const

const ALERT_LABEL_BACKGROUND_BY_COLOR: Record<string, string> = {
    blue: 'var(--colors-info-300)',
    green: 'var(--colors-success-300)',
    yellow: 'var(--colors-warning-300)',
    orange: '#FFDAA3',
    red: 'var(--colors-red-300)',
}

const HIGHLIGHTING_TABLE_ROWS = [
    {
        title: 'Healthcare / Ad Curis',
        english: '',
        norwegian: '',
    },
    {
        title: 'Blue Alerts',
        description:
            'Definition: Informational notices that do not require immediate action but provide useful information.\nUse Cases: Reminders, general information updates.\nCaption: Blå Blue',
        english: 'blue',
        norwegian: 'blå',
    },
    {
        title: 'Green Alerts',
        description:
            'Definition: Safe status, generally used for informational notices.\nUse Cases: Routine updates or confirmations of no immediate action required.',
        english: 'green',
        norwegian: 'grønn',
    },
    {
        title: 'Yellow Alerts',
        description:
            'Definition: Caution and the need to prepare for potential action.\nUse Cases: Elevated blood pressure, moderate allergic reactions.',
        english: 'yellow',
        norwegian: 'gul',
    },
    {
        title: 'Orange Alerts',
        description:
            'Definition: Significant warnings that are not immediately life-threatening.\nUse Cases: High risk of falls, non-critical but important medical conditions.',
        english: 'orange',
        norwegian: 'oransje',
    },
    {
        title: 'Red Alerts',
        description:
            'Definition: Immediate danger requiring urgent action.\nUse Cases: Critical drug interactions, life-threatening conditions (e.g., cardiac arrest).',
        english: 'red',
        norwegian: 'rød',
    },
]

export default {
    title: 'DataDisplay/Label',
    component: StyledLabel,
    parameters: {
        docs: {
            description: {
                component:
                    'Figma: [Label / Highlighting](https://www.figma.com/design/wXrXt5uKNNzV2DnQCgyYZH/Design-System?node-id=15181-43701) — h16, px6, radius 3, X-small Semibold uppercase (11/12, ls 0.55px).',
            },
        },
    },
}

const HighlightingLabelsTable = (): JSX.Element => {
    return (
        <table className='ui:w-full ui:table-fixed ui:border-collapse ui:text-delta-700'>
            <colgroup>
                <col className='ui:w-[400px]' />
                <col className='ui:w-[230px]' />
                <col className='ui:w-[230px]' />
            </colgroup>
            <thead>
                <tr className='ui:bg-delta-10'>
                    {HIGHLIGHTING_TABLE_COLUMNS.map((column, index) => (
                        <th
                            key={column}
                            className={`ui:border ui:border-solid ui:border-delta-200 ui:p-4 ui:pl-6 ui:font-semibold ${
                                index === 0 ? 'ui:text-left ui:text-2xl' : 'ui:text-center ui:text-base'
                            }`}
                        >
                            {column}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {HIGHLIGHTING_TABLE_ROWS.map((row, index) => {
                    const alertColor = ALERT_LABEL_BACKGROUND_BY_COLOR[row.english]

                    return (
                        <tr key={row.title}>
                            <td
                                className={`ui:border ui:border-solid ui:border-delta-200 ui:p-4 ui:pl-6 ui:align-top ${
                                    index === 0 ? 'ui:text-lg ui:font-semibold' : 'ui:text-sm'
                                }`}
                            >
                                {index === 0 ? (
                                    row.title
                                ) : (
                                    <div className=''>
                                        <p className='ui:m-0 ui:font-semibold'>{row.title}</p>
                                        <p className='ui:m-0 ui:whitespace-pre-line'>{row.description}</p>
                                    </div>
                                )}
                            </td>
                            <td className='ui:border ui:border-solid ui:border-delta-200 ui:p-4 ui:pl-6'>
                                {row.english ? (
                                    <div className='ui:flex ui:items-center ui:justify-center'>
                                        <StyledLabel
                                            dataTest={`label-english-${row.english}`}
                                            className='ui:uppercase ui:text-black'
                                            style={{ background: alertColor }}
                                        >
                                            {row.english}
                                        </StyledLabel>
                                    </div>
                                ) : null}
                            </td>
                            <td className='ui:border ui:border-solid ui:border-delta-200 ui:p-4 ui:pl-6'>
                                {row.norwegian ? (
                                    <div className='ui:flex ui:items-center ui:justify-center'>
                                        <StyledLabel
                                            dataTest={`label-norwegian-${row.english}`}
                                            className='ui:uppercase ui:text-black'
                                            style={{ background: alertColor }}
                                        >
                                            {row.norwegian}
                                        </StyledLabel>
                                    </div>
                                ) : null}
                            </td>
                        </tr>
                    )
                })}
            </tbody>
        </table>
    )
}

const ALL_GENERAL_LABELS = [
    { text: 'admin', className: 'ui:text-gama-700 ui:bg-gama-50 ui:border ui:border-solid ui:border-gama-100' },
    { text: 'NEW', className: 'ui:text-gama-700 ui:bg-gama-50 ui:border ui:border-solid ui:border-gama-100' },
    { text: 'parent', className: 'ui:text-gama-700 ui:bg-gama-50 ui:border ui:border-solid ui:border-gama-100' },
    { text: 'Linked', className: 'ui:text-gama-700 ui:bg-gama-50 ui:border ui:border-solid ui:border-gama-100' },
    { text: 'archived', className: 'ui:text-delta-800 ui:bg-delta-100 ui:border ui:border-solid ui:border-delta-200' },
    { text: 'multiple', className: 'ui:text-delta-800 ui:bg-delta-100 ui:border ui:border-solid ui:border-delta-200' },
    { text: 'ongoing', className: 'ui:text-white ui:bg-error-500' },
    { text: 'Obligatorisk', className: 'ui:text-black ui:bg-warning-300' },
    { text: 'active', className: 'ui:text-white ui:bg-error-500' },
    { text: 'draft', className: 'ui:text-gama-600 ui:bg-gama-25 ui:border ui:border-solid ui:border-gama-200' },
    { text: 'scheduled', className: 'ui:text-white ui:bg-gama-600' },
    { text: 'sent', className: 'ui:text-delta-800 ui:bg-delta-50 ui:bg-gray-300' },
    { text: 'template', className: 'ui:bg-warning-300 ui:border ui:border-solid ui:border-warning-500' },
] as const

const AllGeneralLabelsBlock = (): JSX.Element => {
    return (
        <div className='ui:inline-flex ui:flex-col ui:gap-4 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4'>
            {ALL_GENERAL_LABELS.map((row) => (
                <StyledLabel
                    key={row.text}
                    dataTest={`label-general-${row.text.toLowerCase()}`}
                    className={row.className}
                >
                    {row.text}
                </StyledLabel>
            ))}
        </div>
    )
}

const LEGEND_ITEMS = [
    { color: 'ui:bg-info-500', text: 'Blue' },
    { color: 'ui:bg-success-500', text: 'Green' },
    { color: 'ui:bg-warning-500', text: 'Orange' },
    { color: 'ui:bg-error-500', text: 'Red' },
]

const LegendBlock = (): JSX.Element => (
    <div className='ui:inline-flex ui:flex-col ui:gap-2 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4'>
        {LEGEND_ITEMS.map((item) => (
            <div key={item.text} className='ui:flex ui:items-center ui:gap-2'>
                <div className={`ui:h-3 ui:w-3 ui:rounded-[2px] ${item.color}`} />
                <span className='ui:text-sm ui:text-delta-700'>{item.text}</span>
            </div>
        ))}
    </div>
)

const HighlightingLabelsBlock = (): JSX.Element => {
    return (
        <div className='ui:inline-flex ui:flex-col ui:gap-4 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4'>
            {HIGHLIGHTING_TABLE_ROWS.filter((row) => row.english).map((row) => {
                const alertColor = ALERT_LABEL_BACKGROUND_BY_COLOR[row.english]

                return (
                    <div key={row.english} className='ui:flex ui:items-center ui:gap-2'>
                        <StyledLabel
                            dataTest={`label-english-${row.english}`}
                            className='ui:uppercase ui:text-black'
                            style={{ background: alertColor }}
                        >
                            {row.english}
                        </StyledLabel>
                        <StyledLabel
                            dataTest={`label-norwegian-${row.english}`}
                            className='ui:uppercase ui:text-black'
                            style={{ background: alertColor }}
                        >
                            {row.norwegian}
                        </StyledLabel>
                    </div>
                )
            })}
        </div>
    )
}

const GroupLabelsBlock = (): JSX.Element => {
    return (
        <div className='ui:inline-flex ui:flex-col ui:gap-4 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4'>
            <StyledLabel
                dataTest='label-reference-group'
                className='ui:text-white'
                style={{ background: 'var(--colors-delta-700)' }}
            >
                Group
            </StyledLabel>
            <StyledLabel dataTest='label-reference-network' className='ui:text-white' style={{ background: '#9067A6' }}>
                network
            </StyledLabel>
            <StyledLabel
                dataTest='label-reference-org'
                className='ui:text-delta-800'
                style={{ background: 'var(--colors-info-300)' }}
            >
                org
            </StyledLabel>
            <StyledLabel dataTest='label-reference-nav' className='ui:text-white' style={{ background: '#C30000' }}>
                NAV
            </StyledLabel>
        </div>
    )
}

const STATUS_LABELS = [
    { norwegian: 'bra', english: 'good', background: 'var(--colors-success-300)' },
    { norwegian: 'ta hensyn til', english: 'attention', background: 'var(--colors-warning-300)' },
    { norwegian: 'alvorlig', english: 'warning', background: '#FFDAA3' },
    { norwegian: 'haster', english: 'urgent', background: 'var(--colors-red-300)' },
] as const

const StatusLabelsBlock = (): JSX.Element => {
    return (
        <div className='ui:inline-flex ui:flex-col ui:gap-4 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4'>
            {STATUS_LABELS.map((row) => (
                <div key={row.english} className='ui:flex ui:items-center ui:gap-2'>
                    <StyledLabel
                        dataTest={`label-status-norwegian-${row.english}`}
                        className='ui:text-black'
                        style={{ background: row.background }}
                    >
                        {row.norwegian}
                    </StyledLabel>
                    <StyledLabel
                        dataTest={`label-status-english-${row.english}`}
                        className='ui:text-black'
                        style={{ background: row.background }}
                    >
                        {row.english}
                    </StyledLabel>
                </div>
            ))}
        </div>
    )
}

type SaveStateLanguage = 'english' | 'norwegian'

interface SaveStateRow {
    id: SaveStateLanguage
    notSaved: {
        title: string
        time: string
        retryLabel: string
    }
    unsavedChanges: {
        title: string
        saveLabel: string
    }
    saving: {
        title: string
    }
    savedInDrafts: {
        title: string
        time: string
    }
    previewOnly: {
        title: string
    }
}

const SAVE_STATE_ROWS: SaveStateRow[] = [
    {
        id: 'english',
        notSaved: {
            title: 'Not saved',
            time: 'at 15:33:27',
            retryLabel: 'Retry',
        },
        unsavedChanges: {
            title: 'Unsaved changes',
            saveLabel: 'Save',
        },
        saving: {
            title: 'Saving...',
        },
        savedInDrafts: {
            title: 'Saved in drafts',
            time: 'at 15:34:01',
        },
        previewOnly: {
            title: 'Preview only',
        },
    },
    {
        id: 'norwegian',
        notSaved: {
            title: 'Ikke lagret',
            time: 'kl. 15:33:27',
            retryLabel: 'Prøv igjen',
        },
        unsavedChanges: {
            title: 'Ulagrede endringer',
            saveLabel: 'Lagre',
        },
        saving: {
            title: 'Lagrer...',
        },
        savedInDrafts: {
            title: 'Lagret i kladd',
            time: 'kl. 15:34:01',
        },
        previewOnly: {
            title: 'Forhåndsvisning',
        },
    },
]

type NotSavedItemProps = SaveStateRow['notSaved']

const NotSavedItem = ({ title, time, retryLabel }: NotSavedItemProps): JSX.Element => {
    return (
        <div className='ui:flex ui:items-center ui:gap-2 ui:text-delta-700'>
            <CloudOffOutlineIcon width={20} height={20} />
            <div className='ui:flex ui:flex-col'>
                <span className='ui:text-sm ui:whitespace-nowrap'>{title}</span>
                <span className='ui:text-xs ui:text-delta-500'>{time}</span>
            </div>

            <StyledButton
                size='small'
                variant='text'
                dataTest={`label-not-saved-retry-${title}`}
                startIcon={<RefreshIcon width={20} height={20} />}
            >
                {retryLabel}
            </StyledButton>
        </div>
    )
}

type UnsavedChangesItemProps = SaveStateRow['unsavedChanges']

const UnsavedChangesItem = ({ title, saveLabel }: UnsavedChangesItemProps): JSX.Element => {
    return (
        <div className='ui:flex ui:items-center ui:gap-2 ui:text-delta-700'>
            <WarningAmberOutlineIcon width={20} height={20} className='ui:text-warning-700' />

            <span className='ui:text-sm ui:whitespace-nowrap'>{title}</span>

            <StyledButton
                size='small'
                variant='text'
                dataTest={`label-unsaved-changes-save-${title}`}
                startIcon={<SaveIcon width={20} height={20} />}
            >
                {saveLabel}
            </StyledButton>
        </div>
    )
}

type SavingItemProps = SaveStateRow['saving']

const SavingItem = ({ title }: SavingItemProps): JSX.Element => {
    return (
        <div className='ui:flex ui:items-center ui:gap-2'>
            <LoadingIcon width={20} height={20} className='ui:text-delta-800' />
            <span className='ui:text-sm ui:text-delta-500'>
                {title}
            </span>
        </div>
    )
}

type SavedInDraftsItemProps = SaveStateRow['savedInDrafts']

const SavedInDraftsItem = ({ title, time }: SavedInDraftsItemProps): JSX.Element => {
    return (
        <div className='ui:flex ui:items-center ui:gap-2 ui:text-success-700'>
            <CloudDoneOutlineIcon width={20} height={20} />
            <div className='ui:flex ui:flex-col'>
                <span className='ui:whitespace-nowrap ui:text-sm'>{title}</span>
                <span className='ui:text-xs ui:text-delta-500'>
                    {time}
                </span>
            </div>
        </div>
    )
}

type PreviewOnlyItemProps = SaveStateRow['previewOnly']

const PreviewOnlyItem = ({ title }: PreviewOnlyItemProps): JSX.Element => {
    return (
        <div className='ui:flex ui:items-center ui:gap-2 ui:text-delta-700'>
            <VisibilityOutlineIcon width={20} height={20} />
            <span className='ui:text-sm'>
                {title}
            </span>
        </div>
    )
}

const SaveStateLabelBlock = (): JSX.Element => {
    return (
        <div className='ui:inline-flex ui:flex-col ui:gap-4 ui:rounded ui:border ui:border-dashed ui:border-[#9747FF] ui:p-4 ui:w-fit'>
            {SAVE_STATE_ROWS.map((row) => {
                return (
                    <div key={row.id} className='ui:flex ui:items-center ui:gap-10'>
                        <NotSavedItem {...row.notSaved} />
                        <UnsavedChangesItem {...row.unsavedChanges} />
                        <SavingItem {...row.saving} />
                        <SavedInDraftsItem {...row.savedInDrafts} />
                        <PreviewOnlyItem {...row.previewOnly} />
                    </div>
                )
            })}
        </div>
    )
}

export const Label = (): JSX.Element => (
    <div className='ui:flex ui:flex-col ui:gap-8'>
        <HighlightingLabelsTable />

        <div className='ui:flex ui:items-start ui:gap-10'>
            <AllGeneralLabelsBlock />
            <LegendBlock />
            <HighlightingLabelsBlock />
            <GroupLabelsBlock />
            <StatusLabelsBlock />
        </div>

        <SaveStateLabelBlock />
    </div>
)

// axe: color-contrast (text/background contrast below the 4.5:1 threshold). ASMA-8136 allowlist - see docs/a11y-allowlist.md
Label.parameters = { a11y: { test: 'todo' } }
