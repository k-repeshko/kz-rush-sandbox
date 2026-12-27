import type { ReactNode } from 'react'
import type { Theme } from '../storage/theme/index.ts'

export type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export type ThemeProviderProps = {
  children: ReactNode
}
