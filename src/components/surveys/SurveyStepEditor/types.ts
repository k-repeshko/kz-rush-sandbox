import type {
  MoveDirection,
  SurveyDraftQuestion,
  SurveyDraftStep,
} from '../../../logic/surveys/index.ts'
import type { useSurveyStepEditor } from './SurveyStepEditor.logic.ts'

export type SurveyStepEditorProps = {
  step: SurveyDraftStep
  stepIndex: number
  stepCount: number
  /** Localized field errors keyed by their root-relative validation path. */
  errors: Record<string, string>
  onChange: (step: SurveyDraftStep) => void
  onMove: (direction: MoveDirection) => void
  onRemove: () => void
}

export type SurveyQuestionEntry = {
  question: SurveyDraftQuestion
  index: number
  path: string
}

export type SurveyStepEditorViewProps = ReturnType<
  typeof useSurveyStepEditor
> &
  Pick<SurveyStepEditorProps, 'step' | 'errors'>
