import { useI18n } from '../../../i18n/index.ts'

export function usePageBreadcrumbs() {
  const { t } = useI18n()

  return { ariaLabel: t('navigation.breadcrumbs') }
}
