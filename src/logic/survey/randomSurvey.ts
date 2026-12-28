import { getEntityOptions } from '../entity/index.ts'
import { formatLocalDateTimeInput } from './drafts.ts'
import { createDraftKey } from './serialization.ts'
import { SURVEY_TYPES, isEntityQuestionType } from './types.ts'
import type {
  EntityQuestionType,
  SurveyDraft,
  SurveyDraftOption,
  SurveyDraftQuestion,
  SurveyDraftStep,
} from './types.ts'

const DAY_IN_MS = 24 * 60 * 60 * 1000

export type RandomSurveyChoiceTemplate = {
  text: string
  options: readonly string[]
}

export type RandomSurveyTextTemplate = {
  text: string
  placeholder: string
}

export type RandomSurveyEntityTemplate = {
  text: string
}

export type RandomSurveyQuestionTemplates = {
  single_choice: readonly RandomSurveyChoiceTemplate[]
  multiple_choice: readonly RandomSurveyChoiceTemplate[]
  text_short: readonly RandomSurveyTextTemplate[]
  text_long: readonly RandomSurveyTextTemplate[]
  entity_player: readonly RandomSurveyEntityTemplate[]
  entity_map: readonly RandomSurveyEntityTemplate[]
}

export type RandomSurveyContent = {
  titles: readonly string[]
  descriptions: readonly string[]
  stepTitles: readonly string[]
  questions: RandomSurveyQuestionTemplates
}

export type RandomSurveyGeneratorOptions = {
  now?: Date
  random?: () => number
}

type RandomSurveyQuestionTemplate =
  | {
      questionType: 'single_choice' | 'multiple_choice'
      text: string
      options: readonly string[]
    }
  | { questionType: 'text_short' | 'text_long'; text: string; placeholder: string }
  | { questionType: EntityQuestionType; text: string }

function randomIndex(size: number, random: () => number): number {
  return Math.min(size - 1, Math.floor(random() * size))
}

function pickRandom<Item>(items: readonly Item[], random: () => number): Item {
  return items[randomIndex(items.length, random)]
}

/** Uses the supplied random source to pick either boundary of the 2–3 range. */
function randomCount(random: () => number): 2 | 3 {
  return random() < 0.5 ? 2 : 3
}

function createQuestionTemplatePalette(
  content: RandomSurveyContent,
): RandomSurveyQuestionTemplate[] {
  const questions = content.questions

  return [
    ...questions.single_choice.map((template) => ({
      questionType: 'single_choice' as const,
      text: template.text,
      options: template.options,
    })),
    ...questions.multiple_choice.map((template) => ({
      questionType: 'multiple_choice' as const,
      text: template.text,
      options: template.options,
    })),
    ...questions.text_short.map((template) => ({
      questionType: 'text_short' as const,
      text: template.text,
      placeholder: template.placeholder,
    })),
    ...questions.text_long.map((template) => ({
      questionType: 'text_long' as const,
      text: template.text,
      placeholder: template.placeholder,
    })),
    ...questions.entity_player.map((template) => ({
      questionType: 'entity_player' as const,
      text: template.text,
    })),
    ...questions.entity_map.map((template) => ({
      questionType: 'entity_map' as const,
      text: template.text,
    })),
  ]
}

/**
 * Draws templates without replacement, refilling the palette only after every
 * template has been used once.
 */
function createTemplatePicker(templates: readonly RandomSurveyQuestionTemplate[]) {
  let remaining: RandomSurveyQuestionTemplate[] = []

  return function takeTemplate(random: () => number): RandomSurveyQuestionTemplate {
    if (remaining.length === 0) remaining = [...templates]

    const index = randomIndex(remaining.length, random)
    const [template] = remaining.splice(index, 1)
    return template
  }
}

function createChoiceOptions(labels: readonly string[]): SurveyDraftOption[] {
  return labels.map((label) => ({
    key: createDraftKey(),
    label,
    entity_id: null,
  }))
}

function pickDistinct<Item>(
  items: readonly Item[],
  count: number,
  random: () => number,
): Item[] {
  const pool = [...items]
  const picked: Item[] = []

  while (picked.length < count && pool.length > 0) {
    const [item] = pool.splice(randomIndex(pool.length, random), 1)
    picked.push(item)
  }

  return picked
}

