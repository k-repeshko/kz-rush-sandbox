import { useParams } from 'react-router-dom'
import { SurveyEditPageView } from './SurveyEditPageView.tsx'
import { useSurveyEditPage } from './SurveyEditPage.logic.ts'

export function SurveyEditPage() {
  const { survey_id } = useParams()
  // A different survey ID remounts the page so it loads a fresh working copy.
  return <SurveyEditPageContent key={survey_id ?? ''} surveyId={survey_id} />
}

function SurveyEditPageContent({ surveyId }: { surveyId: string | undefined }) {
  const page = useSurveyEditPage(surveyId)

  return <SurveyEditPageView {...page} />
}
