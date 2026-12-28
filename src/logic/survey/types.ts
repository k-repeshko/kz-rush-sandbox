export const SURVEY_TYPES = ['poll', 'vote'] as const

export type SurveyType = (typeof SURVEY_TYPES)[number]

export const QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'text_short',
  'text_long',
  'entity_player',
  'entity_map',
] as const

export type QuestionType = (typeof QUESTION_TYPES)[number]

export type ChoiceQuestionType = 'single_choice' | 'multiple_choice'
export type EntityQuestionType = 'entity_player' | 'entity_map'
export type TextQuestionType = 'text_short' | 'text_long'
export type EntityAnswerMode = 'fixed' | 'search' | null

export type SurveyQuestionSettings = {
  placeholder?: string
}

export type SurveyOption = {
  label: string | null
  entity_id: number | null
  option_order: number
}

export type SurveyQuestion = {
  question_text: string
  question_type: QuestionType
  is_required: boolean
  min_selections: number
  max_selections: number | null
  question_order: number
  settings: SurveyQuestionSettings | null
  options: SurveyOption[]
}

export type SurveyStep = {
  title: string
  step_order: number
  questions: SurveyQuestion[]
}

/** The survey content saved inside `Survey.survey`. */
export type SurveyContent = {
  type: SurveyType
  title: string
  description: string
  is_widget_enabled: boolean
  starts_at: string
  ends_at: string
  steps: SurveyStep[]
}

/** The single persisted survey record. */
export type Survey = {
  id: number
  created_at: string
  updated_at: string
  survey: SurveyContent
}

/**
 * Unsaved editor values. Orders are derived from array positions when saving,
 * and the temporary `key` fields only exist to keep React inputs attached to
 * their row while it moves.
 */
export type SurveyDraftOption = {
  key: string
  label: string | null
  entity_id: number | null
}

export type SurveyDraftQuestion = {
  key: string
  question_text: string
  question_type: QuestionType
  entity_answer_mode: EntityAnswerMode
  is_required: boolean
  min_selections: number
  max_selections: number | null
  settings: SurveyQuestionSettings | null
  options: SurveyDraftOption[]
}

export type SurveyDraftStep = {
  key: string
  title: string
  questions: SurveyDraftQuestion[]
}

export type SurveyDraft = {
  type: SurveyType
  title: string
  description: string
  is_widget_enabled: boolean
  starts_at: string
  ends_at: string
  steps: SurveyDraftStep[]
}

export function isSurveyType(value: unknown): value is SurveyType {
  return typeof value === 'string' && (SURVEY_TYPES as readonly string[]).includes(value)
}

export function isQuestionType(value: unknown): value is QuestionType {
  return typeof value === 'string' && (QUESTION_TYPES as readonly string[]).includes(value)
}

export function isTextQuestionType(type: QuestionType): type is TextQuestionType {
  return type === 'text_short' || type === 'text_long'
}

export function isEntityQuestionType(type: QuestionType): type is EntityQuestionType {
  return type === 'entity_player' || type === 'entity_map'
}

export function isChoiceQuestionType(type: QuestionType): type is ChoiceQuestionType {
  return type === 'single_choice' || type === 'multiple_choice'
}
