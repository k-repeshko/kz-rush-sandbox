import { normalizeSurveyDraft, toUtcIsoString } from './serialization.ts'
import {
  isChoiceQuestionType,
  isEntityQuestionType,
  isQuestionType,
  isSurveyType,
  isTextQuestionType,
} from './types.ts'
import type { SurveyContent, SurveyDraft, SurveyQuestion } from './types.ts'

export const SURVEY_VALIDATION_CODES = [
  'survey_type_invalid',
  'title_required',
  'starts_at_invalid',
  'ends_at_invalid',
  'ends_at_not_after_starts_at',
  'steps_required',
  'questions_required',
  'question_text_required',
  'question_type_invalid',
  'single_choice_options_required',
  'options_required',
  'min_selections_invalid',
  'max_selections_invalid',
  'selection_range_invalid',
  'max_selections_exceeds_options',
  'required_min_selections',
  'option_label_required',
  'option_entity_required',
] as const

export type SurveyValidationCode = (typeof SURVEY_VALIDATION_CODES)[number]

export type SurveyValidationIssue = {
  code: SurveyValidationCode
  /** Root-relative field path, for example `steps[0].questions[1].question_text`. */
  path: string
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function validateOptionValues(
  question: SurveyQuestion,
  questionPath: string,
  issues: SurveyValidationIssue[],
): void {
  const isEntityQuestion = isEntityQuestionType(question.question_type)

  question.options.forEach((option, optionIndex) => {
    const optionPath = `${questionPath}.options[${optionIndex}]`

    if (isEntityQuestion) {
      if (!isInteger(option.entity_id) || option.entity_id < 1) {
        issues.push({ code: 'option_entity_required', path: `${optionPath}.entity_id` })
      }
      return
    }

    if (option.label === null || option.label.trim() === '') {
      issues.push({ code: 'option_label_required', path: `${optionPath}.label` })
    }
  })
}

function validateSelectableQuestion(
  question: SurveyQuestion,
  questionPath: string,
  issues: SurveyValidationIssue[],
): void {
  const optionCount = question.options.length
  const isEntityQuestion = isEntityQuestionType(question.question_type)

  if (optionCount === 0 && !isEntityQuestion) {
    issues.push({ code: 'options_required', path: `${questionPath}.options` })
  }

  const minValid = isInteger(question.min_selections) && question.min_selections >= 0
  const maxValue = question.max_selections
  const maxValid =
    maxValue === null || (isInteger(maxValue) && maxValue >= 0)

  if (!minValid) {
    issues.push({ code: 'min_selections_invalid', path: `${questionPath}.min_selections` })
  }
  if (!maxValid) {
    issues.push({ code: 'max_selections_invalid', path: `${questionPath}.max_selections` })
  }

  if (
    minValid &&
    maxValue !== null &&
    maxValid &&
    question.min_selections > maxValue
  ) {
    issues.push({ code: 'selection_range_invalid', path: `${questionPath}.max_selections` })
  }
  if (
    maxValue !== null &&
    maxValid &&
    maxValue > optionCount &&
    (!isEntityQuestion || optionCount > 0)
  ) {
    issues.push({
      code: 'max_selections_exceeds_options',
      path: `${questionPath}.max_selections`,
    })
  }
  if (question.is_required && minValid && question.min_selections < 1) {
    issues.push({ code: 'required_min_selections', path: `${questionPath}.min_selections` })
  }

  validateOptionValues(question, questionPath, issues)
}

function validateQuestion(
  question: SurveyQuestion,
  questionPath: string,
): SurveyValidationIssue[] {
  const issues: SurveyValidationIssue[] = []

  if (question.question_text.trim() === '') {
    issues.push({ code: 'question_text_required', path: `${questionPath}.question_text` })
  }

  if (!isQuestionType(question.question_type)) {
    issues.push({ code: 'question_type_invalid', path: `${questionPath}.question_type` })
    return issues
  }

  if (isTextQuestionType(question.question_type)) {
    return issues
  }

  if (question.question_type === 'single_choice') {
    if (question.options.length < 2) {
      issues.push({
        code: 'single_choice_options_required',
        path: `${questionPath}.options`,
      })
    }
    validateOptionValues(question, questionPath, issues)
    return issues
  }

  if (
    isChoiceQuestionType(question.question_type) ||
    isEntityQuestionType(question.question_type)
  ) {
    validateSelectableQuestion(question, questionPath, issues)
  }

  return issues
}

function isValidDate(value: string): boolean {
  return toUtcIsoString(value) !== null
}

/**
 * Validates the canonical survey content. Type-specific fixed fields (single
 * choice limits, text limits, options removed for text) are expected to have
 * already been normalized.
 */
export function validateSurveyContent(content: SurveyContent): SurveyValidationIssue[] {
  const issues: SurveyValidationIssue[] = []

  if (!isSurveyType(content.type)) {
    issues.push({ code: 'survey_type_invalid', path: 'type' })
  }

  if (content.title.trim() === '') {
    issues.push({ code: 'title_required', path: 'title' })
  }

  const startsAtValid = isValidDate(content.starts_at)
  const endsAtValid = isValidDate(content.ends_at)

  if (!startsAtValid) {
    issues.push({ code: 'starts_at_invalid', path: 'starts_at' })
  }
  if (!endsAtValid) {
    issues.push({ code: 'ends_at_invalid', path: 'ends_at' })
  }
  if (
    startsAtValid &&
    endsAtValid &&
    Date.parse(content.ends_at) <= Date.parse(content.starts_at)
  ) {
    issues.push({ code: 'ends_at_not_after_starts_at', path: 'ends_at' })
  }

  const hasSteps = content.steps.length > 0
  if (!hasSteps) {
    issues.push({ code: 'steps_required', path: 'steps' })
  }

  content.steps.forEach((step, stepIndex) => {
    if (step.questions.length === 0) {
      issues.push({
        code: 'questions_required',
        path: `steps[${stepIndex}].questions`,
      })
    }

    step.questions.forEach((question, questionIndex) => {
      issues.push(
        ...validateQuestion(
          question,
          `steps[${stepIndex}].questions[${questionIndex}]`,
        ),
      )
    })
  })

  return issues
}

/**
 * Validates a working copy by checking its canonical serialized shape, so
 * fields that are cleared on save (for example options on a text question)
 * cannot cause a stale validation error.
 */
export function validateSurveyDraft(draft: SurveyDraft): SurveyValidationIssue[] {
  const issues = validateSurveyContent(normalizeSurveyDraft(draft))

  draft.steps.forEach((step, stepIndex) => {
    step.questions.forEach((question, questionIndex) => {
      if (
        isEntityQuestionType(question.question_type) &&
        question.entity_answer_mode === 'fixed' &&
        question.options.length === 0
      ) {
        const path = `steps[${stepIndex}].questions[${questionIndex}].options`
        if (!issues.some((issue) => issue.code === 'options_required' && issue.path === path)) {
          issues.push({ code: 'options_required', path })
        }
      }
    })
  })

  return issues
}
