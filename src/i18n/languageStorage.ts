import { isLanguage } from './types.ts'
import type { Language } from './types.ts'
import { readStorageItem, writeStorageItem } from '../storage/local/index.ts'

export const LANGUAGE_STORAGE_KEY = 'kz-rush.i18n.language.v1'

export function readStoredLanguage(): Language | null {
  const result = readStorageItem(LANGUAGE_STORAGE_KEY)
  return result.ok && isLanguage(result.data) ? result.data : null
}

export function writeStoredLanguage(language: Language): void {
  // Storage can be unavailable or full; the choice still applies to this session.
  writeStorageItem(LANGUAGE_STORAGE_KEY, language)
}

function languageFromLocale(locale: string): Language | null {
  const normalized = locale.toLowerCase()

  if (normalized === 'ru' || normalized.startsWith('ru-')) return 'ru'
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en'
  return null
}

export function detectBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en'

  const preferredLanguages =
    navigator.languages.length > 0 ? navigator.languages : [navigator.language]

  for (const locale of preferredLanguages) {
    if (!locale) continue
    const language = languageFromLocale(locale)
    if (language !== null) return language
  }

  return 'en'
}

export function resolveInitialLanguage(): Language {
  return readStoredLanguage() ?? detectBrowserLanguage()
}
