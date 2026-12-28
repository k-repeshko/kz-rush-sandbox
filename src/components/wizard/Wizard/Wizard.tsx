import { WizardView } from './WizardView.tsx'
import { useWizard } from './Wizard.logic.ts'
import type { WizardProps } from './types.ts'

export function Wizard(props: WizardProps) {
  const wizard = useWizard(props)

  return (
    <WizardView
      {...wizard}
      activeStepId={props.activeStepId}
      onStepChange={props.onStepChange}
      leadingActions={props.leadingActions}
      showStepNavigation={props.showStepNavigation}
    />
  )
}
