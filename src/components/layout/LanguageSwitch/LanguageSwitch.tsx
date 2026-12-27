import { Select } from '@kz-rush/site-ui'
import './styles.css'
import { useLanguageSwitch } from './LanguageSwitch.logic.ts'

export function LanguageSwitch() {
  const { label, language, options, handleChange } = useLanguageSwitch()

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
