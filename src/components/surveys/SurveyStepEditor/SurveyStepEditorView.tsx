import {
  ActionGroup,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  FormField,
  Input,
} from '@kz-rush/site-ui'
import './SurveyStepEditor.scss'
import { SurveyQuestionEditor } from '../SurveyQuestionEditor/index.ts'
import type { SurveyStepEditorViewProps } from './types.ts'

export function SurveyStepEditorView(props: SurveyStepEditorViewProps) {
  const editor = props
  const step = props.step
  const headingId = `survey-step-${step.key}-heading`

  return (
    <Card className="survey-step-editor" role="group" aria-labelledby={headingId}>
      <CardHeader>
        <ActionGroup justify="between" align="center" wrap>
          <CardTitle
            id={headingId}
            role="heading"
            aria-level={3}
            className="survey-step-editor__title"
          >
            {editor.title}
          </CardTitle>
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
            {editor.requiresRemoveConfirmation ? (
              <ConfirmDialog
                title={editor.removeDialogTitle}
                description={editor.removeDialogDescription}
                confirmLabel={editor.removeDialogConfirmLabel}
                cancelLabel={editor.removeDialogCancelLabel}
                confirmVariant="destructive"
                onConfirm={editor.handleRemove}
              >
                {(triggerProps) => (
                  <Button
                    {...triggerProps}
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={editor.removeLabel}
                    title={editor.removeLabel}
                  >
                    <span aria-hidden="true">✕</span>
                  </Button>
                )}
              </ConfirmDialog>
            ) : (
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
            )}
          </ActionGroup>
        </ActionGroup>
      </CardHeader>

      <CardContent>
        <div className="survey-step-editor__content">
          <FormField
            id={`survey-step-${step.key}-title`}
            label={editor.titleLabel}
          >
            {(controlProps) => (
              <Input
                {...controlProps}
                placeholder={editor.titlePlaceholder}
                value={step.title}
                onChange={editor.handleTitleChange}
              />
            )}
          </FormField>

          <div className="survey-step-editor__questions">
            <h4 className="survey-step-editor__questions-title">
              {editor.questionsSectionTitle}
            </h4>
            {step.questions.length === 0 ? (
              <p className="survey-step-editor__empty">{editor.questionsEmpty}</p>
            ) : (
              <div className="survey-step-editor__question-list">
                {editor.questionEntries.map((entry) => (
                  <SurveyQuestionEditor
                    key={entry.question.key}
                    question={entry.question}
                    questionIndex={entry.index}
                    questionCount={step.questions.length}
                    path={entry.path}
                    errors={props.errors}
                    onChange={(question) =>
                      editor.handleQuestionChange(entry.index, question)
                    }
                    onMove={(direction) =>
                      editor.handleMoveQuestion(entry.index, direction)
                    }
                    onRemove={() => editor.handleRemoveQuestion(entry.index)}
                  />
                ))}
              </div>
            )}
          </div>

          <ActionGroup>
            <Button type="button" variant="outline" onClick={editor.handleAddQuestion}>
              {editor.addQuestionLabel}
            </Button>
          </ActionGroup>
        </div>
      </CardContent>
    </Card>
  )
}
