import { useState } from 'react'
import type { BadgeVariant, DataTableSorting } from '@kz-rush/site-ui'
import { useI18n } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'
import { listSurveys } from '../../storage/surveys/index.ts'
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

export const SURVEYS_SORTING: DataTableSorting = {
  column: 'updatedAt',
  direction: 'desc',
}

export interface SurveyRow {
  id: number
  title: string
  typeLabel: string
  typeBadgeVariant: BadgeVariant
  startsAt: string
  endsAt: string
  updatedAt: string
  editTo: string
  editLabel: string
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
        }))
      : []

  const errorDescription =
    state.status === 'error'
      ? t(STORAGE_ERROR_DESCRIPTION_KEYS[state.error.code] ?? 'surveys.error.generic')
      : ''

  function reload() {
    setState(loadSurveys())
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
    emptyTitle: t('surveys.empty.title'),
    emptyDescription: t('surveys.empty.description'),
    errorTitle: t('surveys.error.title'),
    errorDescription,
    retryLabel: t('surveys.error.retry'),
    reload,
  }
}
