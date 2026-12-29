import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  Select,
  Textarea,
} from '@kz-rush/site-ui'
import './SubmissionWizard.scss'
import { Wizard } from '../../wizard/Wizard/index.ts'
import type { WizardStepContent } from '../../wizard/Wizard/index.ts'
import type {
  SubmissionWizardQuestionView,
  SubmissionWizardViewProps,
} from './types.ts'

function renderQuestion(
  questionView: SubmissionWizardQuestionView,
  setAnswer: SubmissionWizardViewProps['setAnswer'],
) {
  const {
    question,
    fieldId,
    value,
    selectedValues,
    entityOptions,
    error,
    requiredLabel,
    selectionGuidance,
  } = questionView
  const label =
    requiredLabel === null ? (
      question.question_text
    ) : (
      <span>
        {question.question_text}{' '}
        <span className="submission-wizard__required">{requiredLabel}</span>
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
              setAnswer(question, event.currentTarget.value)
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
              setAnswer(question, event.currentTarget.value)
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
              setAnswer(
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
    return (
      <FormField
        id={fieldId}
        label={label}
        description={selectionGuidance ?? undefined}
        error={error}
      >
        {() => (
          <div className="submission-wizard__choices">
            {question.options.map((option) => (
              <Checkbox
                key={option.option_order}
                checked={selectedValues.includes(option.option_order)}
                onCheckedChange={(checked) =>
                  setAnswer(
                    question,
                    checked
                      ? [...selectedValues, option.option_order]
                      : selectedValues.filter(
                          (item) => item !== option.option_order,
                        ),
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

  return (
    <FormField
      id={fieldId}
      label={label}
      description={selectionGuidance ?? undefined}
      error={error}
    >
      {() => (
        <div className="submission-wizard__choices">
          {entityOptions.map((option) => (
            <Checkbox
              key={option.id}
              checked={selectedValues.includes(option.id)}
              onCheckedChange={(checked) =>
                setAnswer(
                  question,
                  checked
                    ? [...selectedValues, option.id]
                    : selectedValues.filter((item) => item !== option.id),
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

export function SubmissionWizardView(props: SubmissionWizardViewProps) {
  if (props.activeStepOrder === null) return null

  const wizardSteps: WizardStepContent[] = props.steps.map((step) => ({
    id: step.id,
    label: step.label,
    status: step.status,
    canSelect: step.canSelect,
    content: (
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2}>
            {step.label}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="submission-wizard__questions">
            {step.questions.map((question) => (
              <div key={question.question.question_order}>
                {renderQuestion(question, props.setAnswer)}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    ),
  }))

  return (
    <Wizard
      steps={wizardSteps}
      activeStepId={props.activeStepId}
      onStepChange={props.onStepChange}
      onBeforeNext={props.onBeforeNext}
      onSave={props.onSave}
      showStepNavigation={wizardSteps.length > 1}
      leadingActions={
        <Button type="button" variant="outline" onClick={props.onCancel}>
          {props.cancelLabel}
        </Button>
      }
    />
  )
}
