import { PageHeader } from '@kz-rush/site-ui'
import './SurveyCreatePage.scss'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import type { SurveyCreatePageViewProps } from './types.ts'

export function SurveyCreatePageView(page: SurveyCreatePageViewProps) {
  return (
    <div className="survey-create-page">
      <PageHeader
        title={page.title}
        description={page.description}
        breadcrumbs={<PageBreadcrumbs items={page.breadcrumbs} />}
        actions={
          <RouteButtonLink to="/" variant="outline">
            {page.cancelLabel}
          </RouteButtonLink>
        }
      />
      <SurveyForm
        layout="wizard"
        submitLabel={page.submitLabel}
        onSubmit={page.handleSubmit}
      />
    </div>
  )
}
