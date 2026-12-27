export const STORAGE_ERROR_CODES = [
  'storage_unavailable',
  'quota_exceeded',
  'write_failed',
] as const

export type StorageErrorCode = (typeof STORAGE_ERROR_CODES)[number]

export type StorageError = {
  code: StorageErrorCode
  cause?: unknown
}

export type StorageResult<Data, Error = StorageError> =
  | { ok: true; data: Data }
  | { ok: false; error: Error }

function isQuotaExceededError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false

  const { name, code } = error as { name?: unknown; code?: unknown }
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014
  )
}

function isSecurityError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'SecurityError'
  )
}

export function readStorageItem(key: string): StorageResult<string | null> {
  if (typeof window === 'undefined') {
    return { ok: false, error: { code: 'storage_unavailable' } }
  }

  try {
    return { ok: true, data: window.localStorage.getItem(key) }
  } catch (error) {
    return { ok: false, error: { code: 'storage_unavailable', cause: error } }
  }
}

export function writeStorageItem(key: string, value: string): StorageResult<null> {
  if (typeof window === 'undefined') {
    return { ok: false, error: { code: 'storage_unavailable' } }
  }

  try {
    window.localStorage.setItem(key, value)
    return { ok: true, data: null }
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { ok: false, error: { code: 'quota_exceeded', cause: error } }
    }
    if (isSecurityError(error)) {
      return { ok: false, error: { code: 'storage_unavailable', cause: error } }
    }
    return { ok: false, error: { code: 'write_failed', cause: error } }
  }
}

export function serializeStorageValue(value: unknown): StorageResult<string> {
  try {
    return { ok: true, data: JSON.stringify(value) }
  } catch (error) {
    return { ok: false, error: { code: 'write_failed', cause: error } }
  }
}
