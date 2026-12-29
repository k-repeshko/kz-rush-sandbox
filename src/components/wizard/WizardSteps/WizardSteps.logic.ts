import type { MessageKey } from '../../../i18n/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import type {
  WizardStepStatus,
  WizardStepsProps,
  WizardStepView,
} from './types.ts'

const STATUS_MESSAGE_KEYS: Record<WizardStepStatus, MessageKey> = {
  'in-progress': 'wizard.status.inProgress',
  success: 'wizard.status.success',
  error: 'wizard.status.error',
}

export function findActiveStepIndex(
  steps: readonly { id: string }[],
  activeStepId: string,
): number {
  if (steps.length === 0) {
    return -1
  }

  const index = steps.findIndex((step) => step.id === activeStepId)

  return index === -1 ? 0 : index
}

export function useWizardSteps({
  steps,
  activeStepId,
  onStepSelect,
}: WizardStepsProps) {
  const { t } = useI18n()
  const activeIndex = findActiveStepIndex(steps, activeStepId)
  const items: WizardStepView[] = steps.map((step, index) => ({
    ...step,
    isActive: index === activeIndex,
    isDisabled: step.canSelect === false,
    statusLabel: t(STATUS_MESSAGE_KEYS[step.status]),
  }))

  function handleSelect(stepId: string) {
    const step = items.find((item) => item.id === stepId)
    if (step?.isDisabled !== false) return

    onStepSelect(stepId)
  }

  return {
    listLabel: t('wizard.stepsLabel'),
    items,
    handleSelect,
  }
}
