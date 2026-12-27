import { Select } from '@kz-rush/site-ui'
import './ThemeSwitch.scss'
import type { ThemeSwitchViewProps } from './types.ts'

export function ThemeSwitchView({
  label,
  theme,
  options,
  handleChange,
}: ThemeSwitchViewProps) {
  return (
    <Select
      aria-label={label}
      className="theme-switch"
      size="sm"
      value={theme}
      onChange={handleChange}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  )
}
