import { useI18n } from '../../../i18n/index.ts'
import { findActiveStepIndex } from '../WizardSteps/index.ts'
import type { WizardProps, WizardStepContent } from './types.ts'

export function useWizard({
  steps,
  activeStepId,
  onStepChange,
  onBeforeNext,
  onSave,
}: WizardProps) {
  const { t } = useI18n()
  const activeIndex = findActiveStepIndex(steps, activeStepId)
  const activeStep: WizardStepContent | null =
    activeIndex === -1 ? null : steps[activeIndex]
  const previousStep =
    activeIndex > 0 ? steps[activeIndex - 1] : null
  const nextStep =
    activeIndex !== -1 && activeIndex < steps.length - 1
      ? steps[activeIndex + 1]
      : null
  const stepMetadata = steps.map(({ id, label, status, canSelect }) => ({
    id,
    label,
    status,
    canSelect,
  }))

  function handleBack() {
    if (previousStep !== null) {
      onStepChange(previousStep.id)
    }
  }

  function handleNext() {
    if (nextStep !== null) {
      if (onBeforeNext !== undefined && !onBeforeNext()) return
      onStepChange(nextStep.id)
    }
  }

  function handleSave() {
    onSave()
  }

  return {
    activeStep,
    previousStep,
    nextStep,
    stepMetadata,
    backLabel: t('wizard.back'),
    nextLabel: t('wizard.next'),
    saveLabel: t('wizard.save'),
    handleBack,
    handleNext,
    handleSave,
  }
}
