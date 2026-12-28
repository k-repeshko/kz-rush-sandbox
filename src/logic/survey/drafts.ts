import { isEntityQuestionType, isTextQuestionType } from './types.ts'
import type {
  EntityAnswerMode,
  QuestionType,
  SurveyDraft,
  SurveyDraftOption,
  SurveyDraftQuestion,
  SurveyDraftStep,
} from './types.ts'
import { createDraftKey } from './serialization.ts'

/** Direction used by the editor move-up/move-down controls. */
export type MoveDirection = -1 | 1

const DAY_IN_MS = 24 * 60 * 60 * 1000

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** Formats a Date for an HTML `datetime-local` input in the browser timezone. */
export function formatLocalDateTimeInput(date: Date): string {
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join('T')
}

/**
 * Converts a date-like value into the local `YYYY-MM-DDTHH:mm` shape required
 * by an HTML `datetime-local` input. Unparseable values are returned unchanged
 * so the caller can still surface the shared validation error.
 */
export function toLocalDateTimeInput(value: string): string {
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return value
  return formatLocalDateTimeInput(new Date(timestamp))
}

/** Replaces the local editable dates of a working copy without mutating it. */
export function toSurveyFormDraft(draft: SurveyDraft): SurveyDraft {
  return {
    ...draft,
    starts_at: toLocalDateTimeInput(draft.starts_at),
    ends_at: toLocalDateTimeInput(draft.ends_at),
    steps: draft.steps.map((step) => ({
      ...step,
      questions: step.questions.map((question) => ({
        ...question,
        entity_answer_mode: question.entity_answer_mode,
        settings: question.settings === null ? null : { ...question.settings },
        options: question.options.map((option) => ({ ...option })),
      })),
    })),
  }
}

export function createEmptyChoiceOption(): SurveyDraftOption {
  return { key: createDraftKey(), label: '', entity_id: null }
}

export function createEmptyEntityOption(): SurveyDraftOption {
  return { key: createDraftKey(), label: null, entity_id: null }
}

/** Options seeded for a freshly created or type-switched question. */
export function createDefaultOptions(questionType: QuestionType): SurveyDraftOption[] {
  if (questionType === 'single_choice' || questionType === 'multiple_choice') {
    return [createEmptyChoiceOption(), createEmptyChoiceOption()]
  }

  if (questionType === 'entity_player' || questionType === 'entity_map') {
    return [createEmptyEntityOption()]
  }

  return []
}

export function createDefaultQuestion(
  questionType: QuestionType = 'single_choice',
): SurveyDraftQuestion {
  const isSingleChoice = questionType === 'single_choice'
  const options = createDefaultOptions(questionType)
  const maxSelections = isTextQuestionType(questionType)
    ? null
    : isSingleChoice
      ? 1
      : options.length

  return {
    key: createDraftKey(),
    question_text: '',
    question_type: questionType,
    entity_answer_mode: isEntityQuestionType(questionType) ? 'fixed' : null,
    is_required: false,
    min_selections: isSingleChoice ? 1 : 0,
    max_selections: maxSelections,
    settings: null,
    options,
  }
}

export function createDefaultStep(): SurveyDraftStep {
  return {
    key: createDraftKey(),
    title: '',
    questions: [createDefaultQuestion()],
  }
}

/**
 * Builds the initial working copy for a new survey. It starts with one empty
 * step and question so the builder is ready to fill in.
 */
export function createEmptySurveyDraft(now: Date = new Date()): SurveyDraft {
  return {
    type: 'poll',
    title: '',
    description: '',
    is_widget_enabled: false,
    starts_at: formatLocalDateTimeInput(now),
    ends_at: formatLocalDateTimeInput(new Date(now.getTime() + 7 * DAY_IN_MS)),
    steps: [createDefaultStep()],
  }
}

/**
 * Applies a question type change and drops everything specific to the old
 * type. Universal fields (text and required flag) are kept.
 */
export function withQuestionType(
  question: SurveyDraftQuestion,
  questionType: QuestionType,
): SurveyDraftQuestion {
  if (question.question_type === questionType) return question

  const defaults = createDefaultQuestion(questionType)

  return {
    ...question,
    question_type: questionType,
    entity_answer_mode: isEntityQuestionType(questionType) ? 'fixed' : null,
    min_selections: defaults.min_selections,
    max_selections: defaults.max_selections,
    settings: defaults.settings,
    options: defaults.options,
  }
}

export function withEntityAnswerMode(
  question: SurveyDraftQuestion,
  mode: Exclude<EntityAnswerMode, null>,
): SurveyDraftQuestion {
  if (!isEntityQuestionType(question.question_type)) {
    return { ...question, entity_answer_mode: null }
  }

  if (mode === 'search') {
    return { ...question, entity_answer_mode: 'search', options: [] }
  }

  return {
    ...question,
    entity_answer_mode: 'fixed',
    options: [createEmptyEntityOption()],
  }
}

/** Moves one list item in place, returning a new array. */
export function moveItem<T>(
  items: readonly T[],
  index: number,
  direction: MoveDirection,
): T[] {
  const target = index + direction
  const next = [...items]
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return next
  }

  const moved = next[index]
  next[index] = next[target]
  next[target] = moved
  return next
}
