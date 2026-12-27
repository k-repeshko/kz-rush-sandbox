import type { Theme } from '../../../storage/theme/index.ts'
import type { useThemeSwitch } from './ThemeSwitch.logic.ts'

export type ThemeOption = {
  value: Theme
  label: string
}

export type ThemeSwitchViewProps = ReturnType<typeof useThemeSwitch>
