import { SurveyOptionsEditorView } from './SurveyOptionsEditorView.tsx'
import { useSurveyOptionsEditor } from './SurveyOptionsEditor.logic.ts'
import type { SurveyOptionsEditorProps } from './types.ts'

export function SurveyOptionsEditor(props: SurveyOptionsEditorProps) {
  const editor = useSurveyOptionsEditor(props)

  return <SurveyOptionsEditorView {...editor} />
}
