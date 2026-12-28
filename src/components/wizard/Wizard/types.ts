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
  showStepNavigation?: boolean
  /** Optional guard run before Next opens the following step. */
  onBeforeNext?: () => boolean
  onSave: () => void
  /** Optional actions rendered at the leading side of the wizard action row. */
  leadingActions?: ReactNode
}

export type WizardViewProps = ReturnType<typeof useWizard> &
  Pick<
    WizardProps,
    'activeStepId' | 'onStepChange' | 'leadingActions' | 'showStepNavigation'
  >
