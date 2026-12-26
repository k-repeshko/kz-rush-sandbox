import { useEffect, useState } from 'react'
import { resolveInitialLanguage, writeStoredLanguage } from './languageStorage.ts'
import { getMessages, translate } from './translate.ts'
import type { I18nContextValue, Language } from './types.ts'

export function useI18nProviderValue(): I18nContextValue {
  const [language, setLanguageState] = useState<Language>(resolveInitialLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const messages = getMessages(language)

  function setLanguage(nextLanguage: Language) {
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
