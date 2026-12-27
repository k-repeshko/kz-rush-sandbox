import { LanguageSwitchView } from './LanguageSwitchView.tsx'
import { useLanguageSwitch } from './LanguageSwitch.logic.ts'

export function LanguageSwitch() {
  const view = useLanguageSwitch()

  return <LanguageSwitchView {...view} />
}
