import type { ChangeEvent } from 'react'
import { isTheme } from '../../../storage/theme/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useTheme } from '../../../theme/index.ts'
import type { ThemeOption } from './types.ts'

export function useThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const { t } = useI18n()

  const options: ThemeOption[] = [
    { value: 'light', label: t('theme.light') },
    { value: 'dark', label: t('theme.dark') },
  ]

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isTheme(event.target.value)) {
      setTheme(event.target.value)
    }
  }

  return {
    label: t('theme.label'),
    theme,
    options,
    handleChange,
  }
}
