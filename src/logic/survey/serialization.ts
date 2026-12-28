import {
  isEntityQuestionType,
  isTextQuestionType,
} from './types.ts'
import type {
  EntityAnswerMode,
  QuestionType,
  Survey,
  SurveyContent,
  SurveyDraft,
  SurveyOption,
  SurveyQuestion,
  SurveyQuestionSettings,
  SurveyStep,
} from './types.ts'

type NormalizableOption = {
  label: string | null
  entity_id: number | null
}

type NormalizableQuestion = {
  question_text: string
  question_type: QuestionType
  entity_answer_mode?: EntityAnswerMode
  is_required: boolean
  min_selections: number
  max_selections: number | null
  settings: SurveyQuestionSettings | null
  options: NormalizableOption[]
}

/**
 * Converts a date-like value into the UTC ISO representation used by storage.
 * Returns `null` when the value cannot be parsed as a date.
 */
export function toUtcIsoString(value: string): string | null {
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return null
  return new Date(timestamp).toISOString()
}

function normalizeQuestion(
  question: NormalizableQuestion,
  questionOrder: number,
): SurveyQuestion {
  const questionType = question.question_type
  const base = {
    question_text: question.question_text.trim(),
    question_type: questionType,
    is_required: question.is_required,
    question_order: questionOrder,
  }

  if (isTextQuestionType(questionType)) {
    const placeholder = question.settings?.placeholder?.trim()
    return {
      ...base,
      min_selections: 0,
      max_selections: null,
      settings: placeholder ? { placeholder } : null,
      options: [],
    }
  }

  if (questionType === 'single_choice') {
    return {
      ...base,
      min_selections: 1,
      max_selections: 1,
      settings: null,
      options: normalizeChoiceOptions(question.options),
    }
  }

  if (questionType === 'multiple_choice') {
    return {
      ...base,
      min_selections: question.min_selections,
      max_selections: question.max_selections,
      settings: null,
      options: normalizeChoiceOptions(question.options),
    }
  }

  if (isEntityQuestionType(questionType)) {
    const options =
      question.entity_answer_mode === 'search'
        ? []
        : question.options

    return {
      ...base,
      min_selections: question.min_selections,
      max_selections: question.max_selections,
      settings: null,
      options: options.map((option, optionIndex) => ({
        label: null,
        entity_id: option.entity_id,
        option_order: optionIndex + 1,
      })),
    }
  }

  // An unknown type can only arrive from untyped input. Keep it so validation
  // can report it, but do not carry type-specific payload from its old type.
  return {
    ...base,
    min_selections: question.min_selections,
    max_selections: question.max_selections,
    settings: null,
    options: [],
  }
}

function normalizeChoiceOptions(options: NormalizableOption[]): SurveyOption[] {
  return options.map((option, optionIndex) => ({
    label: option.label === null ? null : option.label.trim(),
    entity_id: null,
    option_order: optionIndex + 1,
  }))
}

function normalizeSteps(
  steps: Array<{
    title: string
    questions: NormalizableQuestion[]
  }>,
): SurveyStep[] {
  let nextQuestionOrder = 1
  return steps.map((step, stepIndex) => ({
    title: step.title.trim(),
    step_order: stepIndex + 1,
    questions: step.questions.map((question) => {
      const normalized = normalizeQuestion(question, nextQuestionOrder)
      nextQuestionOrder += 1
      return normalized
    }),
  }))
}

/**
 * Turns stored survey content into its canonical shape: trims text fields,
 * normalizes dates to UTC ISO strings, applies the fields fixed by a question's
 * type, and recalculates every order field from array positions.
 */
export function normalizeSurveyContent(content: SurveyContent): SurveyContent {
  return {
    type: content.type,
    title: content.title.trim(),
    description: content.description.trim(),
    is_widget_enabled: content.is_widget_enabled,
    starts_at: toUtcIsoString(content.starts_at) ?? content.starts_at,
    ends_at: toUtcIsoString(content.ends_at) ?? content.ends_at,
    steps: normalizeSteps(content.steps),
  }
}

/**
 * Serializes a working copy into the clean persisted survey content. The
 * caller must validate first: range rules for multiple-choice and entity
 * questions are intentionally not corrected here.
 */
export function normalizeSurveyDraft(draft: SurveyDraft): SurveyContent {
  return normalizeSurveyContent({
    type: draft.type,
    title: draft.title,
    description: draft.description,
    is_widget_enabled: draft.is_widget_enabled,
    starts_at: draft.starts_at,
    ends_at: draft.ends_at,
    steps: draft.steps.map((step) => ({
      title: step.title,
      step_order: 0,
      questions: step.questions.map((question) => ({
        question_text: question.question_text,
        question_type: question.question_type,
        entity_answer_mode: question.entity_answer_mode,
        is_required: question.is_required,
        min_selections: question.min_selections,
        max_selections: question.max_selections,
        question_order: 0,
        settings: question.settings,
        options: question.options.map((option) => ({
          label: option.label,
          entity_id: option.entity_id,
          option_order: 0,
        })),
      })),
    })),
  })
}

let draftKeyCounter = 0

/** Returns a session-local, ever-increasing key for an unsaved editor row. */
export function createDraftKey(): string {
  draftKeyCounter += 1
  return `draft-${draftKeyCounter}`
}

function copySettings(settings: SurveyQuestionSettings | null): SurveyQuestionSettings | null {
  return settings === null ? null : { ...settings }
}

/**
 * Builds a fresh working copy from a saved survey. Temporary keys are new for
 * every call; the saved survey is never mutated.
 */
export function surveyToDraft(survey: Survey): SurveyDraft {
  const content = survey.survey

  return {
    type: content.type,
    title: content.title,
    description: content.description,
    is_widget_enabled: content.is_widget_enabled,
    starts_at: content.starts_at,
    ends_at: content.ends_at,
    steps: content.steps.map((step) => ({
      key: createDraftKey(),
      title: step.title,
      questions: step.questions.map((question) => ({
        key: createDraftKey(),
        question_text: question.question_text,
        question_type: question.question_type,
        entity_answer_mode: isEntityQuestionType(question.question_type)
          ? question.options.length > 0
            ? 'fixed'
            : 'search'
          : null,
        is_required: question.is_required,
        min_selections: question.min_selections,
        max_selections: question.max_selections,
        settings: copySettings(question.settings),
        options: question.options.map((option) => ({
          key: createDraftKey(),
          label: option.label,
          entity_id: option.entity_id,
        })),
      })),
    })),
  }
}
