import { useNavigate } from 'react-router-dom'
import { useI18n } from '../../i18n/index.ts'

export function useNotFoundPage() {
  const { t } = useI18n()
  const navigate = useNavigate()

  return {
    title: t('notFound.title'),
    description: t('notFound.description'),
    actionLabel: t('notFound.action'),
    goToSurveys: () => navigate('/'),
  }
}
