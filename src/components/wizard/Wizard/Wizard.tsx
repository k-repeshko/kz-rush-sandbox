import { ActionGroup, Button } from '@kz-rush/site-ui'
import './styles.css'
import { WizardSteps } from '../WizardSteps/index.ts'
import { useWizard } from './Wizard.logic.ts'
import type { WizardProps } from './types.ts'

export function Wizard(props: WizardProps) {
  const wizard = useWizard(props)

  if (wizard.activeStep === null) {
    return null
  }

  return (
    <div className="wizard">
      <div className="wizard__steps">
        <WizardSteps
          steps={wizard.stepMetadata}
          activeStepId={props.activeStepId}
          onStepSelect={props.onStepChange}
        />
      </div>
      <div className="wizard__main">
        <section className="wizard__body" aria-label={wizard.activeStep.label}>
          {wizard.activeStep.content}
        </section>
        <ActionGroup justify="end" wrap className="wizard__actions">
          {wizard.previousStep !== null ? (
            <Button type="button" variant="outline" onClick={wizard.handleBack}>
              {wizard.backLabel}
            </Button>
          ) : null}
          {wizard.nextStep !== null ? (
            <Button type="button" onClick={wizard.handleNext}>
              {wizard.nextLabel}
            </Button>
          ) : (
            <Button type="button" onClick={wizard.handleSave}>
              {wizard.saveLabel}
            </Button>
          )}
        </ActionGroup>
      </div>
    </div>
  )
}
