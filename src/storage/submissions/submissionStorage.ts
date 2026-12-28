import {
  normalizeSubmissionAnswers,
  parseStoredSubmissionCollection,
  validateSubmissionAnswer,
  validateSubmissionRecord,
  validateSubmissionStep,
} from '../../logic/submission/index.ts'
import type {
  SubmissionPlayer,
  SubmissionValidationIssue,
  SurveySubmission,
  SurveySubmissionAnswer,
} from '../../logic/submission/index.ts'
import {
  parseStoredSurveyCollection,
  isChoiceQuestionType,
  isEntityQuestionType,
} from '../../logic/survey/index.ts'
import type { Survey } from '../../logic/survey/index.ts'
import {
  STORAGE_ERROR_CODES,
  readStorageItem,
  serializeStorageValue,
  writeStorageItem,
} from '../local/index.ts'
import type { StorageResult } from '../local/index.ts'

export const SUBMISSION_STORAGE_KEY = 'kz-rush.survey-submissions.v1'

export const SUBMISSION_STORAGE_ERROR_CODES = [
  ...STORAGE_ERROR_CODES,
  'malformed_data',
  'validation_failed',
  'not_found',
  'missing_survey',
] as const

export type SubmissionStorageErrorCode =
  (typeof SUBMISSION_STORAGE_ERROR_CODES)[number]

export type SubmissionStorageError = {
  code: SubmissionStorageErrorCode
  issues?: SubmissionValidationIssue[]
  cause?: unknown
}

export type SubmissionStorageResult<Data> =
  StorageResult<Data, SubmissionStorageError>

type CollectionReadResult =
  | { ok: true; submissions: SurveySubmission[]; surveys: Survey[] }
  | { ok: false; error: SubmissionStorageError }

function readCollection(): CollectionReadResult {
  const rawSubmissions = readStorageItem(SUBMISSION_STORAGE_KEY)
  if (!rawSubmissions.ok) return rawSubmissions
  const submissions = parseStoredSubmissionCollection(rawSubmissions.data)
  if (submissions === null) {
    return { ok: false, error: { code: 'malformed_data' } }
  }

  const rawSurveys = readStorageItem('kz-rush.surveys.v1')
  if (!rawSurveys.ok) return rawSurveys
  const surveys = parseStoredSurveyCollection(rawSurveys.data)
  if (surveys === null) {
    return { ok: false, error: { code: 'malformed_data' } }
  }

  return { ok: true, submissions, surveys }
}

function writeCollection(
  submissions: SurveySubmission[],
): SubmissionStorageError | null {
  const serialized = serializeStorageValue(submissions)
  if (!serialized.ok) return serialized.error
  const write = writeStorageItem(SUBMISSION_STORAGE_KEY, serialized.data)
  if (!write.ok) return write.error
  return null
}

function findSurvey(surveys: Survey[], surveyId: number): Survey | null {
  return surveys.find((survey) => survey.id === surveyId) ?? null
}

function mergeAnswers(
  existing: SurveySubmissionAnswer[],
  updates: SurveySubmissionAnswer[],
): SurveySubmissionAnswer[] {
  const byOrder = new Map(
    existing.map((answer) => [answer.question_order, answer.value]),
  )
  updates.forEach((answer) => {
    byOrder.set(answer.question_order, answer.value)
  })
  return [...byOrder.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([question_order, value]) => ({ question_order, value }))
}

function validateStoredSubmission(
  survey: Survey,
  submission: SurveySubmission,
): SubmissionValidationIssue[] {
  const issues = validateSubmissionRecord(survey, submission)
  if (submission.status === 'completed') {
    for (const step of survey.survey.steps) {
      for (const question of step.questions) {
        const answer = submission.answers.find(
          (item) => item.question_order === question.question_order,
        )
        if (answer === undefined) {
          if (
            (isChoiceQuestionType(question.question_type) ||
              isEntityQuestionType(question.question_type)) &&
            (question.is_required || question.min_selections > 0)
          ) {
            issues.push({
              code: 'selection_count_invalid',
              path: `answers.${question.question_order}`,
            })
          } else if (question.is_required) {
            issues.push({
              code: 'answer_required',
              path: `answers.${question.question_order}`,
            })
          }
        } else {
          issues.push(...validateSubmissionAnswer(survey, answer))
        }
      }
    }
  }
  return issues
}

