import {
  normalizeSurveyDraft,
  parseStoredSurveyCollection,
  validateSurveyDraft,
} from '../../utils/surveys/index.ts'
import type {
  Survey,
  SurveyDraft,
  SurveyValidationIssue,
} from '../../utils/surveys/index.ts'

export const SURVEY_STORAGE_KEY = 'kz-rush.surveys.v1'

export const SURVEY_STORAGE_ERROR_CODES = [
  'storage_unavailable',
  'malformed_data',
  'quota_exceeded',
  'write_failed',
  'validation_failed',
  'not_found',
] as const

export type SurveyStorageErrorCode = (typeof SURVEY_STORAGE_ERROR_CODES)[number]

export type SurveyStorageError = {
  code: SurveyStorageErrorCode
  /** Present for `validation_failed`; all are relative to the draft root. */
  issues?: SurveyValidationIssue[]
  cause?: unknown
}

export type SurveyStorageResult<Data> =
  | { ok: true; data: Data }
  | { ok: false; error: SurveyStorageError }

type RawReadResult =
  | { ok: true; raw: string | null }
  | { ok: false; error: SurveyStorageError }

type CollectionReadResult =
  | { ok: true; surveys: Survey[] }
  | { ok: false; error: SurveyStorageError }

function readRawCollection(): RawReadResult {
  if (typeof window === 'undefined') {
    return { ok: false, error: { code: 'storage_unavailable' } }
  }

  try {
    return { ok: true, raw: window.localStorage.getItem(SURVEY_STORAGE_KEY) }
  } catch (error) {
    return { ok: false, error: { code: 'storage_unavailable', cause: error } }
  }
}

function readCollection(): CollectionReadResult {
  const raw = readRawCollection()
  if (!raw.ok) return raw

  const surveys = parseStoredSurveyCollection(raw.raw)
  if (surveys === null) {
    return { ok: false, error: { code: 'malformed_data' } }
  }

  return { ok: true, surveys }
}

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

function writeCollection(surveys: Survey[]): SurveyStorageError | null {
  let serialized: string
  try {
    serialized = JSON.stringify(surveys)
  } catch (error) {
    return { code: 'write_failed', cause: error }
  }

  if (typeof window === 'undefined') {
    return { code: 'storage_unavailable' }
  }

  try {
    window.localStorage.setItem(SURVEY_STORAGE_KEY, serialized)
    return null
  } catch (error) {
    if (isQuotaExceededError(error)) {
      return { code: 'quota_exceeded', cause: error }
    }
    if (isSecurityError(error)) {
      return { code: 'storage_unavailable', cause: error }
    }
    return { code: 'write_failed', cause: error }
  }
}

/**
 * Lists every valid stored survey. Nested arrays are sorted by their saved
 * order fields; top-level ordering is left to the list page.
 */
export function listSurveys(): SurveyStorageResult<Survey[]> {
  const read = readCollection()
  if (!read.ok) return read

  return { ok: true, data: read.surveys }
}

/** Returns `null` when no survey has the requested ID. */
export function getSurvey(surveyId: number): SurveyStorageResult<Survey | null> {
  const read = readCollection()
  if (!read.ok) return read

  return {
    ok: true,
    data: read.surveys.find((survey) => survey.id === surveyId) ?? null,
  }
}

/**
 * Removes the survey with the given ID, preserving the order and records of
 * every other survey. Unreadable data is never overwritten, and a missing ID
 * returns `not_found` without writing.
 */
export function deleteSurvey(surveyId: number): SurveyStorageResult<Survey> {
  const read = readCollection()
  if (!read.ok) return read

  const removed = read.surveys.find((survey) => survey.id === surveyId)
  if (removed === undefined) {
    return { ok: false, error: { code: 'not_found' } }
  }

  const surveys = read.surveys.filter((survey) => survey.id !== surveyId)
  const writeError = writeCollection(surveys)
  if (writeError !== null) return { ok: false, error: writeError }

  return { ok: true, data: removed }
}

/**
 * Validates the working copy, assigns the next integer ID (highest existing
 * ID + 1), serializes it, and writes the collection only when everything
 * succeeds. Invalid drafts and malformed existing data are never written.
 */
export function createSurvey(
  draft: SurveyDraft,
  now: Date = new Date(),
): SurveyStorageResult<Survey> {
  const issues = validateSurveyDraft(draft)
  if (issues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues } }
  }

  const read = readCollection()
  if (!read.ok) return read

  const nextId =
    read.surveys.reduce((highestId, survey) => Math.max(highestId, survey.id), 0) + 1
  const timestamp = now.toISOString()
  const record: Survey = {
    id: nextId,
    created_at: timestamp,
    updated_at: timestamp,
    survey: normalizeSurveyDraft(draft),
  }

  const writeError = writeCollection([...read.surveys, record])
  if (writeError !== null) return { ok: false, error: writeError }

  return { ok: true, data: record }
}

/**
 * Replaces the survey content, preserving its `id` and `created_at`. The
 * submit time becomes `updated_at`.
 */
export function updateSurvey(
  surveyId: number,
  draft: SurveyDraft,
  now: Date = new Date(),
): SurveyStorageResult<Survey> {
  const issues = validateSurveyDraft(draft)
  if (issues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues } }
  }

  const read = readCollection()
  if (!read.ok) return read

  const existing = read.surveys.find((survey) => survey.id === surveyId)
  if (existing === undefined) {
    return { ok: false, error: { code: 'not_found' } }
  }

  const record: Survey = {
    id: existing.id,
    created_at: existing.created_at,
    updated_at: now.toISOString(),
    survey: normalizeSurveyDraft(draft),
  }
  const surveys = read.surveys.map((survey) =>
    survey.id === existing.id ? record : survey,
  )

  const writeError = writeCollection(surveys)
  if (writeError !== null) return { ok: false, error: writeError }

  return { ok: true, data: record }
}
