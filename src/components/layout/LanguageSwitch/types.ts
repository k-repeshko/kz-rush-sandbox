import type { Language } from '../../../i18n/index.ts'
import type { useLanguageSwitch } from './LanguageSwitch.logic.ts'

export type LanguageOption = {
  value: Language
  label: string
}

export type LanguageSwitchViewProps = ReturnType<typeof useLanguageSwitch>
