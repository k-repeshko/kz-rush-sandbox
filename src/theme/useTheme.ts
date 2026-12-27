import { useContext } from 'react'
import { ThemeContext } from './context.ts'
import type { ThemeContextValue } from './types.ts'

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)

  if (value === null) {
    throw new Error('useTheme must be used inside a ThemeProvider.')
  }

  return value
}
