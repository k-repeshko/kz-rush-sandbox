import type { EntityOption } from '../../../logic/entity/index.ts'
import type {
  ChoiceQuestionType,
  EntityAnswerMode,
  EntityQuestionType,
  SurveyDraftOption,
} from '../../../logic/survey/index.ts'
import type { useSurveyOptionsEditor } from './SurveyOptionsEditor.logic.ts'

export type SelectableQuestionType = ChoiceQuestionType | EntityQuestionType

export type SurveyOptionsEditorProps = {
  questionType: SelectableQuestionType
  entityAnswerMode: EntityAnswerMode
  options: SurveyDraftOption[]
  /** Root-relative path of the owning question, for example `steps[0].questions[1]`. */
  questionPath: string
  errors: Record<string, string>
  onChange: (options: SurveyDraftOption[]) => void
}

export type SurveyOptionRow = {
  option: SurveyDraftOption
  index: number
  title: string
  labelError: string | null
  entityError: string | null
  entity: EntityOption | null
  moveUpLabel: string
  moveDownLabel: string
  removeLabel: string
  canMoveUp: boolean
  canMoveDown: boolean
}

export type SurveyOptionsEditorViewProps = ReturnType<
  typeof useSurveyOptionsEditor
>
