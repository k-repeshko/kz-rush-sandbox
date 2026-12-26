import { useEffect, useState } from 'react'
import { applyDateLocale } from './dateLocale.ts'
import { resolveInitialLanguage, writeStoredLanguage } from './languageStorage.ts'
import { getMessages, translate } from './translate.ts'
import type { I18nContextValue, Language } from './types.ts'

export function useI18nProviderValue(): I18nContextValue {
  const [language, setLanguageState] = useState<Language>(() => {
    const initialLanguage = resolveInitialLanguage()
    applyDateLocale(initialLanguage)
    return initialLanguage
  })

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const messages = getMessages(language)

  function setLanguage(nextLanguage: Language) {
    applyDateLocale(nextLanguage)
    setLanguageState(nextLanguage)
    writeStoredLanguage(nextLanguage)
  }

  return {
    language,
    messages,
    setLanguage,
    t: (key, params) => translate(messages, key, params),
  }
}
