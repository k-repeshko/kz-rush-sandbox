import { ThemeContext } from './context.ts'
import { useThemeProviderValue } from './ThemeProvider.logic.ts'
import type { ThemeProviderProps } from './types.ts'

export function ThemeProvider({ children }: ThemeProviderProps) {
  const value = useThemeProviderValue()

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
