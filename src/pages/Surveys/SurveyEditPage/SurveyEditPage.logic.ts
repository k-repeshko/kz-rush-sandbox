import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { showToast } from '@kz-rush/site-ui'
import type { PageBreadcrumb } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { useUnsavedChangesGuard } from '../../../hooks/unsavedChangesGuard/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { MessageKey } from '../../../i18n/index.ts'
import { getSurvey, updateSurvey } from '../../../storage/surveys/index.ts'
import type {
  SurveyStorageError,
  SurveyStorageErrorCode,
  SurveyStorageResult,
} from '../../../storage/surveys/index.ts'
import { surveyToDraft } from '../../../logic/survey/index.ts'
import type { SurveyDraft } from '../../../logic/survey/index.ts'

type SurveyEditLoadState =
  | { status: 'invalid-id' }
  | { status: 'not-found' }
  | { status: 'error'; error: SurveyStorageError }
  | { status: 'ready'; draft: SurveyDraft }

export type SurveyEditProblem = {
  title: string
  description: string
}

const LOAD_ERROR_DESCRIPTION_KEYS: Partial<Record<SurveyStorageErrorCode, MessageKey>> = {
  malformed_data: 'surveys.editPage.loadError.malformed',
  storage_unavailable: 'surveys.editPage.loadError.unavailable',
}

const SURVEY_ID_PATTERN = /^[1-9]\d*$/

/** Survey IDs are positive integers; anything else is an invalid route. */
export function parseSurveyId(value: string | undefined): number | null {
  if (value === undefined || !SURVEY_ID_PATTERN.test(value)) return null
  const surveyId = Number(value)
  return Number.isSafeInteger(surveyId) ? surveyId : null
}

function loadSurvey(surveyId: number | null): SurveyEditLoadState {
  if (surveyId === null) return { status: 'invalid-id' }

  const result = getSurvey(surveyId)
  if (!result.ok) return { status: 'error', error: result.error }
  if (result.data === null) return { status: 'not-found' }

  // Build the working copy once, at mount, so its draft keys stay stable.
  return { status: 'ready', draft: surveyToDraft(result.data) }
}

export function useSurveyEditPage(surveyIdParam: string | undefined) {
  const { t } = useI18n()
  const navigate = useNavigate()

  const surveyId = parseSurveyId(surveyIdParam)
  const [loadState] = useState<SurveyEditLoadState>(() => loadSurvey(surveyId))
  const guard = useUnsavedChangesGuard()

  function handleSubmit(draft: SurveyDraft): SurveyStorageResult<unknown> {
    if (surveyId === null) {
      return { ok: false, error: { code: 'not_found' } }
    }

    const result = updateSurvey(surveyId, draft)
    if (!result.ok) return result

    guard.allowNavigation()
    showToast(t('surveys.editPage.success'), { type: 'success' })
    navigate('/', { replace: true })
    return result
  }

  function handleCancel() {
    navigate('/')
  }

  const breadcrumbs: PageBreadcrumb[] = [
    { label: t('navigation.surveys'), to: '/' },
    { label: t('surveys.editPage.title') },
  ]

  let problem: SurveyEditProblem | null = null
  if (loadState.status === 'invalid-id') {
    problem = {
      title: t('surveys.editPage.invalidId.title'),
      description: t('surveys.editPage.invalidId.description'),
    }
  } else if (loadState.status === 'not-found') {
    problem = {
      title: t('surveys.editPage.notFound.title'),
      description: t('surveys.editPage.notFound.description'),
    }
  } else if (loadState.status === 'error') {
    problem = {
      title: t('surveys.editPage.loadError.title'),
      description: t(
        LOAD_ERROR_DESCRIPTION_KEYS[loadState.error.code] ??
          'surveys.editPage.loadError.generic',
      ),
    }
  }

  return {
    problem,
    backLabel: t('surveys.editPage.backToList'),
    title: t('surveys.editPage.title'),
    description: t('surveys.editPage.description'),
    cancelLabel: t('surveys.editPage.cancel'),
    submitLabel: t('surveys.editPage.submit'),
    breadcrumbs,
    surveyId,
    initialDraft: loadState.status === 'ready' ? loadState.draft : undefined,
    handleCancel,
    handleSubmit,
    handleDirtyChange: guard.handleDirtyChange,
    guardOpen: guard.guardOpen,
    guardTitle: t('surveys.unsavedChanges.title'),
    guardDescription: t('surveys.unsavedChanges.description'),
    guardConfirmLabel: t('surveys.unsavedChanges.confirm'),
    guardCancelLabel: t('surveys.unsavedChanges.cancel'),
    handleGuardConfirm: guard.handleGuardConfirm,
    handleGuardOpenChange: guard.handleGuardOpenChange,
  }
}
