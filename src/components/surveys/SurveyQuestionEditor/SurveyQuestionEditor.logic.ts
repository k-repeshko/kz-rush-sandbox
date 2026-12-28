import type { ChangeEvent } from 'react'
import { useI18n } from '../../../i18n/index.ts'
import type { MessageKey } from '../../../i18n/index.ts'
import {
  QUESTION_TYPES,
  isEntityQuestionType,
  isQuestionType,
  isTextQuestionType,
  withEntityAnswerMode,
  withQuestionType,
} from '../../../logic/survey/index.ts'
import type {
  EntityAnswerMode,
  MoveDirection,
  QuestionType,
  SurveyDraftOption,
} from '../../../logic/survey/index.ts'
import type { SelectableQuestionType } from '../SurveyOptionsEditor/index.ts'
import type { SurveyQuestionEditorProps } from './types.ts'

const QUESTION_TYPE_LABEL_KEYS: Record<QuestionType, MessageKey> = {
  single_choice: 'surveys.editor.questionTypes.single_choice',
  multiple_choice: 'surveys.editor.questionTypes.multiple_choice',
  text_short: 'surveys.editor.questionTypes.text_short',
  text_long: 'surveys.editor.questionTypes.text_long',
  entity_player: 'surveys.editor.questionTypes.entity_player',
  entity_map: 'surveys.editor.questionTypes.entity_map',
}

export function useSurveyQuestionEditor({
  question,
  questionIndex,
  questionCount,
  path,
  errors,
  onChange,
  onMove,
  onRemove,
}: SurveyQuestionEditorProps) {
  const { t } = useI18n()
  const questionType = question.question_type
  const isText = isTextQuestionType(questionType)
  const isSingleChoice = questionType === 'single_choice'
  const isEntity = isEntityQuestionType(questionType)
  const entityAnswerMode: Exclude<EntityAnswerMode, null> =
    question.entity_answer_mode === 'search' ? 'search' : 'fixed'
  const hasSelectionRange = !isText && !isSingleChoice
  const selectableType: SelectableQuestionType | null = isText
    ? null
    : questionType

  const questionTypeOptions = QUESTION_TYPES.map((type) => ({
    value: type,
    label: t(QUESTION_TYPE_LABEL_KEYS[type]),
  }))

  function handleTextChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange({ ...question, question_text: event.target.value })
  }

  function handleTypeChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextType = event.target.value
    if (isQuestionType(nextType)) {
      onChange(withQuestionType(question, nextType))
    }
  }

  function handleEntityAnswerModeChange(event: ChangeEvent<HTMLSelectElement>) {
    const mode = event.target.value
    if (mode === 'fixed' || mode === 'search') {
      if (mode === entityAnswerMode) return
      onChange(withEntityAnswerMode(question, mode))
    }
  }

  function handleRequiredChange(isRequired: boolean) {
    onChange({ ...question, is_required: isRequired })
  }

  function handleMinSelectionsChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value
    onChange({
      ...question,
      min_selections: value === '' ? 0 : Number(value),
    })
  }

  function handleMaxSelectionsChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value
    onChange({
      ...question,
      max_selections: value === '' ? null : Number(value),
    })
  }

  function handlePlaceholderChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value
    onChange({
      ...question,
      settings: value === '' ? null : { ...(question.settings ?? {}), placeholder: value },
    })
  }

  function handleOptionsChange(options: SurveyDraftOption[]) {
    onChange({ ...question, options })
  }

  function handleMove(direction: MoveDirection) {
    onMove(direction)
  }

  return {
    title: t('surveys.editor.questions.title', { index: questionIndex + 1 }),
    textLabel: t('surveys.editor.questions.text'),
    typeLabel: t('surveys.editor.questions.type'),
    requiredLabel: t('surveys.editor.questions.required'),
    answerModeLabel: t('surveys.editor.questions.answerMode'),
    answerModeDescription: t('surveys.editor.questions.answerModeDescription'),
    answerModeFixed: t('surveys.editor.questions.answerModeFixed'),
    answerModeSearch: t('surveys.editor.questions.answerModeSearch'),
    minLabel: t('surveys.editor.questions.minSelections'),
    maxLabel: t('surveys.editor.questions.maxSelections'),
    selectionRangeHelp: t('surveys.editor.questions.selectionRangeHelp'),
    singleChoiceHelp: t('surveys.editor.questions.singleChoiceHelp'),
    placeholderLabel: t('surveys.editor.questions.placeholder'),
    placeholderHelp: t('surveys.editor.questions.placeholderHelp'),
    moveUpLabel: t('surveys.editor.questions.moveUp', { index: questionIndex + 1 }),
    moveDownLabel: t('surveys.editor.questions.moveDown', {
      index: questionIndex + 1,
    }),
    removeLabel: t('surveys.editor.questions.remove', { index: questionIndex + 1 }),
    textError: errors[`${path}.question_text`] ?? null,
    typeError: errors[`${path}.question_type`] ?? null,
    minError: errors[`${path}.min_selections`] ?? null,
    maxError: errors[`${path}.max_selections`] ?? null,
    question,
    questionTypeOptions,
    isText,
    isSingleChoice,
    isEntity,
    entityAnswerMode,
    hasSelectionRange,
    selectableType,
    canMoveUp: questionIndex > 0,
    canMoveDown: questionIndex < questionCount - 1,
    handleTextChange,
    handleTypeChange,
    handleRequiredChange,
    handleEntityAnswerModeChange,
    handleMinSelectionsChange,
    handleMaxSelectionsChange,
    handlePlaceholderChange,
    handleOptionsChange,
    handleMoveUp: () => handleMove(-1),
    handleMoveDown: () => handleMove(1),
    handleRemove: onRemove,
  }
}
