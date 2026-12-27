import type { ReactNode } from 'react'
import type { WizardStep } from '../WizardSteps/index.ts'

export type WizardStepContent = WizardStep & {
  content: ReactNode
}

export type WizardProps = {
  steps: readonly WizardStepContent[]
  activeStepId: string
  onStepChange: (stepId: string) => void
  onSave: () => void
}
