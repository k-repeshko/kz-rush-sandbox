import type { EntityOption } from '../../../logic/entity/index.ts'
import type { SubmissionAnswerValue, SurveySubmissionAnswer } from '../../../logic/submission/index.ts'
import type {
  EntityQuestionType,
  Survey,
  SurveyQuestion,
} from '../../../logic/survey/index.ts'
import type { WizardStep } from '../../wizard/WizardSteps/index.ts'
import type { useSubmissionWizard } from './SubmissionWizard.logic.ts'

export type SubmissionWizardProps = {
  survey: Survey
  activeStepOrder: number | null
  answers: readonly SurveySubmissionAnswer[]
  wizardSteps: readonly WizardStep[]
  activeStepId: string
  answerValue: (questionOrder: number) => SubmissionAnswerValue
  setAnswer: (question: SurveyQuestion, value: SubmissionAnswerValue) => void
  getEntityOptions: (type: EntityQuestionType) => readonly EntityOption[]
  requiredLabel: (question: SurveyQuestion) => string | null
  selectionGuidance: (question: SurveyQuestion) => string | null
  questionValidationMessages: Readonly<Record<number, string>>
  onStepChange: (stepId: string) => void
  onBeforeNext: () => boolean
  onSave: () => void
  onCancel: () => void
  cancelLabel: string
}

export type SubmissionWizardQuestionView = {
  question: SurveyQuestion
  fieldId: string
  value: SubmissionAnswerValue
  selectedValues: readonly number[]
  entityOptions: readonly EntityOption[]
  error: string | undefined
  requiredLabel: string | null
  selectionGuidance: string | null
}

export type SubmissionWizardStepView = WizardStep & {
  questions: SubmissionWizardQuestionView[]
}

export type SubmissionWizardViewProps =
  ReturnType<typeof useSubmissionWizard> & {
    onStepChange: (stepId: string) => void
    onBeforeNext: () => boolean
    onSave: () => void
    onCancel: () => void
    cancelLabel: string
  }
