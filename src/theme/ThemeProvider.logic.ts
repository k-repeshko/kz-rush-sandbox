import { useEffect, useState } from 'react'
import { readStoredTheme, writeStoredTheme } from '../storage/theme/index.ts'
import type { Theme } from '../storage/theme/index.ts'
import type { ThemeContextValue } from './types.ts'

export function detectPreferredTheme(): Theme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }

  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

// The inline bootstrap script in index.html mirrors this resolution and
// applyTheme before React mounts; keep both in sync.
export function resolveInitialTheme(): Theme {
  return readStoredTheme() ?? detectPreferredTheme()
}

export function applyTheme(theme: Theme): void {
  if (typeof document === 'undefined') return

  document.documentElement.dataset.rushTheme = theme
  document.documentElement.style.colorScheme = theme
}

export function useThemeProviderValue(): ThemeContextValue {
  const [theme, setThemeState] = useState<Theme>(() => resolveInitialTheme())

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  function setTheme(nextTheme: Theme) {
    setThemeState(nextTheme)
    writeStoredTheme(nextTheme)
  }

  return {
    theme,
    setTheme,
  }
}
