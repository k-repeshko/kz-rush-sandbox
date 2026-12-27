import { Select } from '@kz-rush/site-ui'
import './styles.css'
import { useThemeSwitch } from './ThemeSwitch.logic.ts'

export function ThemeSwitch() {
  const { label, theme, options, handleChange } = useThemeSwitch()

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
