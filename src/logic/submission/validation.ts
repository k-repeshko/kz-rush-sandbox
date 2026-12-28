import {
  isChoiceQuestionType,
  isEntityQuestionType,
  isTextQuestionType,
} from '../survey/index.ts'
import type { Survey, SurveyQuestion, SurveyStep } from '../survey/index.ts'
import type { SubmissionAnswerValue, SurveySubmissionAnswer } from './types.ts'

export const SUBMISSION_VALIDATION_CODES = [
  'submission_status_invalid',
  'survey_id_invalid',
  'player_id_invalid',
  'player_name_required',
  'active_step_invalid',
  'answer_order_invalid',
  'duplicate_answer',
  'answer_required',
  'text_answer_invalid',
  'choice_answer_invalid',
  'choice_option_invalid',
  'selection_count_invalid',
  'entity_answer_invalid',
  'entity_id_invalid',
  'missing_survey',
] as const

export type SubmissionValidationCode = (typeof SUBMISSION_VALIDATION_CODES)[number]

export type SubmissionValidationIssue = {
  code: SubmissionValidationCode
  path: string
}

function getEffectiveMinimumSelections(question: SurveyQuestion): number {
  return question.is_required
    ? Math.max(1, question.min_selections)
    : question.min_selections
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}

export function normalizeSubmissionAnswerValue(
  question: SurveyQuestion,
  value: SubmissionAnswerValue,
): SubmissionAnswerValue {
  if (isTextQuestionType(question.question_type)) {
    return typeof value === 'string' ? value.trim() : null
  }

  if (isChoiceQuestionType(question.question_type)) {
    if (question.question_type === 'single_choice') {
      return typeof value === 'number' && Number.isInteger(value) ? value : null
    }
    if (!Array.isArray(value)) return []
    const unique = new Set(value.filter((item) => Number.isInteger(item)))
    return [...unique].sort((left, right) => left - right)
  }

  if (isEntityQuestionType(question.question_type)) {
    if (!Array.isArray(value)) return []
    const unique = new Set(
      value.filter((item) => Number.isInteger(item) && item >= 1),
    )
    return [...unique].sort((left, right) => left - right)
  }

  return null
}

export function isSubmissionAnswerValueEmpty(
  question: SurveyQuestion,
  value: SubmissionAnswerValue,
): boolean {
  if (isTextQuestionType(question.question_type)) {
    return typeof value === 'string' && value.trim().length === 0
  }

  if (question.question_type === 'single_choice') {
    return value === null || value === ''
  }

  if (
    isChoiceQuestionType(question.question_type) ||
    isEntityQuestionType(question.question_type)
  ) {
    return Array.isArray(value) && value.length === 0
  }

  return false
}

function findQuestion(survey: Survey, questionOrder: number): SurveyQuestion | null {
  for (const step of survey.survey.steps) {
    const question = step.questions.find(
      (item) => item.question_order === questionOrder,
    )
    if (question !== undefined) return question
  }
  return null
}

export function validateSubmissionAnswer(
  survey: Survey,
  answer: SurveySubmissionAnswer,
): SubmissionValidationIssue[] {
  const issues: SubmissionValidationIssue[] = []
  const question = findQuestion(survey, answer.question_order)
  if (question === null) {
    issues.push({ code: 'answer_order_invalid', path: `answers.${answer.question_order}` })
    return issues
  }

  const path = `answers.${answer.question_order}`
  const value = normalizeSubmissionAnswerValue(question, answer.value)

  if (isTextQuestionType(question.question_type)) {
    if (typeof value !== 'string') {
      issues.push({ code: 'text_answer_invalid', path })
    } else if (value.length === 0 && question.is_required) {
      issues.push({
        code: 'answer_required',
        path,
      })
    }
    return issues
  }

  if (question.question_type === 'single_choice') {
    if (isSubmissionAnswerValueEmpty(question, answer.value)) {
      if (question.is_required) {
        issues.push({ code: 'answer_required', path })
      }
    } else if (
      typeof value !== 'number' ||
      !question.options.some((option) => option.option_order === value)
    ) {
      issues.push({ code: 'choice_option_invalid', path })
    }
    return issues
  }

  if (isChoiceQuestionType(question.question_type)) {
    if (!Array.isArray(value)) {
      issues.push({ code: 'choice_answer_invalid', path })
      return issues
    }
    if (value.some((item) => !question.options.some((option) => option.option_order === item))) {
      issues.push({ code: 'choice_option_invalid', path })
    }
    const count = value.length
    const minSelections = getEffectiveMinimumSelections(question)
    if (
      count < minSelections ||
      (question.max_selections !== null && count > question.max_selections)
    ) {
      issues.push({ code: 'selection_count_invalid', path })
    }
    return issues
  }

  if (isEntityQuestionType(question.question_type)) {
    if (!Array.isArray(value)) {
      issues.push({ code: 'entity_answer_invalid', path })
      return issues
    }
    if (value.some((item) => !isPositiveInteger(item))) {
      issues.push({ code: 'entity_id_invalid', path })
    }
    const count = value.length
    const minSelections = getEffectiveMinimumSelections(question)
    if (
      count < minSelections ||
      (question.max_selections !== null && count > question.max_selections)
    ) {
      issues.push({ code: 'selection_count_invalid', path })
    }
  }

  return issues
}

