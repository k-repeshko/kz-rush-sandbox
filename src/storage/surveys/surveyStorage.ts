import {
  normalizeSurveyDraft,
  parseStoredSurveyCollection,
  validateSurveyDraft,
} from '../../logic/surveys/index.ts'
import type {
  Survey,
  SurveyDraft,
  SurveyValidationIssue,
} from '../../logic/surveys/index.ts'
import {
  STORAGE_ERROR_CODES,
  readStorageItem,
  serializeStorageValue,
  writeStorageItem,
} from '../local/index.ts'
import type { StorageResult } from '../local/index.ts'

export const SURVEY_STORAGE_KEY = 'kz-rush.surveys.v1'

export const SURVEY_STORAGE_ERROR_CODES = [
  ...STORAGE_ERROR_CODES,
  'malformed_data',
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

export type SurveyStorageResult<Data> = StorageResult<Data, SurveyStorageError>

type CollectionReadResult =
  | { ok: true; surveys: Survey[] }
  | { ok: false; error: SurveyStorageError }

function readRawCollection(): SurveyStorageResult<string | null> {
  return readStorageItem(SURVEY_STORAGE_KEY)
}

function readCollection(): CollectionReadResult {
  const raw = readRawCollection()
  if (!raw.ok) return raw

  const surveys = parseStoredSurveyCollection(raw.data)
  if (surveys === null) {
    return { ok: false, error: { code: 'malformed_data' } }
  }

  return { ok: true, surveys }
}

function writeCollection(surveys: Survey[]): SurveyStorageError | null {
  const serialized = serializeStorageValue(surveys)
  if (!serialized.ok) return serialized.error

  const write = writeStorageItem(SURVEY_STORAGE_KEY, serialized.data)
  if (!write.ok) return write.error

  return null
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
 * Replaces the survey content, preserving its `id`, `created_at` and stored
 * survey type. The submit time becomes `updated_at`.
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
    survey: normalizeSurveyDraft({ ...draft, type: existing.survey.type }),
  }
  const surveys = read.surveys.map((survey) =>
    survey.id === existing.id ? record : survey,
  )

  const writeError = writeCollection(surveys)
  if (writeError !== null) return { ok: false, error: writeError }

  return { ok: true, data: record }
}
