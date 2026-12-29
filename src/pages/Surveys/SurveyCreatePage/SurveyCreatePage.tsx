import { SurveyCreatePageView } from './SurveyCreatePageView.tsx'
import { useSurveyCreatePage } from './SurveyCreatePage.logic.ts'

export function SurveyCreatePage() {
  const page = useSurveyCreatePage()

  return <SurveyCreatePageView {...page} />
}
