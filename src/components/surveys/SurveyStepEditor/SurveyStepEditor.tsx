import { SurveyStepEditorView } from './SurveyStepEditorView.tsx'
import { useSurveyStepEditor } from './SurveyStepEditor.logic.ts'
import type { SurveyStepEditorProps } from './types.ts'

export function SurveyStepEditor(props: SurveyStepEditorProps) {
  const editor = useSurveyStepEditor(props)

  return <SurveyStepEditorView {...editor} step={props.step} errors={props.errors} />
}
