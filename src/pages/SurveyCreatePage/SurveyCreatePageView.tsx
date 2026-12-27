import { PageHeader } from '@kz-rush/site-ui'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { PageLayout } from '../../components/layout/PageLayout/index.ts'
import { SurveyForm } from '../../components/surveys/SurveyForm/index.ts'
import { UnsavedChangesDialog } from '../../components/surveys/UnsavedChangesDialog/index.ts'
import type { SurveyCreatePageViewProps } from './types.ts'

export function SurveyCreatePageView(page: SurveyCreatePageViewProps) {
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
        submitLabel={page.submitLabel}
        onSubmit={page.handleSubmit}
        onDirtyChange={page.handleDirtyChange}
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
