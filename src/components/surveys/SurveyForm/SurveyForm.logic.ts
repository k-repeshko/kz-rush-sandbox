import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useI18n } from '../../../i18n/index.ts'
import type { MessageKey } from '../../../i18n/index.ts'
import type {
  SurveyStorageError,
  SurveyStorageErrorCode,
} from '../../../storage/surveys/index.ts'
import {
  SURVEY_TYPES,
  createDefaultStep,
  createEmptySurveyDraft,
  isSurveyType,
  moveItem,
  toSurveyFormDraft,
  toUtcIsoString,
  validateSurveyDraft,
} from '../../../logic/surveys/index.ts'
import type {
  MoveDirection,
  SurveyDraft,
  SurveyDraftStep,
  SurveyType,
  SurveyValidationCode,
  SurveyValidationIssue,
} from '../../../logic/surveys/index.ts'
import type { WizardStep } from '../../wizard/WizardSteps/index.ts'
import type { SurveyFormLayout, SurveyFormSubmitHandler } from './types.ts'

const SURVEY_TYPE_LABEL_KEYS: Record<SurveyType, MessageKey> = {
  poll: 'surveys.types.poll',
  vote: 'surveys.types.vote',
}

const VALIDATION_MESSAGE_KEYS: Record<SurveyValidationCode, MessageKey> = {
  survey_type_invalid: 'surveys.editor.validation.survey_type_invalid',
  title_required: 'surveys.editor.validation.title_required',
  starts_at_invalid: 'surveys.editor.validation.starts_at_invalid',
  ends_at_invalid: 'surveys.editor.validation.ends_at_invalid',
  ends_at_not_after_starts_at: 'surveys.editor.validation.ends_at_not_after_starts_at',
  steps_required: 'surveys.editor.validation.steps_required',
  questions_required: 'surveys.editor.validation.questions_required',
  question_text_required: 'surveys.editor.validation.question_text_required',
  question_type_invalid: 'surveys.editor.validation.question_type_invalid',
  single_choice_options_required:
    'surveys.editor.validation.single_choice_options_required',
  options_required: 'surveys.editor.validation.options_required',
  min_selections_invalid: 'surveys.editor.validation.min_selections_invalid',
  max_selections_invalid: 'surveys.editor.validation.max_selections_invalid',
  selection_range_invalid: 'surveys.editor.validation.selection_range_invalid',
  max_selections_exceeds_options:
    'surveys.editor.validation.max_selections_exceeds_options',
  required_min_selections: 'surveys.editor.validation.required_min_selections',
  option_label_required: 'surveys.editor.validation.option_label_required',
  option_entity_required: 'surveys.editor.validation.option_entity_required',
}

const STORAGE_ERROR_MESSAGE_KEYS: Record<SurveyStorageErrorCode, MessageKey> = {
  malformed_data: 'surveys.editor.error.malformed_data',
  storage_unavailable: 'surveys.editor.error.storage_unavailable',
  quota_exceeded: 'surveys.editor.error.quota_exceeded',
  write_failed: 'surveys.editor.error.write_failed',
  validation_failed: 'surveys.editor.error.validation_failed',
  not_found: 'surveys.editor.error.not_found',
}

export const SURVEY_DETAILS_STEP_ID = 'survey-details'

