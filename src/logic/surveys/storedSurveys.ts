import { normalizeSurveyContent, toUtcIsoString } from './serialization.ts'
import { isQuestionType, isSurveyType } from './types.ts'
import { validateSurveyContent } from './validation.ts'
import type {
  Survey,
  SurveyContent,
  SurveyOption,
  SurveyQuestion,
  SurveyQuestionSettings,
  SurveyStep,
} from './types.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}

function readDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return toUtcIsoString(value)
}

function parseSettings(value: unknown): SurveyQuestionSettings | null | undefined {
  if (value === null) return null
  if (!isRecord(value)) return undefined

  const placeholder = value.placeholder
  if (placeholder !== undefined && typeof placeholder !== 'string') return undefined

  return placeholder === undefined ? {} : { placeholder }
}

function parseOption(value: unknown): SurveyOption | null {
  if (!isRecord(value)) return null

  const label = value.label
  const entityId = value.entity_id
  const optionOrder = readInteger(value.option_order)

  if (label !== null && typeof label !== 'string') return null
  if (
    entityId !== null &&
    !(typeof entityId === 'number' && Number.isInteger(entityId))
  ) {
    return null
  }
  if (optionOrder === null) return null

  return { label, entity_id: entityId, option_order: optionOrder }
}

function parseQuestion(value: unknown): SurveyQuestion | null {
  if (!isRecord(value)) return null

  const questionText = value.question_text
  const questionType = value.question_type
  const isRequired = value.is_required
  const minSelections = value.min_selections
  const maxSelections = value.max_selections
  const questionOrder = readInteger(value.question_order)
  const settings = parseSettings(value.settings)

  if (typeof questionText !== 'string') return null
  if (!isQuestionType(questionType)) return null
  if (typeof isRequired !== 'boolean') return null
  if (typeof minSelections !== 'number' || !Number.isFinite(minSelections)) return null
  if (
    maxSelections !== null &&
    (typeof maxSelections !== 'number' || !Number.isFinite(maxSelections))
  ) {
    return null
  }
  if (questionOrder === null || settings === undefined) return null
  if (!Array.isArray(value.options)) return null

  const options: SurveyOption[] = []
  for (const rawOption of value.options) {
    const option = parseOption(rawOption)
    if (option === null) return null
    options.push(option)
  }

  return {
    question_text: questionText,
    question_type: questionType,
    is_required: isRequired,
    min_selections: minSelections,
    max_selections: maxSelections,
    question_order: questionOrder,
    settings,
    options,
  }
}

function parseStep(value: unknown): SurveyStep | null {
  if (!isRecord(value)) return null
  if (typeof value.title !== 'string') return null
  if (!Array.isArray(value.questions)) return null

  const stepOrder = readInteger(value.step_order)
  if (stepOrder === null) return null

  const questions: SurveyQuestion[] = []
  for (const rawQuestion of value.questions) {
    const question = parseQuestion(rawQuestion)
    if (question === null) return null
    questions.push(question)
  }

  return { title: value.title, step_order: stepOrder, questions }
}

function parseSurveyContent(value: unknown): SurveyContent | null {
  if (!isRecord(value)) return null
  if (!isSurveyType(value.type)) return null
  if (typeof value.title !== 'string' || typeof value.description !== 'string') return null
  if (typeof value.is_widget_enabled !== 'boolean') return null
  if (!Array.isArray(value.steps)) return null

  const startsAt = readDate(value.starts_at)
  const endsAt = readDate(value.ends_at)
  if (startsAt === null || endsAt === null) return null

  const steps: SurveyStep[] = []
  for (const rawStep of value.steps) {
    const step = parseStep(rawStep)
    if (step === null) return null
    steps.push(step)
  }

  return {
    type: value.type,
    title: value.title,
    description: value.description,
    is_widget_enabled: value.is_widget_enabled,
    starts_at: startsAt,
    ends_at: endsAt,
    steps,
  }
}

function parseSurvey(value: unknown): Survey | null {
  if (!isRecord(value)) return null

  const id = readInteger(value.id)
  const createdAt = readDate(value.created_at)
  const updatedAt = readDate(value.updated_at)
  const content = parseSurveyContent(value.survey)

  if (id === null || id < 1) return null
  if (createdAt === null || updatedAt === null || content === null) return null

  return { id, created_at: createdAt, updated_at: updatedAt, survey: content }
}

function sortSurveyContent(content: SurveyContent): SurveyContent {
  return {
    ...content,
    steps: [...content.steps]
      .sort((left, right) => left.step_order - right.step_order)
      .map((step) => ({
        ...step,
        questions: [...step.questions]
          .sort((left, right) => left.question_order - right.question_order)
          .map((question) => ({
            ...question,
            options: [...question.options].sort(
              (left, right) => left.option_order - right.option_order,
            ),
          })),
      })),
  }
}

function canonicalizeSurvey(survey: Survey): Survey | null {
  const content = normalizeSurveyContent(sortSurveyContent(survey.survey))
  if (validateSurveyContent(content).length > 0) return null
  return { ...survey, survey: content }
}

/**
 * Parses and normalizes the stored survey collection. `null` input means no
 * value has been saved yet and yields an empty collection; returning `null`
 * means the stored value is malformed and must not be overwritten.
 *
 * Arrays are sorted by their saved order fields before the canonical content
 * is rebuilt from them.
 */
export function parseStoredSurveyCollection(raw: string | null): Survey[] | null {
  if (raw === null) return []

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }

  if (!Array.isArray(value)) return null

  const ids = new Set<number>()
  const surveys: Survey[] = []

  for (const item of value) {
    const survey = parseSurvey(item)
    if (survey === null || ids.has(survey.id)) return null

    const canonical = canonicalizeSurvey(survey)
    if (canonical === null) return null

    ids.add(survey.id)
    surveys.push(canonical)
  }

  return surveys
}
