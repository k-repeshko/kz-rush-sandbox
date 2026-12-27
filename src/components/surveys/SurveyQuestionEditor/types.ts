import type {
  MoveDirection,
  SurveyDraftQuestion,
} from '../../../utils/surveys/index.ts'

export type SurveyQuestionEditorProps = {
  question: SurveyDraftQuestion
  questionIndex: number
  questionCount: number
  /** Root-relative path of this question, for example `steps[0].questions[1]`. */
  path: string
  errors: Record<string, string>
  onChange: (question: SurveyDraftQuestion) => void
  onMove: (direction: MoveDirection) => void
  onRemove: () => void
}
