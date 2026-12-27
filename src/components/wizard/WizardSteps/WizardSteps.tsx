import { WizardStepsView } from './WizardStepsView.tsx'
import { useWizardSteps } from './WizardSteps.logic.ts'
import type { WizardStepsProps } from './types.ts'

export function WizardSteps(props: WizardStepsProps) {
  const view = useWizardSteps(props)

  return <WizardStepsView {...view} />
}
