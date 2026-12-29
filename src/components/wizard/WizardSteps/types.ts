import type { useWizardSteps } from './WizardSteps.logic.ts'

export type WizardStepStatus = 'in-progress' | 'success' | 'error'

export type WizardStep = {
  id: string
  label: string
  status: WizardStepStatus
  canSelect?: boolean
}

export type WizardStepsProps = {
  steps: readonly WizardStep[]
  activeStepId: string
  onStepSelect: (stepId: string) => void
}

export type WizardStepView = WizardStep & {
  isActive: boolean
  isDisabled: boolean
  statusLabel: string
}

export type WizardStepsViewProps = ReturnType<typeof useWizardSteps>
