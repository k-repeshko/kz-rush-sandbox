import { Select } from '@kz-rush/site-ui'
import './LanguageSwitch.scss'
import type { LanguageSwitchViewProps } from './types.ts'

export function LanguageSwitchView({
  label,
  language,
  options,
  handleChange,
}: LanguageSwitchViewProps) {
  return (
    <Select
      aria-label={label}
      className="language-switch"
      size="sm"
      value={language}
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
