import { ConfirmDialog, PageHeader, Result } from '@kz-rush/site-ui'
import { useParams } from 'react-router-dom'
import './styles.css'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import { useSurveyEditPage } from './SurveyEditPage.logic.ts'

export function SurveyEditPage() {
  const { survey_id } = useParams()
  // A different survey ID remounts the page so it loads a fresh working copy.
  return <SurveyEditPageContent key={survey_id ?? ''} surveyId={survey_id} />
}

function SurveyEditPageContent({ surveyId }: { surveyId: string | undefined }) {
  const page = useSurveyEditPage(surveyId)

  if (page.problem !== null) {
    return (
      <div className="survey-edit-page">
        <PageBreadcrumbs items={page.breadcrumbs} />
        <Result
          status="error"
          title={page.problem.title}
          description={page.problem.description}
          actions={<RouteButtonLink to="/">{page.backLabel}</RouteButtonLink>}
        />
      </div>
    )
  }

  return (
    <div className="survey-edit-page">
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
        initialDraft={page.initialDraft}
        submitLabel={page.submitLabel}
        onSubmit={page.handleSubmit}
        onDirtyChange={page.handleDirtyChange}
      />
      {page.guardOpen ? (
        <ConfirmDialog
          open
          onOpenChange={page.handleGuardOpenChange}
          title={page.guardTitle}
          description={page.guardDescription}
          confirmLabel={page.guardConfirmLabel}
          cancelLabel={page.guardCancelLabel}
          confirmVariant="destructive"
          onConfirm={page.handleGuardConfirm}
        >
          {(triggerProps) => (
            // ConfirmDialog always renders a trigger. The router blocker opens
            // this dialog, so its trigger stays hidden and out of the tab order.
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              hidden
              {...triggerProps}
            />
          )}
        </ConfirmDialog>
      ) : null}
    </div>
  )
}
