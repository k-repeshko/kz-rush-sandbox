import { useEffect } from 'react'
import { useMatches } from 'react-router-dom'
import { useI18n } from '../../../i18n/index.ts'
import type { MessageKey } from '../../../i18n/index.ts'

interface AppRouteHandle {
  titleKey?: MessageKey
}

function hasTitleKey(handle: unknown): handle is AppRouteHandle {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    'titleKey' in handle &&
    typeof handle.titleKey === 'string'
  )
}

export function useAppLayout() {
  const { t } = useI18n()
  const matches = useMatches()

  const titleKey = matches.reduce<MessageKey | undefined>((key, match) => {
    if (!hasTitleKey(match.handle)) return key
    return match.handle.titleKey ?? key
  }, undefined)

  const documentTitle =
    titleKey === undefined ? t('app.name') : `${t(titleKey)} — ${t('app.name')}`

  useEffect(() => {
    document.title = documentTitle
  }, [documentTitle])

  return {
    brandName: t('app.brand'),
    navigationLabel: t('navigation.label'),
    surveysLinkLabel: t('navigation.surveys'),
    copyright: t('footer.copyright', { year: new Date().getFullYear() }),
  }
}
