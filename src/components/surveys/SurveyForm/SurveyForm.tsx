import { SurveyFormView } from './SurveyFormView.tsx'
import { useSurveyForm } from './SurveyForm.logic.ts'
import type { SurveyFormProps } from './types.ts'

export function SurveyForm({
  initialDraft,
  submitLabel,
  onSubmit,
  onDirtyChange,
  layout = 'stacked',
  lockSurveyType = false,
}: SurveyFormProps) {
  const form = useSurveyForm(
    initialDraft,
    onSubmit,
    onDirtyChange,
    lockSurveyType,
    layout,
  )

  return (
    <SurveyFormView
      {...form}
      submitLabel={submitLabel}
      layout={layout}
    />
  )
}
