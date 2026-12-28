import { toUtcIsoString } from '../survey/index.ts'
import type { SubmissionStatus, SurveySubmission, SurveySubmissionAnswer } from './types.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readPositiveInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? value
    : null
}

function readDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return toUtcIsoString(value)
}

function parseAnswer(value: unknown): SurveySubmissionAnswer | null {
  if (!isRecord(value)) return null
  const questionOrder = readPositiveInteger(value.question_order)
  if (questionOrder === null) return null

  const answerValue = value.value
  if (
    answerValue !== null &&
    typeof answerValue !== 'string' &&
    typeof answerValue !== 'number' &&
    !Array.isArray(answerValue)
  ) {
    return null
  }
  if (
    Array.isArray(answerValue) &&
    !answerValue.every(
      (item) => typeof item === 'number' && Number.isInteger(item),
    )
  ) {
    return null
  }
  if (
    typeof answerValue === 'number' &&
    !Number.isInteger(answerValue)
  ) {
    return null
  }

  return { question_order: questionOrder, value: answerValue }
}

function parseSubmission(value: unknown): SurveySubmission | null {
  if (!isRecord(value)) return null

  const id = readPositiveInteger(value.id)
  const surveyId = readPositiveInteger(value.survey_id)
  const playerId = readPositiveInteger(value.player_id)
  const activeStepOrder = readPositiveInteger(value.active_step_order)
  const createdAt = readDate(value.created_at)
  const updatedAt = readDate(value.updated_at)
  if (
    id === null ||
    surveyId === null ||
    playerId === null ||
    typeof value.player_name !== 'string' ||
    value.player_name.trim() === '' ||
    (value.status !== 'in_progress' && value.status !== 'completed') ||
    activeStepOrder === null ||
    createdAt === null ||
    updatedAt === null ||
    !Array.isArray(value.answers)
  ) {
    return null
  }

  const answers: SurveySubmissionAnswer[] = []
  for (const rawAnswer of value.answers) {
    const answer = parseAnswer(rawAnswer)
    if (answer === null) return null
    answers.push(answer)
  }

  return {
    id,
    survey_id: surveyId,
    player_id: playerId,
    player_name: value.player_name.trim(),
    status: value.status as SubmissionStatus,
    active_step_order: activeStepOrder,
    answers,
    created_at: createdAt,
    updated_at: updatedAt,
  }
}

export function parseStoredSubmissionCollection(
  raw: string | null,
): SurveySubmission[] | null {
  if (raw === null) return []

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!Array.isArray(value)) return null

  const ids = new Set<number>()
  const submissions: SurveySubmission[] = []
  for (const item of value) {
    const submission = parseSubmission(item)
    if (submission === null || ids.has(submission.id)) return null

    const seenAnswers = new Set<number>()
    let previousOrder = 0
    for (const answer of submission.answers) {
      if (seenAnswers.has(answer.question_order) || answer.question_order <= previousOrder) {
        return null
      }
      seenAnswers.add(answer.question_order)
      previousOrder = answer.question_order
    }

    ids.add(submission.id)
    submissions.push(submission)
  }
  return submissions
}
