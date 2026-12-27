import { useState } from 'react'
import { showToast } from '@kz-rush/site-ui'
import type { BadgeVariant, DataTableSorting } from '@kz-rush/site-ui'
import type { PageBreadcrumb } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useI18n } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'
import { deleteSurvey, listSurveys } from '../../storage/surveys/index.ts'
import type {
  SurveyStorageError,
  SurveyStorageErrorCode,
} from '../../storage/surveys/index.ts'
import type { Survey, SurveyType } from '../../utils/surveys/index.ts'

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

export const SURVEYS_SORTING: DataTableSorting = {
  column: 'updatedAt',
  direction: 'desc',
}

export type SurveyRow = {
  id: number
  title: string
  typeLabel: string
  typeBadgeVariant: BadgeVariant
  startsAt: string
  endsAt: string
  updatedAt: string
  editTo: string
  editLabel: string
  deleteLabel: string
  deleteDescription: string
}

function loadSurveys(): SurveysLoadState {
  const result = listSurveys()
  if (!result.ok) return { status: 'error', error: result.error }

  return {
    status: 'ready',
    surveys: [...result.data].sort(
      (left, right) => Date.parse(right.updated_at) - Date.parse(left.updated_at),
    ),
  }
}

export function useSurveysPage() {
  const { language, t } = useI18n()
  const [state, setState] = useState<SurveysLoadState>(loadSurveys)

  const rows: SurveyRow[] =
    state.status === 'ready'
      ? state.surveys.map((survey) => ({
          id: survey.id,
          title: survey.survey.title,
          typeLabel: t(SURVEY_TYPE_LABEL_KEYS[survey.survey.type]),
          typeBadgeVariant: SURVEY_TYPE_BADGE_VARIANTS[survey.survey.type],
          startsAt: survey.survey.starts_at,
          endsAt: survey.survey.ends_at,
          updatedAt: survey.updated_at,
          editTo: `/surveys/${survey.id}/edit`,
          editLabel: t('surveys.editLabel', { title: survey.survey.title }),
          deleteLabel: t('surveys.deleteLabel', { title: survey.survey.title }),
          deleteDescription: t('surveys.deleteDialog.description', {
            title: survey.survey.title,
          }),
        }))
      : []

  const errorDescription =
    state.status === 'error'
      ? t(STORAGE_ERROR_DESCRIPTION_KEYS[state.error.code] ?? 'surveys.error.generic')
      : ''

  const breadcrumbs: PageBreadcrumb[] = [{ label: t('surveys.title') }]

  function reload() {
    setState(loadSurveys())
  }

  function handleDelete(surveyId: number) {
    const result = deleteSurvey(surveyId)

    if (!result.ok) {
      if (result.error.code === 'not_found') {
        setState(loadSurveys())
      }
      showToast(
        t(DELETE_ERROR_MESSAGE_KEYS[result.error.code] ?? 'surveys.deleteError.generic'),
        { type: 'error' },
      )
      return
    }

    setState((current) =>
      current.status === 'ready'
        ? {
            status: 'ready',
            surveys: current.surveys.filter((survey) => survey.id !== surveyId),
          }
        : current,
    )
    showToast(t('surveys.deleteSuccess'), { type: 'success' })
  }

  return {
    language,
    status: state.status,
    rows,
    pageTitle: t('surveys.title'),
    pageDescription: t('surveys.description'),
    createLabel: t('surveys.create'),
    columns: {
      title: t('surveys.table.title'),
      type: t('surveys.table.type'),
      startsAt: t('surveys.table.startsAt'),
      endsAt: t('surveys.table.endsAt'),
      updatedAt: t('surveys.table.updatedAt'),
      actions: t('surveys.table.actions'),
    },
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
    handleDelete,
  }
}
