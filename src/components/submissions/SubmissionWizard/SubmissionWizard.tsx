import { SubmissionWizardView } from './SubmissionWizardView.tsx'
import { useSubmissionWizard } from './SubmissionWizard.logic.ts'
import type { SubmissionWizardProps } from './types.ts'

export function SubmissionWizard(props: SubmissionWizardProps) {
  const wizard = useSubmissionWizard(props)

  return (
    <SubmissionWizardView
      {...wizard}
      onStepChange={props.onStepChange}
      onBeforeNext={props.onBeforeNext}
      onSave={props.onSave}
      onCancel={props.onCancel}
      cancelLabel={props.cancelLabel}
    />
  )
}
