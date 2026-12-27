export type WizardStepStatus = 'in-progress' | 'success' | 'error'

export type WizardStep = {
  id: string
  label: string
  status: WizardStepStatus
}

export type WizardStepsProps = {
  steps: readonly WizardStep[]
  activeStepId: string
  onStepSelect: (stepId: string) => void
}

export type WizardStepView = WizardStep & {
  isActive: boolean
  statusLabel: string
}
