import { useState } from 'react'
import { showToast } from '@kz-rush/site-ui'
import type { BadgeVariant, DataTableSorting } from '@kz-rush/site-ui'
import type { PageBreadcrumb } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useI18n } from '../../i18n/index.ts'
import type { Language, MessageKey } from '../../i18n/index.ts'
import type { SubmissionStatus, SurveySubmission } from '../../logic/submission/index.ts'
import type { Survey, SurveyType } from '../../logic/survey/index.ts'
import { deleteSubmission, listSubmissions } from '../../storage/submissions/index.ts'
import type {
  SubmissionStorageError,
  SubmissionStorageErrorCode,
} from '../../storage/submissions/index.ts'
import { getSurvey } from '../../storage/surveys/index.ts'

type SubmissionsLoadState =
  | { status: 'invalid-id' }
  | { status: 'not-found' }
  | { status: 'error'; error: SubmissionStorageError }
  | { status: 'survey-error'; errorCode: 'malformed_data' | 'storage_unavailable' | 'generic' }
  | { status: 'ready'; survey: Survey; submissions: SurveySubmission[] }

export const SUBMISSIONS_SORTING: DataTableSorting = {
  column: 'updatedAt',
  direction: 'desc',
}

export const SUBMISSIONS_PAGE_SIZE = 10

export const SUBMISSIONS_COLUMN_IDS = [
  'player',
  'type',
  'status',
  'createdAt',
  'updatedAt',
  'actions',
] as const

export type SubmissionColumnId = (typeof SUBMISSIONS_COLUMN_IDS)[number]
export type SubmissionTypeFilter = SurveyType | ''
export type SubmissionStatusFilter = SubmissionStatus | ''

export type SubmissionRow = {
  id: number
  playerName: string
  surveyType: SurveyType
  typeLabel: string
  typeBadgeVariant: BadgeVariant
  status: SubmissionStatus
  statusLabel: string
  statusBadgeVariant: BadgeVariant
  createdAt: string
  updatedAt: string
  continueTo: string
  continueLabel: string
  deleteLabel: string
  deleteDescription: string
}

const SURVEY_ID_PATTERN = /^[1-9]\d*$/

export function parseSurveyId(value: string | undefined): number | null {
  if (value === undefined || !SURVEY_ID_PATTERN.test(value)) return null
  const surveyId = Number(value)
  return Number.isSafeInteger(surveyId) ? surveyId : null
}

export function parseSubmissionTypeFilter(value: string): SubmissionTypeFilter {
  return value === 'poll' || value === 'vote' ? value : ''
}

export function parseSubmissionStatusFilter(value: string): SubmissionStatusFilter {
  return value === 'in_progress' || value === 'completed' ? value : ''
}

export function filterSubmissionRows(
  rows: readonly SubmissionRow[],
  playerQuery: string,
  typeFilter: SubmissionTypeFilter,
  statusFilter: SubmissionStatusFilter,
): SubmissionRow[] {
  const normalizedQuery = playerQuery.trim().toLowerCase()
  return rows.filter((row) => {
    const matchesPlayer =
      normalizedQuery === '' || row.playerName.toLowerCase().includes(normalizedQuery)
    const matchesType = typeFilter === '' || row.surveyType === typeFilter
    const matchesStatus = statusFilter === '' || row.status === statusFilter
    return matchesPlayer && matchesType && matchesStatus
  })
}

export function sortSubmissionRows(
  rows: readonly SubmissionRow[],
  sorting: DataTableSorting,
  language: Language,
): SubmissionRow[] {
  const collator = new Intl.Collator(language, { sensitivity: 'base', numeric: true })
  return [...rows].sort((left, right) => {
    let comparison: number
    switch (sorting.column) {
      case 'player':
        comparison = collator.compare(left.playerName, right.playerName)
        break
      case 'type':
        comparison = collator.compare(left.typeLabel, right.typeLabel)
        break
      case 'status':
        comparison = collator.compare(left.statusLabel, right.statusLabel)
        break
      case 'createdAt':
      case 'updatedAt':
        comparison = Date.parse(left[sorting.column]) - Date.parse(right[sorting.column])
        break
      case 'actions':
      default:
        comparison = left.id - right.id
    }
    if (comparison === 0) comparison = left.id - right.id
    return sorting.direction === 'asc' ? comparison : -comparison
  })
}

export function getSubmissionPageCount(rowCount: number): number {
  if (!Number.isFinite(rowCount) || rowCount <= 0) return 0
  return Math.ceil(rowCount / SUBMISSIONS_PAGE_SIZE)
}

export function clampSubmissionPage(page: number, pageCount: number): number {
  const totalPages = Number.isFinite(pageCount) ? Math.max(0, Math.floor(pageCount)) : 0
  if (totalPages === 0) return 1
  if (Number.isNaN(page)) return 1
  if (page === Number.POSITIVE_INFINITY) return totalPages
  return Math.min(Math.max(Math.floor(page), 1), totalPages)
}

