import { useState } from 'react'
import { showToast } from '@kz-rush/site-ui'
import type { BadgeVariant, DataTableSorting } from '@kz-rush/site-ui'
import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { Language, MessageKey } from '../../../i18n/index.ts'
import { createSurvey, deleteSurvey, listSurveys } from '../../../storage/surveys/index.ts'
import type {
  SurveyStorageError,
  SurveyStorageErrorCode,
} from '../../../storage/surveys/index.ts'
import { createRandomSurveyDraft } from '../../../logic/survey/index.ts'
import type {
  RandomSurveyContent,
  Survey,
  SurveyType,
} from '../../../logic/survey/index.ts'

type SurveysLoadState =
  | { status: 'ready'; surveys: Survey[] }
  | { status: 'error'; error: SurveyStorageError }

const SURVEY_TYPE_LABEL_KEYS: Record<SurveyType, MessageKey> = {
  poll: 'surveys.types.poll',
  vote: 'surveys.types.vote',
}

const SURVEY_TYPE_BADGE_VARIANTS: Record<SurveyType, BadgeVariant> = {
  poll: 'info',
  vote: 'secondary',
}

const STORAGE_ERROR_DESCRIPTION_KEYS: Partial<Record<SurveyStorageErrorCode, MessageKey>> = {
  malformed_data: 'surveys.error.malformed',
  storage_unavailable: 'surveys.error.unavailable',
}

const DELETE_ERROR_MESSAGE_KEYS: Partial<Record<SurveyStorageErrorCode, MessageKey>> = {
  not_found: 'surveys.deleteError.notFound',
  malformed_data: 'surveys.deleteError.malformed',
  storage_unavailable: 'surveys.deleteError.unavailable',
  quota_exceeded: 'surveys.deleteError.quota',
  write_failed: 'surveys.deleteError.write',
}

const GENERATE_ERROR_MESSAGE_KEYS: Partial<Record<SurveyStorageErrorCode, MessageKey>> = {
  malformed_data: 'surveys.generator.error.malformed',
  storage_unavailable: 'surveys.generator.error.unavailable',
  quota_exceeded: 'surveys.generator.error.quota',
  write_failed: 'surveys.generator.error.write',
  validation_failed: 'surveys.generator.error.validation',
}

export const SURVEYS_SORTING: DataTableSorting = {
  column: 'updatedAt',
  direction: 'desc',
}

export const SURVEYS_PAGE_SIZE = 10

export const SURVEYS_COLUMN_IDS = [
  'title',
  'type',
  'startsAt',
  'endsAt',
  'updatedAt',
  'actions',
] as const

export type SurveyColumnId = (typeof SURVEYS_COLUMN_IDS)[number]

export type SurveyTypeFilter = SurveyType | ''

export type SurveyRow = {
  id: number
  title: string
  surveyType: SurveyType
  typeLabel: string
  typeBadgeVariant: BadgeVariant
  startsAt: string
  endsAt: string
  updatedAt: string
  editTo: string
  editLabel: string
  submissionsTo: string
  submissionsLabel: string
  deleteLabel: string
  deleteDescription: string
}

export function parseSurveyTypeFilter(value: string): SurveyTypeFilter {
  return value === 'poll' || value === 'vote' ? value : ''
}

export function filterSurveyRows(
  rows: readonly SurveyRow[],
  searchQuery: string,
  typeFilter: SurveyTypeFilter,
): SurveyRow[] {
  const normalizedQuery = searchQuery.trim().toLowerCase()

  return rows.filter((row) => {
    const matchesSearch =
      normalizedQuery === '' || row.title.toLowerCase().includes(normalizedQuery)
    const matchesType = typeFilter === '' || row.surveyType === typeFilter

    return matchesSearch && matchesType
  })
}

export function sortSurveyRows(
  rows: readonly SurveyRow[],
  sorting: DataTableSorting,
  language: Language,
): SurveyRow[] {
  const collator = new Intl.Collator(language, {
    sensitivity: 'base',
    numeric: true,
  })
  const column = sorting.column

  function comparePrimary(left: SurveyRow, right: SurveyRow): number {
    switch (column) {
      case 'title':
        return collator.compare(left.title, right.title)
      case 'type':
        return collator.compare(left.typeLabel, right.typeLabel)
      case 'startsAt':
      case 'endsAt':
      case 'updatedAt': {
        const leftInstant = Date.parse(left[column])
        const rightInstant = Date.parse(right[column])
        if (Number.isNaN(leftInstant) || Number.isNaN(rightInstant)) return 0
        if (leftInstant === rightInstant) return 0
        return leftInstant < rightInstant ? -1 : 1
      }
      case 'actions':
      default:
        return 0
    }
  }

  return [...rows].sort((left, right) => {
    const primary = comparePrimary(left, right)
    const comparison = primary === 0 ? left.id - right.id : primary
    return sorting.direction === 'asc' ? comparison : -comparison
  })
}

