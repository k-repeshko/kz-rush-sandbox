import { SurveyQuestionEditorView } from './SurveyQuestionEditorView.tsx'
import { useSurveyQuestionEditor } from './SurveyQuestionEditor.logic.ts'
import type { SurveyQuestionEditorProps } from './types.ts'

export function SurveyQuestionEditor(props: SurveyQuestionEditorProps) {
  const editor = useSurveyQuestionEditor(props)

  return (
    <SurveyQuestionEditorView
      {...editor}
      path={props.path}
      errors={props.errors}
    />
  )
}
