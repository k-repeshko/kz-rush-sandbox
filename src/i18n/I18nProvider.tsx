import type { ReactNode } from 'react'
import { I18nContext } from './context.ts'
import { useI18nProviderValue } from './I18nProvider.logic.ts'

interface I18nProviderProps {
  children: ReactNode
}

export function I18nProvider({ children }: I18nProviderProps) {
  const value = useI18nProviderValue()

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
