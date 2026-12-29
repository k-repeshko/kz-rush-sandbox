import {
  Alert,
  AlertDescription,
  AlertList,
  AlertTitle,
  PageHeader,
  Result,
} from '@kz-rush/site-ui'
import './SurveySubmissionPage.scss'
import { PageLayout } from '../../../components/layout/PageLayout/index.ts'
import { PageBreadcrumbs } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../../components/routing/RouteButtonLink/index.ts'
import { SubmissionWizard } from '../../../components/submissions/SubmissionWizard/index.ts'
import { UnsavedChangesDialog } from '../../../components/surveys/UnsavedChangesDialog/index.ts'
import type { SurveySubmissionPageViewProps } from './types.ts'

export function SurveySubmissionPageView(page: SurveySubmissionPageViewProps) {
  if (
    page.state.status === 'invalid-id' ||
    page.state.status === 'not-found' ||
    page.state.status === 'error'
  ) {
    const isInvalid = page.state.status === 'invalid-id'
    const isNotFound = page.state.status === 'not-found'
    const title = isInvalid
      ? page.invalidIdTitle
      : isNotFound
        ? page.notFoundTitle
        : page.loadErrorTitle
    const description = isInvalid
      ? page.invalidIdDescription
      : isNotFound
        ? page.notFoundDescription
        : page.loadErrorDescription ?? page.notFoundDescription
    return (
      <PageLayout>
        <PageBreadcrumbs items={page.breadcrumbs} />
        <Result
          status="error"
          title={title}
          description={description}
          actions={<RouteButtonLink to="/">{page.backToSurveysLabel}</RouteButtonLink>}
        />
      </PageLayout>
    )
  }

  if (page.state.status === 'completed') {
    return (
      <PageLayout>
        <PageBreadcrumbs items={page.breadcrumbs} />
        <Result
          status="success"
          title={page.completedTitle}
          description={page.state.submission.player_name}
          actions={
            <RouteButtonLink to={`/surveys/${page.state.survey.id}/submissions`}>
              {page.backToSurveysLabel}
            </RouteButtonLink>
          }
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader
        title={page.pageTitle}
        breadcrumbs={<PageBreadcrumbs items={page.breadcrumbs} />}
      />
      {page.validationMessages.length > 0 ? (
        <Alert variant="destructive" className="survey-submission-page__alert">
          <AlertTitle>{page.validationTitle}</AlertTitle>
          <AlertList messages={page.validationMessages} />
        </Alert>
      ) : null}
      {page.storageError !== null ? (
        <Alert variant="destructive" className="survey-submission-page__alert">
          <AlertTitle>{page.storageErrorTitle}</AlertTitle>
          <AlertDescription>{page.storageError}</AlertDescription>
        </Alert>
      ) : null}
      {page.survey && page.activeStepOrder !== null ? (
        <SubmissionWizard
          survey={page.survey}
          activeStepOrder={page.activeStepOrder}
          answers={page.answers}
          wizardSteps={page.wizardSteps}
          activeStepId={page.activeStepId}
          answerValue={page.answerValue}
          setAnswer={page.setAnswer}
          getEntityOptions={page.getEntityOptions}
          requiredLabel={page.requiredLabel}
          selectionGuidance={page.selectionGuidance}
          questionValidationMessages={page.questionValidationMessages}
          onStepChange={page.handleStepChange}
          onBeforeNext={page.handleBeforeNext}
          onSave={page.handleSave}
          onCancel={page.handleCancel}
          cancelLabel={page.cancelLabel}
        />
      ) : null}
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
