import { PageHeader } from '@kz-rush/site-ui'
import './styles.css'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import { useSurveyCreatePage } from './SurveyCreatePage.logic.ts'

export function SurveyCreatePage() {
  const page = useSurveyCreatePage()

  return (
    <div className="survey-create-page">
      <PageHeader
        title={page.title}
        description={page.description}
        actions={
          <RouteButtonLink to="/" variant="outline">
            {page.cancelLabel}
          </RouteButtonLink>
        }
      />
      <SurveyForm submitLabel={page.submitLabel} onSubmit={page.handleSubmit} />
    </div>
  )
}
