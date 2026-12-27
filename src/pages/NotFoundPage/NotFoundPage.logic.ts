import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useI18n } from '../../i18n/index.ts'

export function useNotFoundPage() {
  const { t } = useI18n()
  const navigate = useNavigate()

  const breadcrumbs: PageBreadcrumb[] = [
    { label: t('navigation.surveys'), to: '/' },
    { label: t('notFound.title') },
  ]

  return {
    title: t('notFound.title'),
    description: t('notFound.description'),
    actionLabel: t('notFound.action'),
    breadcrumbs,
    goToSurveys: () => navigate('/'),
  }
}
