import type { ReactNode } from 'react'
import type { MessageKey } from '../../../i18n/index.ts'

export type AppRouteHandle = {
  titleKey?: MessageKey
}

export type AppLayoutViewProps = {
  brandName: string
  navigationLabel: string
  surveysLinkLabel: string
  copyright: string
  children: ReactNode
}