export function getSurveyPageCount(rowCount: number): number {
  if (!Number.isFinite(rowCount) || rowCount <= 0) return 0
  return Math.ceil(rowCount / SURVEYS_PAGE_SIZE)
}

export function clampSurveyPage(page: number, pageCount: number): number {
  const totalPages = Number.isFinite(pageCount) ? Math.max(0, Math.floor(pageCount)) : 0
  if (totalPages === 0) return 1
  if (Number.isNaN(page)) return 1
  if (page === Number.POSITIVE_INFINITY) return totalPages
  return Math.min(Math.max(Math.floor(page), 1), totalPages)
}

export function sliceSurveyPage(
  rows: readonly SurveyRow[],
  page: number,
): SurveyRow[] {
  const pageCount = getSurveyPageCount(rows.length)
  const currentPage = clampSurveyPage(page, pageCount)
  const start = (currentPage - 1) * SURVEYS_PAGE_SIZE
  return rows.slice(start, start + SURVEYS_PAGE_SIZE)
}

function loadSurveys(): SurveysLoadState {
  const result = listSurveys()
  if (!result.ok) return { status: 'error', error: result.error }

  return { status: 'ready', surveys: result.data }
}

export function useSurveysPage() {
  const { language, messages, t } = useI18n()
  const navigate = useNavigate()
  const [state, setState] = useState<SurveysLoadState>(loadSurveys)
  const [sorting, setSorting] = useState<DataTableSorting>(SURVEYS_SORTING)
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<SurveyTypeFilter>('')
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    () => new Set<string>(SURVEYS_COLUMN_IDS),
  )

  function mapSurveyRows(surveys: Survey[]): SurveyRow[] {
    return surveys.map((survey) => ({
      id: survey.id,
      title: survey.survey.title,
      surveyType: survey.survey.type,
      typeLabel: t(SURVEY_TYPE_LABEL_KEYS[survey.survey.type]),
      typeBadgeVariant: SURVEY_TYPE_BADGE_VARIANTS[survey.survey.type],
      startsAt: survey.survey.starts_at,
      endsAt: survey.survey.ends_at,
      updatedAt: survey.updated_at,
      editTo: `/surveys/${survey.id}/edit`,
      editLabel: t('surveys.editLabel', { title: survey.survey.title }),
      submissionsTo: `/surveys/${survey.id}/submissions`,
      submissionsLabel: t('surveys.submissionsLabel', { title: survey.survey.title }),
      deleteLabel: t('surveys.deleteLabel', { title: survey.survey.title }),
      deleteDescription: t('surveys.deleteDialog.description', {
        title: survey.survey.title,
      }),
    }))
  }

  const unorderedRows: SurveyRow[] =
    state.status === 'ready' ? mapSurveyRows(state.surveys) : []
  const filteredRows = filterSurveyRows(unorderedRows, searchQuery, typeFilter)
  const sortedRows = sortSurveyRows(filteredRows, sorting, language)
  const pageCount = getSurveyPageCount(sortedRows.length)
  const currentPage = clampSurveyPage(page, pageCount)
  const rows = sliceSurveyPage(sortedRows, currentPage)
  const isFilteredEmpty =
    state.status === 'ready' && state.surveys.length > 0 && filteredRows.length === 0

  const errorDescription =
    state.status === 'error'
      ? t(STORAGE_ERROR_DESCRIPTION_KEYS[state.error.code] ?? 'surveys.error.generic')
      : ''

  const breadcrumbs: PageBreadcrumb[] = [{ label: t('surveys.title') }]

  function getFilteredSurveyPageCount(surveys: Survey[]): number {
    return getSurveyPageCount(
      filterSurveyRows(mapSurveyRows(surveys), searchQuery, typeFilter).length,
    )
  }

  function applyLoadState(nextState: SurveysLoadState) {
    setState(nextState)
    const nextPageCount =
      nextState.status === 'ready' ? getFilteredSurveyPageCount(nextState.surveys) : 0
    setPage((current) => clampSurveyPage(current, nextPageCount))
  }

  function applyReadySurveys(surveys: Survey[]) {
    setState({ status: 'ready', surveys })
    const nextPageCount = getFilteredSurveyPageCount(surveys)
    setPage((current) => clampSurveyPage(current, nextPageCount))
  }

  function reload() {
    applyLoadState(loadSurveys())
  }

  function handleColumnVisibilityChange(next: Set<string>) {
    setVisibleColumns(next)
  }

  function handleSortChange(next: DataTableSorting) {
    setSorting(next)
    setPage(1)
  }

  function handlePageChange(next: number) {
    setPage(clampSurveyPage(next, pageCount))
  }

  function handleSearchChange(next: string) {
    setSearchQuery(next)
    setPage(1)
  }

  function handleTypeFilterChange(next: string) {
    setTypeFilter(parseSurveyTypeFilter(next))
    setPage(1)
  }

  function handleGenerate() {
    try {
      const now = new Date()
      const content: RandomSurveyContent = messages.surveys.generator.content
      const draft = createRandomSurveyDraft(content, { now })
      const result = createSurvey(draft, now)

      if (!result.ok) {
        showToast(
          t(
            GENERATE_ERROR_MESSAGE_KEYS[result.error.code] ??
              'surveys.generator.error.generic',
          ),
          { type: 'error' },
        )
        return
      }

      if (state.status === 'error') {
        applyLoadState(loadSurveys())
      } else {
        applyReadySurveys([...state.surveys, result.data])
      }
      showToast(t('surveys.generator.success'), { type: 'success' })
    } catch {
      showToast(t('surveys.generator.error.generic'), { type: 'error' })
    }
  }

  function handleRowClick(row: SurveyRow) {
    navigate(row.submissionsTo)
  }

  function handleDelete(surveyId: number) {
    const result = deleteSurvey(surveyId)

    if (!result.ok) {
      if (result.error.code === 'not_found') {
        applyLoadState(loadSurveys())
      }
      showToast(
        t(DELETE_ERROR_MESSAGE_KEYS[result.error.code] ?? 'surveys.deleteError.generic'),
        { type: 'error' },
      )
      return
    }

    if (state.status === 'ready') {
      applyReadySurveys(state.surveys.filter((survey) => survey.id !== surveyId))
    }
    showToast(t('surveys.deleteSuccess'), { type: 'success' })
  }

  return {
    language,
    status: state.status,
    rows,
    pageCount,
    currentPage,
    pageTitle: t('surveys.title'),
    pageDescription: t('surveys.description'),
    createLabel: t('surveys.create'),
    generateLabel: t('surveys.generator.label'),
    searchQuery,
    typeFilter,
    searchLabel: t('surveys.filters.searchLabel'),
    searchPlaceholder: t('surveys.filters.searchPlaceholder'),
    typeFilterLabel: t('surveys.filters.typeLabel'),
    allTypesLabel: t('surveys.filters.allTypes'),
    pollTypeLabel: t('surveys.types.poll'),
    voteTypeLabel: t('surveys.types.vote'),
    isFilteredEmpty,
    filteredEmptyTitle: t('surveys.filteredEmpty.title'),
    filteredEmptyDescription: t('surveys.filteredEmpty.description'),
    columns: {
      title: t('surveys.table.title'),
      type: t('surveys.table.type'),
      startsAt: t('surveys.table.startsAt'),
      endsAt: t('surveys.table.endsAt'),
      updatedAt: t('surveys.table.updatedAt'),
      actions: t('surveys.table.actions'),
    },
    columnVisibilityLabel: t('surveys.table.columnsLabel'),
    paginationLabel: t('surveys.pagination.label'),
    paginationPreviousLabel: t('surveys.pagination.previous'),
    paginationNextLabel: t('surveys.pagination.next'),
    visibleColumns,
    sorting,
    editLabel: t('surveys.edit'),
    deleteLabel: t('surveys.delete'),
    deleteDialogTitle: t('surveys.deleteDialog.title'),
    deleteDialogConfirmLabel: t('surveys.deleteDialog.confirm'),
    deleteDialogCancelLabel: t('surveys.deleteDialog.cancel'),
    emptyTitle: t('surveys.empty.title'),
    emptyDescription: t('surveys.empty.description'),
    errorTitle: t('surveys.error.title'),
    errorDescription,
    retryLabel: t('surveys.error.retry'),
    breadcrumbs,
    reload,
    handleGenerate,
    handleRowClick,
    handleDelete,
    handleColumnVisibilityChange,
    handleSortChange,
    handlePageChange,
    handleSearchChange,
    handleTypeFilterChange,
  }
}
