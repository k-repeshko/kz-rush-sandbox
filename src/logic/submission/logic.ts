import type { Survey } from '../survey/index.ts'
import type { SubmissionAnswerValue, SurveySubmissionAnswer } from './types.ts'
import {
  isSubmissionAnswerValueEmpty,
  normalizeSubmissionAnswerValue,
} from './validation.ts'

export function normalizeSubmissionAnswers(
  survey: Survey,
  answers: SurveySubmissionAnswer[],
): SurveySubmissionAnswer[] {
  const canonicalOrders: number[] = []
  survey.survey.steps.forEach((step) => {
    step.questions.forEach((question) => canonicalOrders.push(question.question_order))
  })

  const byOrder = new Map(
    answers.map((answer) => [answer.question_order, answer.value]),
  )

  return canonicalOrders.flatMap((questionOrder) => {
    if (!byOrder.has(questionOrder)) return []
    const question = survey.survey.steps
      .flatMap((step) => step.questions)
      .find((item) => item.question_order === questionOrder)
    if (question === undefined) return []
    const value: SubmissionAnswerValue =
      normalizeSubmissionAnswerValue(question, byOrder.get(questionOrder) as SubmissionAnswerValue)
    if (
      !question.is_required &&
      isSubmissionAnswerValueEmpty(question, value)
    ) {
      return []
    }
    return [{ question_order: questionOrder, value }]
  })
}
