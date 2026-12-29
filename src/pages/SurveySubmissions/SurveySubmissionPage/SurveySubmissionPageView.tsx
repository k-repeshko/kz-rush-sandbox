import { UnsavedChangesDialog } from '../../../components/surveys/UnsavedChangesDialog/index.ts'
import { PageLayout } from '../../../components/layout/PageLayout/index.ts'
import { SurveySubmissionPageStateView } from './SurveySubmissionPageStateView.tsx'
import type { SurveySubmissionPageViewProps } from './types.ts'

export function SurveySubmissionPageView(page: SurveySubmissionPageViewProps) {
  return (
    <PageLayout>
      <SurveySubmissionPageStateView {...page} />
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
