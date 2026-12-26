import type { ChangeEvent } from 'react'
import { isLanguage, useI18n } from '../../../i18n/index.ts'
import type { Language } from '../../../i18n/index.ts'

export interface LanguageOption {
  value: Language
  label: string
}

export function useLanguageSwitch() {
  const { language, setLanguage, t } = useI18n()

  const options: LanguageOption[] = [
    { value: 'en', label: t('language.english') },
    { value: 'ru', label: t('language.russian') },
  ]

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isLanguage(event.target.value)) {
      setLanguage(event.target.value)
    }
  }

  return {
    label: t('language.label'),
    language,
    options,
    handleChange,
  }
}
