import type { ChangeEvent } from 'react'
import { useI18n } from '../../../i18n/index.ts'
import {
  createDefaultQuestion,
  moveItem,
} from '../../../utils/surveys/index.ts'
import type {
  MoveDirection,
  SurveyDraftQuestion,
  SurveyDraftStep,
} from '../../../utils/surveys/index.ts'

export interface SurveyStepEditorProps {
  step: SurveyDraftStep
  stepIndex: number
  stepCount: number
  /** Localized field errors keyed by their root-relative validation path. */
  errors: Record<string, string>
  onChange: (step: SurveyDraftStep) => void
  onMove: (direction: MoveDirection) => void
  onRemove: () => void
}

export interface SurveyQuestionEntry {
  question: SurveyDraftQuestion
  index: number
  path: string
}

export function useSurveyStepEditor({
  step,
  stepIndex,
  stepCount,
  onChange,
  onMove,
  onRemove,
}: SurveyStepEditorProps) {
  const { t } = useI18n()

  const questionEntries: SurveyQuestionEntry[] = step.questions.map(
    (question, index) => ({
      question,
      index,
      path: `steps[${stepIndex}].questions[${index}]`,
    }),
  )

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange({ ...step, title: event.target.value })
  }

  function handleAddQuestion() {
    onChange({
      ...step,
      questions: [...step.questions, createDefaultQuestion()],
    })
  }

  function handleQuestionChange(questionIndex: number, question: SurveyDraftQuestion) {
    onChange({
      ...step,
      questions: step.questions.map((current, index) =>
        index === questionIndex ? question : current,
      ),
    })
  }

  function handleRemoveQuestion(questionIndex: number) {
    onChange({
      ...step,
      questions: step.questions.filter((_, index) => index !== questionIndex),
    })
  }

  function handleMoveQuestion(questionIndex: number, direction: MoveDirection) {
    onChange({
      ...step,
      questions: moveItem(step.questions, questionIndex, direction),
    })
  }

  return {
    title: t('surveys.editor.steps.title', { index: stepIndex + 1 }),
    titleLabel: t('surveys.editor.steps.titleField'),
    titlePlaceholder: t('surveys.editor.steps.titlePlaceholder'),
    questionsSectionTitle: t('surveys.editor.questions.sectionTitle'),
    questionsEmpty: t('surveys.editor.steps.questionsEmpty'),
    addQuestionLabel: t('surveys.editor.questions.add'),
    moveUpLabel: t('surveys.editor.steps.moveUp', { index: stepIndex + 1 }),
    moveDownLabel: t('surveys.editor.steps.moveDown', { index: stepIndex + 1 }),
    removeLabel: t('surveys.editor.steps.remove', { index: stepIndex + 1 }),
    canMoveUp: stepIndex > 0,
    canMoveDown: stepIndex < stepCount - 1,
    questionEntries,
    handleTitleChange,
    handleAddQuestion,
    handleQuestionChange,
    handleRemoveQuestion,
    handleMoveQuestion,
    handleMoveUp: () => onMove(-1),
    handleMoveDown: () => onMove(1),
    handleRemove: onRemove,
  }
}
