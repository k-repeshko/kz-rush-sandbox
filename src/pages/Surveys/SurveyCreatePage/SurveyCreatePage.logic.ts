import { showToast } from '@kz-rush/site-ui'
import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { useUnsavedChangesGuard } from '../../../hooks/unsavedChangesGuard/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import { createSurvey } from '../../../storage/surveys/index.ts'
import type { SurveyStorageResult } from '../../../storage/surveys/index.ts'
import type { SurveyDraft } from '../../../logic/survey/index.ts'

export function useSurveyCreatePage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const guard = useUnsavedChangesGuard()

  const breadcrumbs: PageBreadcrumb[] = [
    { label: t('navigation.surveys'), to: '/' },
    { label: t('surveys.create') },
  ]

  function handleSubmit(draft: SurveyDraft): SurveyStorageResult<unknown> {
    const result = createSurvey(draft)
    if (!result.ok) return result

    guard.allowNavigation()
    showToast(t('surveys.createPage.success'), { type: 'success' })
    navigate('/', { replace: true })
    return result
  }

  function handleCancel() {
    navigate('/')
  }

  return {
    title: t('surveys.create'),
    description: t('surveys.createPage.description'),
    submitLabel: t('surveys.create'),
    cancelLabel: t('surveys.createPage.cancel'),
    breadcrumbs,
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
