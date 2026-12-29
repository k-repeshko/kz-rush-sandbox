import { isEntityQuestionType } from '../../../logic/survey/index.ts'
import type { SubmissionAnswerValue } from '../../../logic/submission/index.ts'
import type { SubmissionWizardProps, SubmissionWizardStepView } from './types.ts'

function answerForOrder(
  props: SubmissionWizardProps,
  questionOrder: number,
): SubmissionAnswerValue {
  const answer = props.answers.find(
    (item) => item.question_order === questionOrder,
  )
  return answer === undefined ? props.answerValue(questionOrder) : answer.value
}

export function useSubmissionWizard(props: SubmissionWizardProps) {
  const steps: SubmissionWizardStepView[] = props.survey.survey.steps
    .slice()
    .sort((left, right) => left.step_order - right.step_order)
    .map((step) => {
      const id = `step-${step.step_order}`
      const wizardStep = props.wizardSteps.find((item) => item.id === id)

      return {
        id,
        label: step.title,
        status: wizardStep?.status ?? 'in-progress',
        canSelect: wizardStep?.canSelect ?? false,
        questions: step.questions
          .slice()
          .sort((left, right) => left.question_order - right.question_order)
          .map((question) => {
            const value = answerForOrder(props, question.question_order)
            return {
              question,
              fieldId: `submission-question-${question.question_order}`,
              value,
              selectedValues: Array.isArray(value) ? value : [],
              entityOptions: isEntityQuestionType(question.question_type)
                ? props.getEntityOptions(question.question_type)
                : [],
              error:
                props.questionValidationMessages[question.question_order],
              requiredLabel: props.requiredLabel(question),
              selectionGuidance: props.selectionGuidance(question),
            }
          }),
      }
    })

  return {
    steps,
    activeStepId: props.activeStepId,
    activeStepOrder: props.activeStepOrder,
    setAnswer: props.setAnswer,
  }
}