export function listSubmissions(
  surveyId?: number,
): SubmissionStorageResult<SurveySubmission[]> {
  const read = readCollection()
  if (!read.ok) return read

  for (const submission of read.submissions) {
    const survey = findSurvey(read.surveys, submission.survey_id)
    if (survey === null) {
      return { ok: false, error: { code: 'missing_survey' } }
    }
    const issues = validateStoredSubmission(survey, submission)
    if (issues.length > 0) {
      return { ok: false, error: { code: 'validation_failed', issues } }
    }
  }

  const submissions =
    surveyId === undefined
      ? read.submissions
      : read.submissions.filter((submission) => submission.survey_id === surveyId)
  return { ok: true, data: submissions }
}

export function getSubmission(
  submissionId: number,
): SubmissionStorageResult<SurveySubmission | null> {
  const read = readCollection()
  if (!read.ok) return read

  const submission =
    read.submissions.find((item) => item.id === submissionId) ?? null
  if (submission === null) return { ok: true, data: null }

  const survey = findSurvey(read.surveys, submission.survey_id)
  if (survey === null) {
    return { ok: false, error: { code: 'missing_survey' } }
  }
  const issues = validateStoredSubmission(survey, submission)
  if (issues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues } }
  }
  return { ok: true, data: submission }
}

function getPlayer(
  player: SubmissionPlayer,
): { id: number; name: string } | SubmissionValidationIssue[] {
  const issues: SubmissionValidationIssue[] = []
  if (!Number.isInteger(player.id) || player.id < 1) {
    issues.push({ code: 'player_id_invalid', path: 'player_id' })
  }
  if (typeof player.name !== 'string' || player.name.trim() === '') {
    issues.push({ code: 'player_name_required', path: 'player_name' })
  }
  if (issues.length > 0) return issues
  return { id: player.id, name: player.name.trim() }
}

export function createSubmission(
  surveyId: number,
  player: SubmissionPlayer,
  now?: Date,
): SubmissionStorageResult<SurveySubmission>
export function createSubmission(
  surveyId: number,
  playerId: number,
  playerName: string,
  now?: Date,
): SubmissionStorageResult<SurveySubmission>
export function createSubmission(
  surveyId: number,
  player: SubmissionPlayer | number,
  playerNameOrNow: string | Date = new Date(),
  now: Date = new Date(),
): SubmissionStorageResult<SurveySubmission> {
  const resolvedPlayer: SubmissionPlayer =
    typeof player === 'number'
      ? { id: player, name: typeof playerNameOrNow === 'string' ? playerNameOrNow : '' }
      : player
  const resolvedNow =
    typeof playerNameOrNow === 'string' ? now : playerNameOrNow

  const playerResult = getPlayer(resolvedPlayer)
  if (Array.isArray(playerResult)) {
    return { ok: false, error: { code: 'validation_failed', issues: playerResult } }
  }

  const read = readCollection()
  if (!read.ok) return read
  const survey = findSurvey(read.surveys, surveyId)
  if (survey === null) {
    return { ok: false, error: { code: 'missing_survey' } }
  }
  if (survey.survey.steps.length === 0) {
    return { ok: false, error: { code: 'validation_failed' } }
  }

  const nextId =
    read.submissions.reduce(
      (highestId, submission) => Math.max(highestId, submission.id),
      0,
    ) + 1
  const timestamp = resolvedNow.toISOString()
  const record: SurveySubmission = {
    id: nextId,
    survey_id: surveyId,
    player_id: playerResult.id,
    player_name: playerResult.name,
    status: 'in_progress',
    active_step_order: survey.survey.steps
      .map((step) => step.step_order)
      .sort((left, right) => left - right)[0],
    answers: [],
    created_at: timestamp,
    updated_at: timestamp,
  }

  const writeError = writeCollection([...read.submissions, record])
  if (writeError !== null) return { ok: false, error: writeError }
  return { ok: true, data: record }
}

