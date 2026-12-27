import { readStorageItem, writeStorageItem } from '../local/index.ts'

export const THEME_STORAGE_KEY = 'kz-rush.theme.v1'

export const THEMES = ['light', 'dark'] as const

export type Theme = (typeof THEMES)[number]

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

export function readStoredTheme(): Theme | null {
  const result = readStorageItem(THEME_STORAGE_KEY)
  return result.ok && isTheme(result.data) ? result.data : null
}

export function writeStoredTheme(theme: Theme): void {
  // Storage can be unavailable or full; the choice still applies to this session.
  writeStorageItem(THEME_STORAGE_KEY, theme)
}
