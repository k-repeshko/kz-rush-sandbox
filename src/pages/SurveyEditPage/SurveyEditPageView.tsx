import { ConfirmDialog, PageHeader, Result } from '@kz-rush/site-ui'
import './SurveyEditPage.scss'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import type { SurveyEditPageViewProps } from './types.ts'

export function SurveyEditPageView(page: SurveyEditPageViewProps) {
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