export function saveSubmissionProgress(
  submissionId: number,
  activeStepOrder: number,
  answers: SurveySubmissionAnswer[],
  now: Date = new Date(),
): SubmissionStorageResult<SurveySubmission> {
  const read = readCollection()
  if (!read.ok) return read

  const existing =
    read.submissions.find((submission) => submission.id === submissionId)
  if (existing === undefined) {
    return { ok: false, error: { code: 'not_found' } }
  }
  if (existing.status === 'completed') {
    return {
      ok: false,
      error: {
        code: 'validation_failed',
        issues: [{ code: 'submission_status_invalid', path: 'status' }],
      },
    }
  }

  const survey = findSurvey(read.surveys, existing.survey_id)
  if (survey === null) {
    return { ok: false, error: { code: 'missing_survey' } }
  }

  const mergedAnswers = mergeAnswers(existing.answers, answers)
  const issues = validateSubmissionStep(survey, activeStepOrder, mergedAnswers)
  if (issues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues } }
  }

  const record: SurveySubmission = {
    ...existing,
    status: 'in_progress',
    active_step_order: activeStepOrder,
    answers: normalizeSubmissionAnswers(survey, mergedAnswers),
    updated_at: now.toISOString(),
  }
  const recordIssues = validateSubmissionRecord(survey, record)
  if (recordIssues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues: recordIssues } }
  }

  const submissions = read.submissions.map((submission) =>
    submission.id === submissionId ? record : submission,
  )
  const writeError = writeCollection(submissions)
  if (writeError !== null) return { ok: false, error: writeError }
  return { ok: true, data: record }
}

export function completeSubmission(
  submissionId: number,
  activeStepOrder: number,
  answers: SurveySubmissionAnswer[],
  now: Date = new Date(),
): SubmissionStorageResult<SurveySubmission> {
  const read = readCollection()
  if (!read.ok) return read

  const existing =
    read.submissions.find((submission) => submission.id === submissionId)
  if (existing === undefined) {
    return { ok: false, error: { code: 'not_found' } }
  }
  if (existing.status === 'completed') {
    return {
      ok: false,
      error: {
        code: 'validation_failed',
        issues: [{ code: 'submission_status_invalid', path: 'status' }],
      },
    }
  }

  const survey = findSurvey(read.surveys, existing.survey_id)
  if (survey === null) {
    return { ok: false, error: { code: 'missing_survey' } }
  }

  const mergedAnswers = mergeAnswers(existing.answers, answers)
  const stepIssues = validateSubmissionStep(survey, activeStepOrder, mergedAnswers)
  const issues = [...stepIssues]
  const answerOrders = new Set(mergedAnswers.map((answer) => answer.question_order))
  survey.survey.steps.forEach((step) => {
    step.questions.forEach((question) => {
      if (
        !answerOrders.has(question.question_order) &&
        (question.is_required ||
          ((isChoiceQuestionType(question.question_type) ||
            isEntityQuestionType(question.question_type)) &&
            question.min_selections > 0))
      ) {
        issues.push({
          code:
            (isChoiceQuestionType(question.question_type) ||
              isEntityQuestionType(question.question_type)) &&
            question.min_selections > 0
              ? 'selection_count_invalid'
              : 'answer_required',
          path: `answers.${question.question_order}`,
        })
      }
      const answer = mergedAnswers.find(
        (item) => item.question_order === question.question_order,
      )
      if (answer !== undefined) {
        issues.push(...validateSubmissionAnswer(survey, answer))
      }
    })
  })

  const uniqueIssues = issues.filter(
    (issue, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.code === issue.code && candidate.path === issue.path,
      ) === index,
  )
  if (uniqueIssues.length > 0) {
    return {
      ok: false,
      error: { code: 'validation_failed', issues: uniqueIssues },
    }
  }

  const record: SurveySubmission = {
    ...existing,
    status: 'completed',
    active_step_order: activeStepOrder,
    answers: normalizeSubmissionAnswers(survey, mergedAnswers),
    updated_at: now.toISOString(),
  }
  const recordIssues = validateSubmissionRecord(survey, record)
  if (recordIssues.length > 0) {
    return { ok: false, error: { code: 'validation_failed', issues: recordIssues } }
  }

  const submissions = read.submissions.map((submission) =>
    submission.id === submissionId ? record : submission,
  )
  const writeError = writeCollection(submissions)
  if (writeError !== null) return { ok: false, error: writeError }
  return { ok: true, data: record }
}

export function deleteSubmission(
  submissionId: number,
): SubmissionStorageResult<SurveySubmission> {
  const read = readCollection()
  if (!read.ok) return read

  const removed =
    read.submissions.find((submission) => submission.id === submissionId) ??
    null
  if (removed === null) {
    return { ok: false, error: { code: 'not_found' } }
  }

  const submissions = read.submissions.filter(
    (submission) => submission.id !== submissionId,
  )
  const writeError = writeCollection(submissions)
  if (writeError !== null) return { ok: false, error: writeError }
  return { ok: true, data: removed }
}
