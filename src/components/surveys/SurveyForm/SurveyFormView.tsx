import {
  ActionGroup,
  Alert,
  AlertDescription,
  AlertList,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  FormattedDateTime,
  Input,
  Select,
  Switch,
  Textarea,
} from '@kz-rush/site-ui'
import './SurveyForm.scss'
import { Wizard } from '../../wizard/Wizard/index.ts'
import type { WizardStepContent } from '../../wizard/Wizard/index.ts'
import { SurveyStepEditor } from '../SurveyStepEditor/index.ts'
import type { SurveyFormViewProps } from './types.ts'

export function SurveyFormView(props: SurveyFormViewProps) {
  const form = props
  const { cancelLabel, layout, onCancel, submitLabel } = props

  const detailsCard = (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2}>
          {form.detailsTitle}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="survey-form__fields">
          <FormField
            id="survey-type"
            label={form.typeLabel}
            description={form.surveyTypeDescription}
            error={form.surveyTypeError ?? undefined}
          >
            {(controlProps) => (
              <Select
                {...controlProps}
                invalid={form.surveyTypeError !== null}
                value={form.draft.type}
                disabled={form.isSurveyTypeLocked}
                onChange={
                  form.isSurveyTypeLocked ? undefined : form.handleTypeChange
                }
              >
                {form.surveyTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField
            id="survey-title"
            label={form.titleLabel}
            error={form.titleError ?? undefined}
          >
            {(controlProps) => (
              <Input
                {...controlProps}
                invalid={form.titleError !== null}
                value={form.draft.title}
                onChange={form.handleTitleChange}
              />
            )}
          </FormField>

          <FormField id="survey-description" label={form.descriptionLabel}>
            {(controlProps) => (
              <Textarea
                {...controlProps}
                rows={3}
                value={form.draft.description}
                onChange={form.handleDescriptionChange}
              />
            )}
          </FormField>

          <div className="survey-form__dates">
            <FormField
              id="survey-starts-at"
              label={form.startsAtLabel}
              description={
                form.startsAtPreview === null ? undefined : (
                  <>
                    {form.datePreviewLabel}{' '}
                    <FormattedDateTime
                      value={form.startsAtPreview}
                      format="LLL"
                      lang={form.language}
                    />
                  </>
                )
              }
              error={form.startsAtError ?? undefined}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  invalid={form.startsAtError !== null}
                  type="datetime-local"
                  step={60}
                  value={form.draft.starts_at}
                  onChange={form.handleStartsAtChange}
                />
              )}
            </FormField>

            <FormField
              id="survey-ends-at"
              label={form.endsAtLabel}
              description={
                form.endsAtPreview === null ? undefined : (
                  <>
                    {form.datePreviewLabel}{' '}
                    <FormattedDateTime
                      value={form.endsAtPreview}
                      format="LLL"
                      lang={form.language}
                    />
                  </>
                )
              }
              error={form.endsAtError ?? undefined}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  invalid={form.endsAtError !== null}
                  type="datetime-local"
                  step={60}
                  value={form.draft.ends_at}
                  onChange={form.handleEndsAtChange}
                />
              )}
            </FormField>
          </div>

          <FormField
            id="survey-widget"
            label={form.widgetLabel}
            description={form.widgetDescription}
          >
            {(controlProps) => (
              <Switch
                {...controlProps}
                checked={form.draft.is_widget_enabled}
                onCheckedChange={form.handleWidgetChange}
              />
            )}
          </FormField>
        </div>
      </CardContent>
    </Card>
  )

  const validationAlert =
    form.validationMessages.length > 0 ? (
      <Alert variant="destructive" className="survey-form__alert">
        <AlertTitle>{form.validationTitle}</AlertTitle>
        <AlertList messages={form.validationMessages} />
      </Alert>
    ) : null

  const storageErrorAlert =
    form.storageErrorMessage !== null ? (
      <Alert variant="destructive" className="survey-form__alert">
        <AlertTitle>{form.storageErrorTitle}</AlertTitle>
        <AlertDescription>{form.storageErrorMessage}</AlertDescription>
      </Alert>
    ) : null

  if (layout === 'wizard') {
    const wizardSteps: WizardStepContent[] = [
      { ...form.detailsWizardStep, content: detailsCard },
      ...form.draft.steps.map((step, index) => ({
        ...form.stepWizardSteps[index],
        content: (
          <SurveyStepEditor
            key={step.key}
            step={step}
            stepIndex={index}
            stepCount={form.draft.steps.length}
            errors={form.fieldErrors}
            onChange={(nextStep) => form.handleStepChange(index, nextStep)}
            onMove={(direction) => form.handleMoveStep(index, direction)}
            onRemove={() => form.handleRemoveStep(index)}
          />
        ),
      })),
    ]

    return (
      <form className="survey-form" onSubmit={form.handleSubmit} noValidate>
        {validationAlert}
        {storageErrorAlert}
        <Wizard
          steps={wizardSteps}
          activeStepId={form.activeStepId}
          onStepChange={form.handleWizardStepChange}
          onBeforeNext={form.handleWizardNext}
          onSave={form.handleWizardSave}
          leadingActions={
            (cancelLabel !== undefined && onCancel !== undefined) ||
            form.canAddStep ? (
              <>
                {cancelLabel !== undefined && onCancel !== undefined ? (
                  <Button type="button" variant="outline" onClick={onCancel}>
                    {cancelLabel}
                  </Button>
                ) : null}
                {form.canAddStep ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={form.handleAddStep}
                  >
                    {form.addStepLabel}
                  </Button>
                ) : null}
              </>
            ) : null
          }
        />
      </form>
    )
  }

  return (
    <form className="survey-form" onSubmit={form.handleSubmit} noValidate>
      {detailsCard}

      <section className="survey-form__steps" aria-labelledby="survey-steps-title">
        <div className="survey-form__steps-heading">
          <h2 id="survey-steps-title" className="survey-form__steps-title">
            {form.stepsSectionTitle}
          </h2>
          <p className="survey-form__section-description">
            {form.stepsSectionDescription}
          </p>
        </div>

        {form.draft.steps.length === 0 ? (
          <p className="survey-form__empty">{form.stepsEmptyLabel}</p>
        ) : (
          <div className="survey-form__step-list">
            {form.draft.steps.map((step, index) => (
              <SurveyStepEditor
                key={step.key}
                step={step}
                stepIndex={index}
                stepCount={form.draft.steps.length}
                errors={form.fieldErrors}
                onChange={(nextStep) => form.handleStepChange(index, nextStep)}
                onMove={(direction) => form.handleMoveStep(index, direction)}
                onRemove={() => form.handleRemoveStep(index)}
              />
            ))}
          </div>
        )}

        <ActionGroup>
          <Button type="button" variant="outline" onClick={form.handleAddStep}>
            {form.addStepLabel}
          </Button>
        </ActionGroup>
      </section>

      {validationAlert}

      {storageErrorAlert}

      <ActionGroup justify="end">
        <Button type="submit">{submitLabel}</Button>
      </ActionGroup>
    </form>
  )
}