function createQuestion(
  template: RandomSurveyQuestionTemplate,
  isRequired: boolean,
  random: () => number,
): SurveyDraftQuestion {
  switch (template.questionType) {
    case 'single_choice':
      return {
        key: createDraftKey(),
        question_text: template.text,
        question_type: template.questionType,
        entity_answer_mode: null,
        is_required: isRequired,
        min_selections: 1,
        max_selections: 1,
        settings: null,
        options: createChoiceOptions(template.options),
      }
    case 'multiple_choice':
      return {
        key: createDraftKey(),
        question_text: template.text,
        question_type: template.questionType,
        entity_answer_mode: null,
        is_required: isRequired,
        min_selections: isRequired ? 1 : 0,
        max_selections: template.options.length,
        settings: null,
        options: createChoiceOptions(template.options),
      }
    case 'text_short':
    case 'text_long':
      return {
        key: createDraftKey(),
        question_text: template.text,
        question_type: template.questionType,
        entity_answer_mode: null,
        is_required: isRequired,
        min_selections: 0,
        max_selections: null,
        settings: { placeholder: template.placeholder },
        options: [],
      }
    case 'entity_player':
    case 'entity_map': {
      const entities = getEntityOptions(template.questionType)
      const optionCount = Math.min(randomCount(random), entities.length)
      const options = pickDistinct(entities, optionCount, random).map((entity) => ({
        key: createDraftKey(),
        label: null,
        entity_id: entity.id,
      }))

      return {
        key: createDraftKey(),
        question_text: template.text,
        question_type: template.questionType,
        entity_answer_mode: 'fixed',
        is_required: isRequired,
        min_selections: isRequired ? 1 : 0,
        max_selections: options.length,
        settings: null,
        options,
      }
    }
  }
}

function withRequiredness(
  question: SurveyDraftQuestion,
  isRequired: boolean,
): SurveyDraftQuestion {
  const usesSelectionRange =
    question.question_type === 'multiple_choice' ||
    isEntityQuestionType(question.question_type)

  return {
    ...question,
    is_required: isRequired,
    min_selections: usesSelectionRange ? (isRequired ? 1 : 0) : question.min_selections,
  }
}

/**
 * Keeps the raw requiredness flips, but makes sure a survey never consists of
 * required questions only or optional questions only.
 */
function ensureRequirednessMix(steps: SurveyDraftStep[]): SurveyDraftStep[] {
  const questions = steps.flatMap((step) => step.questions)
  if (questions.length === 0) return steps

  const requiredCount = questions.filter((question) => question.is_required).length
  if (requiredCount > 0 && requiredCount < questions.length) return steps

  const makeFirstRequired = requiredCount === 0
  const [firstStep, ...otherSteps] = steps
  const [firstQuestion, ...otherQuestions] = firstStep.questions

  return [
    {
      ...firstStep,
      questions: [
        withRequiredness(firstQuestion, makeFirstRequired),
        ...otherQuestions,
      ],
    },
    ...otherSteps,
  ]
}

/**
 * Builds a complete, valid, unsaved survey draft from localized content.
 * `now` and `random` are injectable so count boundaries can be forced.
 */
export function createRandomSurveyDraft(
  content: RandomSurveyContent,
  options: RandomSurveyGeneratorOptions = {},
): SurveyDraft {
  const { now = new Date(), random = Math.random } = options

  const type = pickRandom(SURVEY_TYPES, random)
  const isWidgetEnabled = random() < 0.5
  const title = pickRandom(content.titles, random)
  const description = pickRandom(content.descriptions, random)

  const stepCount = randomCount(random)
  const questionCounts = Array.from({ length: stepCount }, () => randomCount(random))
  const questionTotal = questionCounts.reduce((total, count) => total + count, 0)
  const requiredFlags = Array.from({ length: questionTotal }, () => random() < 0.5)

  const takeTemplate = createTemplatePicker(createQuestionTemplatePalette(content))
  let flagIndex = 0

  const steps = questionCounts.map((questionCount) => ({
    key: createDraftKey(),
    title: pickRandom(content.stepTitles, random),
    questions: Array.from({ length: questionCount }, () => {
      const template = takeTemplate(random)
      const isRequired = requiredFlags[flagIndex]
      flagIndex += 1
      return createQuestion(template, isRequired, random)
    }),
  }))

  return {
    type,
    title,
    description,
    is_widget_enabled: isWidgetEnabled,
    starts_at: formatLocalDateTimeInput(now),
    ends_at: formatLocalDateTimeInput(new Date(now.getTime() + 7 * DAY_IN_MS)),
    steps: ensureRequirednessMix(steps),
  }
}
