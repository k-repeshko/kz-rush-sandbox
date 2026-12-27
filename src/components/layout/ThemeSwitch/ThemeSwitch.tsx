import { ThemeSwitchView } from './ThemeSwitchView.tsx'
import { useThemeSwitch } from './ThemeSwitch.logic.ts'

export function ThemeSwitch() {
  const view = useThemeSwitch()

  return <ThemeSwitchView {...view} />
}
