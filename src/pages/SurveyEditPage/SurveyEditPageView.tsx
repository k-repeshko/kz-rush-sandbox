import { PageHeader, Result } from '@kz-rush/site-ui'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { PageLayout } from '../../components/layout/PageLayout/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import { UnsavedChangesDialog } from '../../components/surveys/UnsavedChangesDialog/index.ts'
import type { SurveyEditPageViewProps } from './types.ts'

export function SurveyEditPageView(page: SurveyEditPageViewProps) {
  if (page.problem !== null) {
    return (
      <PageLayout>
        <PageBreadcrumbs items={page.breadcrumbs} />
        <Result
          status="error"
          title={page.problem.title}
          description={page.problem.description}
          actions={<RouteButtonLink to="/">{page.backLabel}</RouteButtonLink>}
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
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
        initialDraft={page.initialDraft}
        submitLabel={page.submitLabel}
        onSubmit={page.handleSubmit}
        onDirtyChange={page.handleDirtyChange}
        lockSurveyType
      />
      <UnsavedChangesDialog
        open={page.guardOpen}
        onOpenChange={page.handleGuardOpenChange}
        onConfirm={page.handleGuardConfirm}
        title={page.guardTitle}
        description={page.guardDescription}
        confirmLabel={page.guardConfirmLabel}
        cancelLabel={page.guardCancelLabel}
      />
    </PageLayout>
  )
}