function mergeValidationIssues(
  draftIssues: SurveyValidationIssue[],
  submitIssues: SurveyValidationIssue[],
): SurveyValidationIssue[] {
  const seen = new Set<string>()
  const merged: SurveyValidationIssue[] = []

  for (const issue of [...draftIssues, ...submitIssues]) {
    const key = `${issue.code}|${issue.path}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(issue)
  }

  return merged
}

function issueBelongsToSurveyStep(path: string, stepIndex: number): boolean {
  return path.startsWith(`steps[${stepIndex}]`)
}

function issueBelongsToDetails(path: string, stepCount: number): boolean {
  for (let index = 0; index < stepCount; index += 1) {
    if (issueBelongsToSurveyStep(path, index)) return false
  }
  return true
}

function getIssueOwnerId(
  issue: SurveyValidationIssue,
  steps: readonly Pick<SurveyDraftStep, 'key'>[],
): string {
  const stepIndex = steps.findIndex((_, index) =>
    issueBelongsToSurveyStep(issue.path, index),
  )
  return stepIndex === -1 ? SURVEY_DETAILS_STEP_ID : steps[stepIndex].key
}

function wizardStepStatus(
  isValidated: boolean,
  hasIssues: boolean,
): WizardStep['status'] {
  if (!isValidated) return 'in-progress'
  return hasIssues ? 'error' : 'success'
}

export function findFirstInvalidWizardStepId(
  issues: readonly SurveyValidationIssue[],
  steps: readonly Pick<SurveyDraftStep, 'key'>[],
): string | null {
  if (issues.some((issue) => issueBelongsToDetails(issue.path, steps.length))) {
    return SURVEY_DETAILS_STEP_ID
  }

  const invalidStep = steps.find((_, index) =>
    issues.some((issue) => issueBelongsToSurveyStep(issue.path, index)),
  )

  return invalidStep === undefined ? null : invalidStep.key
}

function hasSameContent(left: SurveyDraft, right: SurveyDraft): boolean {
  // Drafts are plain JSON-shaped values, so serializing them is a simple
  // structural comparison. Updates keep the original property order.
  return JSON.stringify(left) === JSON.stringify(right)
}

export function useSurveyForm(
  initialDraft: SurveyDraft | undefined,
  onSubmit: SurveyFormSubmitHandler,
  onDirtyChange: ((isDirty: boolean) => void) | undefined,
  lockSurveyType = false,
  layout: SurveyFormLayout = 'stacked',
) {
  const { language, t } = useI18n()
  // The lock applies for the lifetime of the mounted form.
  const [isSurveyTypeLocked] = useState(lockSurveyType)
  const [baselineDraft] = useState<SurveyDraft>(() =>
    initialDraft === undefined ? createEmptySurveyDraft() : toSurveyFormDraft(initialDraft),
  )
  const [draft, setDraft] = useState<SurveyDraft>(baselineDraft)
  const [validatedStepIds, setValidatedStepIds] = useState<string[]>(() =>
    initialDraft === undefined
      ? []
      : [
          SURVEY_DETAILS_STEP_ID,
          ...baselineDraft.steps.map((step) => step.key),
        ],
  )
  const [submitError, setSubmitError] = useState<SurveyStorageError | null>(null)
  const [submitIssues, setSubmitIssues] = useState<SurveyValidationIssue[]>([])
  const [activeStepId, setActiveStepId] = useState<string>(SURVEY_DETAILS_STEP_ID)

  const draftIssues = validateSurveyDraft(draft)
  const issues = mergeValidationIssues(draftIssues, submitIssues)
  const shownIssues = issues.filter((issue) =>
    validatedStepIds.includes(getIssueOwnerId(issue, draft.steps)),
  )

  const fieldErrors: Record<string, string> = {}
  for (const issue of shownIssues) {
    const message = t(VALIDATION_MESSAGE_KEYS[issue.code])
    const existing = fieldErrors[issue.path]
    fieldErrors[issue.path] = existing === undefined ? message : `${existing} ${message}`
  }

  const validationMessages = [
    ...new Set(
      shownIssues.map((issue) => t(VALIDATION_MESSAGE_KEYS[issue.code])),
    ),
  ]

  const storageErrorMessage =
    submitError === null ? null : t(STORAGE_ERROR_MESSAGE_KEYS[submitError.code])

  const detailsWizardStep: WizardStep = {
    id: SURVEY_DETAILS_STEP_ID,
    label: t('surveys.editor.detailsTitle'),
    status: wizardStepStatus(
      validatedStepIds.includes(SURVEY_DETAILS_STEP_ID),
      issues.some(
        (issue) =>
          getIssueOwnerId(issue, draft.steps) === SURVEY_DETAILS_STEP_ID,
      ),
    ),
  }

  const stepWizardSteps: WizardStep[] = draft.steps.map((step, index) => {
    const title = step.title.trim()
    return {
      id: step.key,
      label:
        title === ''
          ? t('surveys.editor.steps.title', { index: index + 1 })
          : title,
      status: wizardStepStatus(
        validatedStepIds.includes(step.key),
        issues.some((issue) => getIssueOwnerId(issue, draft.steps) === step.key),
      ),
    }
  })

  const canAddStep =
    draft.steps.length === 0
      ? activeStepId === SURVEY_DETAILS_STEP_ID
      : activeStepId === draft.steps[draft.steps.length - 1].key

  const surveyTypeOptions = SURVEY_TYPES.map((type) => ({
    value: type,
    label: t(SURVEY_TYPE_LABEL_KEYS[type]),
  }))

  function updateDraft(updater: (current: SurveyDraft) => SurveyDraft) {
    const nextDraft = updater(draft)
    setDraft(nextDraft)
    setSubmitError(null)
    setSubmitIssues([])
    onDirtyChange?.(!hasSameContent(nextDraft, baselineDraft))
  }

  function handleTypeChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isSurveyTypeLocked) return
    const nextType = event.target.value
    if (!isSurveyType(nextType)) return
    updateDraft((current) => ({ ...current, type: nextType }))
  }

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>) {
    updateDraft((current) => ({ ...current, title: event.target.value }))
  }

  function handleDescriptionChange(event: ChangeEvent<HTMLTextAreaElement>) {
    updateDraft((current) => ({ ...current, description: event.target.value }))
  }

  function handleWidgetChange(isWidgetEnabled: boolean) {
    updateDraft((current) => ({ ...current, is_widget_enabled: isWidgetEnabled }))
  }

  function handleStartsAtChange(event: ChangeEvent<HTMLInputElement>) {
    updateDraft((current) => ({ ...current, starts_at: event.target.value }))
  }

  function handleEndsAtChange(event: ChangeEvent<HTMLInputElement>) {
    updateDraft((current) => ({ ...current, ends_at: event.target.value }))
  }

  function handleAddStep() {
    if (layout === 'wizard' && !canAddStep) return

    const newStep = createDefaultStep()

    if (layout === 'wizard') {
      const nextDraft = {
        ...draft,
        steps: [...draft.steps, newStep],
      }
      setDraft(nextDraft)
      onDirtyChange?.(!hasSameContent(nextDraft, baselineDraft))
      setValidatedStepIds((current) =>
        current.includes(activeStepId) ? current : [...current, activeStepId],
      )
      setActiveStepId(newStep.key)
      return
    }

    updateDraft((current) => ({
      ...current,
      steps: [...current.steps, newStep],
    }))
  }

  function handleStepChange(stepIndex: number, step: SurveyDraftStep) {
    updateDraft((current) => ({
      ...current,
      steps: current.steps.map((existing, index) =>
        index === stepIndex ? step : existing,
      ),
    }))
  }

  function handleRemoveStep(stepIndex: number) {
    const removedStep = draft.steps[stepIndex]
    if (removedStep === undefined) return

    const previousStep = stepIndex > 0 ? draft.steps[stepIndex - 1] : undefined

    updateDraft((current) => ({
      ...current,
      steps: current.steps.filter((_, index) => index !== stepIndex),
    }))
    setValidatedStepIds((current) =>
      current.filter((id) => id !== removedStep.key),
    )

    if (activeStepId === removedStep.key) {
      setActiveStepId(
        previousStep === undefined ? SURVEY_DETAILS_STEP_ID : previousStep.key,
      )
    }
  }

  function handleMoveStep(stepIndex: number, direction: MoveDirection) {
    updateDraft((current) => ({
      ...current,
      steps: moveItem(current.steps, stepIndex, direction),
    }))
  }

  function submitDraft() {
    setValidatedStepIds([
      SURVEY_DETAILS_STEP_ID,
      ...draft.steps.map((step) => step.key),
    ])

    const validationIssues = validateSurveyDraft(draft)
    if (validationIssues.length > 0) {
      setSubmitError(null)
      setSubmitIssues([])
      const firstInvalidStepId = findFirstInvalidWizardStepId(
        validationIssues,
        draft.steps,
      )
      if (firstInvalidStepId !== null) {
        setActiveStepId(firstInvalidStepId)
      }
      return
    }

    const result = onSubmit(draft)
    if (result.ok) {
      setValidatedStepIds([])
      setSubmitError(null)
      setSubmitIssues([])
      return
    }

    setSubmitError(result.error)
    const resultIssues = result.error.issues ?? []
    setSubmitIssues(resultIssues)
    const firstInvalidStepId = findFirstInvalidWizardStepId(
      resultIssues,
      draft.steps,
    )
    if (firstInvalidStepId !== null) {
      setActiveStepId(firstInvalidStepId)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submitDraft()
  }

  function handleWizardStepChange(stepId: string) {
    setActiveStepId(stepId)
  }

  function handleWizardNext(): boolean {
    const hasCurrentStepIssues = issues.some(
      (issue) => getIssueOwnerId(issue, draft.steps) === activeStepId,
    )
    setValidatedStepIds((current) =>
      current.includes(activeStepId) ? current : [...current, activeStepId],
    )
    return !hasCurrentStepIssues
  }

  function handleWizardSave() {
    submitDraft()
  }

  return {
    language,
    draft,
    activeStepId,
    canAddStep,
    detailsWizardStep,
    stepWizardSteps,
    fieldErrors,
    validationMessages,
    validationTitle: t('surveys.editor.validation.title'),
    storageErrorTitle: t('surveys.editor.error.title'),
    storageErrorMessage,
    detailsTitle: t('surveys.editor.detailsTitle'),
    typeLabel: t('surveys.editor.fields.type'),
    surveyTypeDescription: isSurveyTypeLocked
      ? t('surveys.editor.fields.typeLocked')
      : undefined,
    isSurveyTypeLocked,
    titleLabel: t('surveys.editor.fields.title'),
    descriptionLabel: t('surveys.editor.fields.description'),
    widgetLabel: t('surveys.editor.fields.widget'),
    widgetDescription: t('surveys.editor.fields.widgetDescription'),
    startsAtLabel: t('surveys.editor.fields.startsAt'),
    endsAtLabel: t('surveys.editor.fields.endsAt'),
    datePreviewLabel: t('surveys.editor.fields.datePreview'),
    startsAtPreview: toUtcIsoString(draft.starts_at),
    endsAtPreview: toUtcIsoString(draft.ends_at),
    surveyTypeOptions,
    stepsSectionTitle: t('surveys.editor.steps.sectionTitle'),
    stepsSectionDescription: t('surveys.editor.steps.sectionDescription'),
    stepsEmptyLabel: t('surveys.editor.steps.empty'),
    addStepLabel: t('surveys.editor.steps.add'),
    surveyTypeError: fieldErrors.type ?? null,
    titleError: fieldErrors.title ?? null,
    startsAtError: fieldErrors.starts_at ?? null,
    endsAtError: fieldErrors.ends_at ?? null,
    handleTypeChange,
    handleTitleChange,
    handleDescriptionChange,
    handleWidgetChange,
    handleStartsAtChange,
    handleEndsAtChange,
    handleAddStep,
    handleStepChange,
    handleRemoveStep,
    handleMoveStep,
    handleSubmit,
    handleWizardStepChange,
    handleWizardNext,
    handleWizardSave,
  }
}
