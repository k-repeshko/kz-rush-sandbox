import {
  Alert,
  AlertDescription,
  AlertList,
  AlertTitle,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Button,
  FormField,
  Input,
  PageHeader,
  Result,
  Select,
  Textarea,
} from '@kz-rush/site-ui'
import './SurveySubmissionPage.scss'
import { PageLayout } from '../../../components/layout/PageLayout/index.ts'
import { PageBreadcrumbs } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../../components/routing/RouteButtonLink/index.ts'
import { UnsavedChangesDialog } from '../../../components/surveys/UnsavedChangesDialog/index.ts'
import { Wizard } from '../../../components/wizard/Wizard/index.ts'
import type { WizardStepContent } from '../../../components/wizard/Wizard/index.ts'
import type { SurveyQuestion } from '../../../logic/survey/index.ts'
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

  const renderQuestion = (question: SurveyQuestion) => {
    const value = page.answerValue(question.question_order)
    const fieldId = `submission-question-${question.question_order}`
    const error = page.questionValidationMessages[question.question_order]
    const requiredLabel = page.requiredLabel(question)
    const selectionGuidance = page.selectionGuidance(question)
    const label = requiredLabel === null
      ? question.question_text
      : (
          <span>
            {question.question_text}
            {' '}
            <span className="survey-submission-page__required">
              {requiredLabel}
            </span>
          </span>
        )
    if (question.question_type === 'text_short') {
      return (
        <FormField id={fieldId} label={label} error={error}>
          {(controlProps) => (
            <Input
              {...controlProps}
              invalid={error !== undefined}
              value={typeof value === 'string' ? value : ''}
              placeholder={question.settings?.placeholder ?? undefined}
              onChange={(event) =>
                page.setAnswer(question, event.currentTarget.value)
              }
            />
          )}
        </FormField>
      )
    }
    if (question.question_type === 'text_long') {
      return (
        <FormField id={fieldId} label={label} error={error}>
          {(controlProps) => (
            <Textarea
              {...controlProps}
              invalid={error !== undefined}
              rows={5}
              value={typeof value === 'string' ? value : ''}
              placeholder={question.settings?.placeholder ?? undefined}
              onChange={(event) =>
                page.setAnswer(question, event.currentTarget.value)
              }
            />
          )}
        </FormField>
      )
    }
    if (question.question_type === 'single_choice') {
      return (
        <FormField id={fieldId} label={label} error={error}>
          {(controlProps) => (
            <Select
              {...controlProps}
              invalid={error !== undefined}
              value={typeof value === 'number' ? String(value) : ''}
              onChange={(event) =>
                page.setAnswer(
                  question,
                  event.currentTarget.value === ''
                    ? null
                    : Number(event.currentTarget.value),
                )
              }
            >
              <option value="" />
              {question.options.map((option) => (
                <option key={option.option_order} value={option.option_order}>
                  {option.label ?? ''}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      )
    }
    if (question.question_type === 'multiple_choice') {
      const selected = Array.isArray(value) ? value : []
      return (
        <FormField
          id={fieldId}
          label={label}
          description={selectionGuidance ?? undefined}
          error={error}
        >
          {() => (
            <div className="survey-submission-page__choices">
              {question.options.map((option) => (
                <Checkbox
                  key={option.option_order}
                  checked={selected.includes(option.option_order)}
                  onCheckedChange={(checked) =>
                    page.setAnswer(
                      question,
                      checked
                        ? [...selected, option.option_order]
                        : selected.filter((item) => item !== option.option_order),
                    )
                  }
                >
                  {option.label ?? ''}
                </Checkbox>
              ))}
            </div>
          )}
        </FormField>
      )
    }
    const selected = Array.isArray(value) ? value : []
    const options = page.getEntityOptions(question.question_type)
    return (
      <FormField
        id={fieldId}
        label={label}
        description={selectionGuidance ?? undefined}
        error={error}
      >
        {() => (
          <div className="survey-submission-page__choices">
            {options.map((option) => (
              <Checkbox
                key={option.id}
                checked={selected.includes(option.id)}
                onCheckedChange={(checked) =>
                  page.setAnswer(
                    question,
                    checked
                      ? [...selected, option.id]
                      : selected.filter((item) => item !== option.id),
                  )
                }
              >
                {option.label}
              </Checkbox>
            ))}
          </div>
        )}
      </FormField>
    )
  }

  const wizardSteps: WizardStepContent[] =
    page.survey?.survey.steps
      .slice()
      .sort((left, right) => left.step_order - right.step_order)
      .map((step) => ({
        id: `step-${step.step_order}`,
        label: step.title,
        status:
          page.wizardSteps.find((item) => item.id === `step-${step.step_order}`)?.status ??
          'in-progress',
        canSelect:
          page.wizardSteps.find((item) => item.id === `step-${step.step_order}`)
            ?.canSelect ?? false,
        content: (
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2}>
                {step.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="survey-submission-page__questions">
                {step.questions
                  .slice()
                  .sort((left, right) => left.question_order - right.question_order)
                  .map((question) => (
                    <div key={question.question_order}>
                      {renderQuestion(question)}
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        ),
      })) ?? []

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
        <Wizard
          steps={wizardSteps}
          activeStepId={page.activeStepId}
          onStepChange={page.handleStepChange}
          onBeforeNext={page.handleBeforeNext}
          onSave={page.handleSave}
          showStepNavigation={wizardSteps.length > 1}
          leadingActions={
            <Button
              type="button"
              variant="outline"
              onClick={page.handleCancel}
            >
              {page.cancelLabel}
            </Button>
          }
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
