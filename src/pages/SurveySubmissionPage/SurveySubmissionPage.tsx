import { SurveySubmissionPageView } from './SurveySubmissionPageView.tsx'
import { useSurveySubmissionPage } from './SurveySubmissionPage.logic.ts'
import { useParams } from 'react-router-dom'

export function SurveySubmissionPage() {
  const { survey_id, submission_id } = useParams()
  const page = useSurveySubmissionPage(survey_id, submission_id)
  return <SurveySubmissionPageView {...page} />
}
