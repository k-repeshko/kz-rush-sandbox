import {
  ActionGroup,
  Button,
  Checkbox,
  FormField,
  Input,
  Select,
  Textarea,
} from '@kz-rush/site-ui'
import './styles.css'
import { SurveyOptionsEditor } from '../SurveyOptionsEditor/index.ts'
import { useSurveyQuestionEditor } from './SurveyQuestionEditor.logic.ts'
import type { SurveyQuestionEditorProps } from './types.ts'

export function SurveyQuestionEditor(props: SurveyQuestionEditorProps) {
  const editor = useSurveyQuestionEditor(props)
  const question = props.question
  const headingId = `survey-question-${question.key}-title`

  return (
    <section className="survey-question-editor" role="group" aria-labelledby={headingId}>
      <div className="survey-question-editor__header">
        <h5 id={headingId} className="survey-question-editor__title">
          {editor.title}
        </h5>
        <ActionGroup align="center">
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={editor.handleMoveUp}
            disabled={!editor.canMoveUp}
            aria-label={editor.moveUpLabel}
            title={editor.moveUpLabel}
          >
            <span aria-hidden="true">↑</span>
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={editor.handleMoveDown}
            disabled={!editor.canMoveDown}
            aria-label={editor.moveDownLabel}
            title={editor.moveDownLabel}
          >
            <span aria-hidden="true">↓</span>
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={editor.handleRemove}
            aria-label={editor.removeLabel}
            title={editor.removeLabel}
          >
            <span aria-hidden="true">✕</span>
          </Button>
        </ActionGroup>
      </div>

      <div className="survey-question-editor__fields">
        <FormField
          id={`survey-question-${question.key}-text`}
          label={editor.textLabel}
          error={editor.textError ?? undefined}
        >
          {(controlProps) => (
            <Textarea
              {...controlProps}
              invalid={editor.textError !== null}
              value={question.question_text}
              rows={2}
              onChange={editor.handleTextChange}
            />
          )}
        </FormField>

        <div className="survey-question-editor__row">
          <FormField
            id={`survey-question-${question.key}-type`}
            label={editor.typeLabel}
            error={editor.typeError ?? undefined}
          >
            {(controlProps) => (
              <Select
                {...controlProps}
                invalid={editor.typeError !== null}
                value={question.question_type}
                onChange={editor.handleTypeChange}
              >
                {editor.questionTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            )}
          </FormField>

          <FormField
            id={`survey-question-${question.key}-required`}
            label={editor.requiredLabel}
          >
            {(controlProps) => (
              <Checkbox
                {...controlProps}
                checked={question.is_required}
                onCheckedChange={editor.handleRequiredChange}
              />
            )}
          </FormField>
        </div>

        {editor.isText ? (
          <FormField
            id={`survey-question-${question.key}-placeholder`}
            label={editor.placeholderLabel}
            description={editor.placeholderHelp}
          >
            {(controlProps) => (
              <Input
                {...controlProps}
                value={question.settings?.placeholder ?? ''}
                onChange={editor.handlePlaceholderChange}
              />
            )}
          </FormField>
        ) : null}

        {editor.isSingleChoice ? (
          <p className="survey-question-editor__hint">{editor.singleChoiceHelp}</p>
        ) : null}

        {editor.hasSelectionRange ? (
          <div className="survey-question-editor__row">
            <FormField
              id={`survey-question-${question.key}-min`}
              label={editor.minLabel}
              description={editor.selectionRangeHelp}
              error={editor.minError ?? undefined}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  invalid={editor.minError !== null}
                  type="number"
                  min={0}
                  step={1}
                  value={question.min_selections}
                  onChange={editor.handleMinSelectionsChange}
                />
              )}
            </FormField>
            <FormField
              id={`survey-question-${question.key}-max`}
              label={editor.maxLabel}
              error={editor.maxError ?? undefined}
            >
              {(controlProps) => (
                <Input
                  {...controlProps}
                  invalid={editor.maxError !== null}
                  type="number"
                  min={0}
                  step={1}
                  value={question.max_selections ?? ''}
                  onChange={editor.handleMaxSelectionsChange}
                />
              )}
            </FormField>
          </div>
        ) : null}

        {editor.selectableType !== null ? (
          <SurveyOptionsEditor
            questionType={editor.selectableType}
            options={question.options}
            questionPath={props.path}
            errors={props.errors}
            onChange={editor.handleOptionsChange}
          />
        ) : null}
      </div>
    </section>
  )
}
