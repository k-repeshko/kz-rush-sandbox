import type { useSurveySubmissionPage } from './SurveySubmissionPage.logic.ts'

export type SurveySubmissionPageViewProps =
  ReturnType<typeof useSurveySubmissionPage>

export type SurveySubmissionPageStateViewProps =
  SurveySubmissionPageViewProps
