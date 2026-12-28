import { ActionGroup, Button } from '@kz-rush/site-ui'
import './Wizard.scss'
import { WizardSteps } from '../WizardSteps/index.ts'
import type { WizardViewProps } from './types.ts'

export function WizardView({
  activeStep,
  previousStep,
  nextStep,
  stepMetadata,
  backLabel,
  nextLabel,
  saveLabel,
  handleBack,
  handleNext,
  handleSave,
  activeStepId,
  onStepChange,
  leadingActions,
  showStepNavigation = true,
}: WizardViewProps) {
  if (activeStep === null) {
    return null
  }

  return (
    <div className={showStepNavigation ? 'wizard' : 'wizard wizard--without-steps'}>
      {showStepNavigation ? (
        <div className="wizard__steps">
          <WizardSteps
            steps={stepMetadata}
            activeStepId={activeStepId}
            onStepSelect={onStepChange}
          />
        </div>
      ) : null}
      <div className="wizard__main">
        <section className="wizard__body" aria-label={activeStep.label}>
          {activeStep.content}
        </section>
        <ActionGroup
          justify="between"
          align="center"
          wrap
          className="wizard__actions"
        >
          {leadingActions !== undefined && leadingActions !== null ? (
            <ActionGroup align="center" wrap>
              {leadingActions}
            </ActionGroup>
          ) : null}
          <ActionGroup
            justify="end"
            wrap
            className="wizard__actions-navigation"
          >
            {previousStep !== null ? (
              <Button type="button" variant="outline" onClick={handleBack}>
                {backLabel}
              </Button>
            ) : null}
            {nextStep !== null ? (
              <Button type="button" onClick={handleNext}>
                {nextLabel}
              </Button>
            ) : (
              <Button type="button" onClick={handleSave}>
                {saveLabel}
              </Button>
            )}
          </ActionGroup>
        </ActionGroup>
      </div>
    </div>
  )
}
