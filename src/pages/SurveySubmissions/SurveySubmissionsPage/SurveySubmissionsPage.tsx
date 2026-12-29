import { SurveySubmissionsPageView } from './SurveySubmissionsPageView.tsx'
import { useSurveySubmissionsPage } from './SurveySubmissionsPage.logic.ts'
import { useParams } from 'react-router-dom'

export function SurveySubmissionsPage() {
  const { survey_id } = useParams()
  const page = useSurveySubmissionsPage(survey_id)
  return <SurveySubmissionsPageView {...page} />
}
