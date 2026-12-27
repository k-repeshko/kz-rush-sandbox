import { SurveysPageView } from './SurveysPageView.tsx'
import { useSurveysPage } from './SurveysPage.logic.ts'

export function SurveysPage() {
  const page = useSurveysPage()

  return <SurveysPageView {...page} />
}