export function sliceSubmissionPage(
  rows: readonly SubmissionRow[],
  page: number,
): SubmissionRow[] {
  const pageCount = getSubmissionPageCount(rows.length)
  const currentPage = clampSubmissionPage(page, pageCount)
  const start = (currentPage - 1) * SUBMISSIONS_PAGE_SIZE
  return rows.slice(start, start + SUBMISSIONS_PAGE_SIZE)
}

const LOAD_ERROR_KEYS: Partial<Record<SubmissionStorageErrorCode, MessageKey>> = {
  malformed_data: 'submissions.error.malformed',
  storage_unavailable: 'submissions.error.unavailable',
  missing_survey: 'submissions.error.missingSurvey',
  validation_failed: 'submissions.error.validation',
}

const DELETE_ERROR_KEYS: Partial<Record<SubmissionStorageErrorCode, MessageKey>> = {
  not_found: 'submissions.deleteError.notFound',
  malformed_data: 'submissions.deleteError.malformed',
  storage_unavailable: 'submissions.deleteError.unavailable',
  quota_exceeded: 'submissions.deleteError.quota',
  write_failed: 'submissions.deleteError.write',
  missing_survey: 'submissions.deleteError.missingSurvey',
}

export function useSurveySubmissionsPage(surveyIdParam: string | undefined) {
  const { language, t } = useI18n()
  const surveyId = parseSurveyId(surveyIdParam)

  function load(): SubmissionsLoadState {
    if (surveyId === null) return { status: 'invalid-id' }
    const surveyResult = getSurvey(surveyId)
    if (!surveyResult.ok) {
      return {
        status: 'survey-error',
        errorCode:
          surveyResult.error.code === 'malformed_data'
            ? 'malformed_data'
            : surveyResult.error.code === 'storage_unavailable'
              ? 'storage_unavailable'
              : 'generic',
      }
    }
    if (surveyResult.data === null) return { status: 'not-found' }
    const submissionsResult = listSubmissions(surveyId)
    if (!submissionsResult.ok) {
      return { status: 'error', error: submissionsResult.error }
    }
    return {
      status: 'ready',
      survey: surveyResult.data,
      submissions: submissionsResult.data,
    }
  }

  const [state, setState] = useState<SubmissionsLoadState>(load)
  const [sorting, setSorting] = useState<DataTableSorting>(SUBMISSIONS_SORTING)
  const [page, setPage] = useState(1)
  const [playerQuery, setPlayerQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<SubmissionTypeFilter>('')
  const [statusFilter, setStatusFilter] = useState<SubmissionStatusFilter>('')
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    () => new Set<string>(SUBMISSIONS_COLUMN_IDS),
  )

  function mapSubmissionRows(survey: Survey, submissions: SurveySubmission[]): SubmissionRow[] {
    return submissions.map((submission) => ({
      id: submission.id,
      playerName: submission.player_name,
      surveyType: survey.survey.type,
      typeLabel:
        survey.survey.type === 'poll'
          ? t('submissions.types.poll')
          : t('submissions.types.vote'),
      typeBadgeVariant: survey.survey.type === 'poll' ? 'info' : 'secondary',
      status: submission.status,
      statusLabel:
        submission.status === 'in_progress'
          ? t('submissions.statuses.inProgress')
          : t('submissions.statuses.completed'),
      statusBadgeVariant: submission.status === 'in_progress' ? 'warning' : 'success',
      createdAt: submission.created_at,
      updatedAt: submission.updated_at,
      continueTo: `/surveys/${survey.id}/submissions/${submission.id}`,
      continueLabel: t('submissions.continueLabel', { player: submission.player_name }),
      deleteLabel: t('submissions.deleteLabel', { player: submission.player_name }),
      deleteDescription: t('submissions.deleteDialog.description', {
        player: submission.player_name,
      }),
    }))
  }

  const unorderedRows =
    state.status === 'ready'
      ? mapSubmissionRows(state.survey, state.submissions)
      : []
  const filteredRows = filterSubmissionRows(
    unorderedRows,
    playerQuery,
    typeFilter,
    statusFilter,
  )
  const sortedRows = sortSubmissionRows(filteredRows, sorting, language)
  const pageCount = getSubmissionPageCount(sortedRows.length)
  const currentPage = clampSubmissionPage(page, pageCount)
  const rows = sliceSubmissionPage(sortedRows, currentPage)
  const isFilteredEmpty =
    state.status === 'ready' && state.submissions.length > 0 && filteredRows.length === 0

  function applyLoadState(nextState: SubmissionsLoadState) {
    setState(nextState)
    const nextPageCount =
      nextState.status === 'ready'
        ? getSubmissionPageCount(
            filterSubmissionRows(
              mapSubmissionRows(nextState.survey, nextState.submissions),
              playerQuery,
              typeFilter,
              statusFilter,
            ).length,
          )
        : 0
    setPage((current) => clampSubmissionPage(current, nextPageCount))
  }

  function reload() {
    applyLoadState(load())
  }

  function handleDelete(submissionId: number) {
    const result = deleteSubmission(submissionId)
    if (!result.ok) {
      if (result.error.code === 'not_found') applyLoadState(load())
      showToast(
        t(DELETE_ERROR_KEYS[result.error.code] ?? 'submissions.deleteError.generic'),
        { type: 'error' },
      )
      return
    }
    if (state.status === 'ready') {
      applyLoadState({
        status: 'ready',
        survey: state.survey,
        submissions: state.submissions.filter(
          (submission) => submission.id !== submissionId,
        ),
      })
    }
    showToast(t('submissions.deleteSuccess'), { type: 'success' })
  }

  function handleSortChange(next: DataTableSorting) {
    setSorting(next)
    setPage(1)
  }

  function handlePageChange(next: number) {
    setPage(clampSubmissionPage(next, pageCount))
  }

  function handlePlayerQueryChange(next: string) {
    setPlayerQuery(next)
    setPage(1)
  }

  function handleTypeFilterChange(next: string) {
    setTypeFilter(parseSubmissionTypeFilter(next))
    setPage(1)
  }

  function handleStatusFilterChange(next: string) {
    setStatusFilter(parseSubmissionStatusFilter(next))
    setPage(1)
  }

  const breadcrumbs: PageBreadcrumb[] = [
    { label: t('navigation.surveys'), to: '/' },
    { label: state.status === 'ready' ? state.survey.survey.title : t('submissions.title') },
  ]

  let problem: { title: string; description: string } | null = null
  if (state.status === 'invalid-id') {
    problem = {
      title: t('submissions.invalidId.title'),
      description: t('submissions.invalidId.description'),
    }
  } else if (state.status === 'not-found') {
    problem = {
      title: t('submissions.notFound.title'),
      description: t('submissions.notFound.description'),
    }
  } else if (state.status === 'survey-error') {
    problem = {
      title: t('submissions.error.title'),
      description:
        state.errorCode === 'malformed_data'
          ? t('submissions.error.malformed')
          : state.errorCode === 'storage_unavailable'
            ? t('submissions.error.unavailable')
            : t('submissions.error.generic'),
    }
  } else if (state.status === 'error') {
    problem = {
      title: t('submissions.error.title'),
      description: t(
        LOAD_ERROR_KEYS[state.error.code] ?? 'submissions.error.generic',
      ),
    }
  }

  return {
    language,
    status: problem === null ? state.status : 'problem',
    canRetry:
      state.status === 'error' || state.status === 'survey-error',
    problem,
    surveyTitle: state.status === 'ready' ? state.survey.survey.title : '',
    surveyId,
    rows,
    pageCount,
    currentPage,
    pageTitle: t('submissions.title'),
    pageDescription: t('submissions.description'),
    takeSurveyLabel: t('submissions.takeSurvey'),
    takeLabel:
      state.status === 'ready'
        ? t('submissions.takeLabel', { title: state.survey.survey.title })
        : '',
    backToSurveysLabel: t('submissions.backToSurveys'),
    retryLabel: t('submissions.error.retry'),
    breadcrumbs,
    playerQuery,
    typeFilter,
    statusFilter,
    playerSearchLabel: t('submissions.filters.playerLabel'),
    playerSearchPlaceholder: t('submissions.filters.playerPlaceholder'),
    typeFilterLabel: t('submissions.filters.typeLabel'),
    allTypesLabel: t('submissions.filters.allTypes'),
    pollTypeLabel: t('submissions.types.poll'),
    voteTypeLabel: t('submissions.types.vote'),
    statusFilterLabel: t('submissions.filters.statusLabel'),
    allStatusesLabel: t('submissions.filters.allStatuses'),
    inProgressLabel: t('submissions.statuses.inProgress'),
    completedLabel: t('submissions.statuses.completed'),
    isFilteredEmpty,
    filteredEmptyTitle: t('submissions.filteredEmpty.title'),
    filteredEmptyDescription: t('submissions.filteredEmpty.description'),
    emptyTitle: t('submissions.empty.title'),
    emptyDescription: t('submissions.empty.description'),
    columns: {
      player: t('submissions.table.player'),
      type: t('submissions.table.type'),
      status: t('submissions.table.status'),
      createdAt: t('submissions.table.createdAt'),
      updatedAt: t('submissions.table.updatedAt'),
      actions: t('submissions.table.actions'),
    },
    columnVisibilityLabel: t('submissions.table.columnsLabel'),
    paginationLabel: t('submissions.pagination.label'),
    paginationPreviousLabel: t('submissions.pagination.previous'),
    paginationNextLabel: t('submissions.pagination.next'),
    continueLabel: t('submissions.continue'),
    deleteLabel: t('submissions.delete'),
    deleteDialogTitle: t('submissions.deleteDialog.title'),
    deleteDialogConfirmLabel: t('submissions.deleteDialog.confirm'),
    deleteDialogCancelLabel: t('submissions.deleteDialog.cancel'),
    visibleColumns,
    sorting,
    reload,
    handleDelete,
    handleColumnVisibilityChange: setVisibleColumns,
    handleSortChange,
    handlePageChange,
    handlePlayerQueryChange,
    handleTypeFilterChange,
    handleStatusFilterChange,
  }
}
