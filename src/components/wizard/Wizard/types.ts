import type { ReactNode } from 'react'
import type { WizardStep } from '../WizardSteps/index.ts'
import type { useWizard } from './Wizard.logic.ts'

export type WizardStepContent = WizardStep & {
  content: ReactNode
}

export type WizardProps = {
  steps: readonly WizardStepContent[]
  activeStepId: string
  onStepChange: (stepId: string) => void
  onSave: () => void
}

export type WizardViewProps = ReturnType<typeof useWizard> &
  Pick<WizardProps, 'activeStepId' | 'onStepChange'>
