import { showToast } from '@kz-rush/site-ui'
import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useI18n } from '../../i18n/index.ts'
import { createSurvey } from '../../storage/surveys/index.ts'
import type { SurveyStorageResult } from '../../storage/surveys/index.ts'
import type { SurveyDraft } from '../../utils/surveys/index.ts'

export function useSurveyCreatePage() {
  const { t } = useI18n()
  const navigate = useNavigate()

  const breadcrumbs: PageBreadcrumb[] = [
    { label: t('navigation.surveys'), to: '/' },
    { label: t('surveys.create') },
  ]

  function handleSubmit(draft: SurveyDraft): SurveyStorageResult<unknown> {
    const result = createSurvey(draft)
    if (!result.ok) return result

    showToast(t('surveys.createPage.success'), { type: 'success' })
    navigate('/', { replace: true })
    return result
  }

  return {
    title: t('surveys.create'),
    description: t('surveys.createPage.description'),
    submitLabel: t('surveys.create'),
    cancelLabel: t('surveys.createPage.cancel'),
    breadcrumbs,
    handleSubmit,
  }
}
