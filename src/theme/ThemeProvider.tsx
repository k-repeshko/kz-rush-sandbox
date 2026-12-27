import type { ReactNode } from 'react'
import { ThemeContext } from './context.ts'
import { useThemeProviderValue } from './ThemeProvider.logic.ts'

type ThemeProviderProps = {
  children: ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const value = useThemeProviderValue()

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
