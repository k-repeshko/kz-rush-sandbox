import type {
  MoveDirection,
  SurveyDraftQuestion,
  SurveyDraftStep,
} from '../../../utils/surveys/index.ts'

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