export function getStepQuestions(
  survey: Survey,
  stepOrder: number,
): SurveyStep | null {
  return survey.survey.steps.find((step) => step.step_order === stepOrder) ?? null
}

export function validateSubmissionAnswers(
  survey: Survey,
  answers: SurveySubmissionAnswer[],
): SubmissionValidationIssue[] {
  const issues: SubmissionValidationIssue[] = []
  const seenOrders = new Set<number>()

  answers.forEach((answer, index) => {
    if (!isPositiveInteger(answer.question_order)) {
      issues.push({ code: 'answer_order_invalid', path: `answers[${index}].question_order` })
      return
    }
    if (seenOrders.has(answer.question_order)) {
      issues.push({ code: 'duplicate_answer', path: `answers[${index}].question_order` })
    }
    seenOrders.add(answer.question_order)
    issues.push(...validateSubmissionAnswer(survey, answer))
  })

  return issues
}

export function validateSubmissionStep(
  survey: Survey,
  stepOrder: number,
  answers: SurveySubmissionAnswer[],
): SubmissionValidationIssue[] {
  const step = getStepQuestions(survey, stepOrder)
  if (step === null) {
    return [{ code: 'active_step_invalid', path: 'active_step_order' }]
  }

  const issues: SubmissionValidationIssue[] = []
  step.questions.forEach((question) => {
    const answer = answers.find((item) => item.question_order === question.question_order)
    if (answer === undefined) {
      const minSelections = getEffectiveMinimumSelections(question)
      if (
        (question.question_type === 'multiple_choice' ||
          isEntityQuestionType(question.question_type)) &&
        minSelections > 0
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
      return
    }
    issues.push(...validateSubmissionAnswer(survey, answer))
  })

  return issues.filter(
    (issue, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.code === issue.code && candidate.path === issue.path,
      ) === index,
  )
}

export function validateSubmissionRecord(
  survey: Survey,
  record: {
    survey_id: number
    player_id: number
    player_name: string
    status: string
    active_step_order: number
    answers: SurveySubmissionAnswer[]
  },
): SubmissionValidationIssue[] {
  const issues: SubmissionValidationIssue[] = []
  if (!isPositiveInteger(record.survey_id)) {
    issues.push({ code: 'survey_id_invalid', path: 'survey_id' })
  } else if (record.survey_id !== survey.id) {
    issues.push({ code: 'survey_id_invalid', path: 'survey_id' })
  }
  if (!isPositiveInteger(record.player_id)) {
    issues.push({ code: 'player_id_invalid', path: 'player_id' })
  }
  if (record.player_name.trim() === '') {
    issues.push({ code: 'player_name_required', path: 'player_name' })
  }
  if (record.status !== 'in_progress' && record.status !== 'completed') {
    issues.push({ code: 'submission_status_invalid', path: 'status' })
  }
  if (!isPositiveInteger(record.active_step_order)) {
    issues.push({ code: 'active_step_invalid', path: 'active_step_order' })
  } else if (
    !survey.survey.steps.some((step) => step.step_order === record.active_step_order)
  ) {
    issues.push({ code: 'active_step_invalid', path: 'active_step_order' })
  }

  issues.push(...validateSubmissionAnswers(survey, record.answers))
  return issues
}
