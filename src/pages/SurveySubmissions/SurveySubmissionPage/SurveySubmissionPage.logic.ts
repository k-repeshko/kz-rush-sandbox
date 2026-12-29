import { useRef, useState } from 'react'
import { showToast } from '@kz-rush/site-ui'
import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { useUnsavedChangesGuard } from '../../../hooks/unsavedChangesGuard/index.ts'
import { useI18n } from '../../../i18n/index.ts'
import type {
  Survey,
  SurveyQuestion,
  SurveyStep,
} from '../../../logic/survey/index.ts'
import {
  isChoiceQuestionType,
  isEntityQuestionType,
} from '../../../logic/survey/index.ts'
import type {
  SubmissionAnswerValue,
  SubmissionValidationIssue,
  SurveySubmission,
  SurveySubmissionAnswer,
} from '../../../logic/submission/index.ts'
import {
  completeSubmission,
  createSubmission,
  getSubmission,
  saveSubmissionProgress,
} from '../../../storage/submissions/index.ts'
import { getSurvey } from '../../../storage/surveys/index.ts'
import { getUserLabel, USERS } from '../../../logic/user/index.ts'
import { getEntityOptions } from '../../../logic/entity/index.ts'
import { validateSubmissionStep } from '../../../logic/submission/index.ts'

type LoadState =
  | { status: 'ready'; survey: Survey; submission: SurveySubmission | null }
  | { status: 'invalid-id' }
  | { status: 'not-found' }
  | { status: 'completed'; survey: Survey; submission: SurveySubmission }
  | { status: 'error'; errorCode: string }

function parsePositiveId(value: string | undefined): number | null {
  if (value === undefined || !/^[1-9]\d*$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

type QuestionValidationMessageByOrder = Record<number, string>

function getEffectiveMinimumSelections(question: SurveyQuestion): number {
  return question.is_required
    ? Math.max(1, question.min_selections)
    : question.min_selections
}

function getCompletedStepOrders(
  survey: Survey | null,
  answers: SurveySubmissionAnswer[],
  activeStepOrder: number | null,
): number[] {
  if (survey === null) return []

  return survey.survey.steps
    .filter(
      (step) =>
        activeStepOrder !== null &&
        step.step_order <= activeStepOrder &&
        validateSubmissionStep(survey, step.step_order, answers).length === 0,
    )
    .map((step) => step.step_order)
}

function upsertAnswer(
  answers: SurveySubmissionAnswer[],
  questionOrder: number,
  value: SubmissionAnswerValue,
): SurveySubmissionAnswer[] {
  const next = answers.filter((answer) => answer.question_order !== questionOrder)
  next.push({ question_order: questionOrder, value })
  return next.sort((left, right) => left.question_order - right.question_order)
}

function getRandomFixturePlayer() {
  if (USERS.length === 0) return null

  const index = Math.floor(Math.random() * USERS.length)
  return USERS[index] ?? null
}

type SubmissionPlayer = {
  id: number
  label: string
}

function isValidFixturePlayerId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function getUsablePlayerLabel(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function getSubmissionPlayerFromFixture(): SubmissionPlayer | null {
  const player = getRandomFixturePlayer()
  if (player === null || typeof player !== 'object') return null
  if (!isValidFixturePlayerId(player.id)) return null

  const fallbackLabel =
    getUsablePlayerLabel(player.renderable_name) ??
    getUsablePlayerLabel(player.name)
  if (fallbackLabel === null) return null

  const label = getUsablePlayerLabel(getUserLabel(player)) ?? fallbackLabel

  return { id: player.id, label }
}

export function useSurveySubmissionPage(
  surveyIdParam: string | undefined,
  submissionIdParam: string | undefined,
) {
  const { language, t } = useI18n()
  const navigate = useNavigate()
  const guard = useUnsavedChangesGuard()
  const surveyId = parsePositiveId(surveyIdParam)
  const submissionId = parsePositiveId(submissionIdParam)
  const isNew = submissionIdParam === undefined || submissionIdParam === 'new'

  function storageErrorDescription(error: { code: string }): string {
    if (error.code === 'malformed_data') return t('submissions.wizard.loadError.malformed')
    if (error.code === 'storage_unavailable') return t('submissions.wizard.loadError.unavailable')
    if (error.code === 'missing_survey') return t('submissions.wizard.loadError.missingSurvey')
    if (error.code === 'validation_failed') return t('submissions.wizard.loadError.validation')
    if (error.code === 'quota_exceeded') return t('submissions.wizard.storageError.quotaExceeded')
    if (error.code === 'write_failed') return t('submissions.wizard.storageError.writeFailed')
    return t('submissions.wizard.loadError.generic')
  }

  function load(): LoadState {
    if (surveyId === null) return { status: 'invalid-id' }
    const surveyResult = getSurvey(surveyId)
    if (!surveyResult.ok) {
      return {
        status: 'error',
        errorCode: surveyResult.error.code,
      }
    }
    if (surveyResult.data === null) return { status: 'not-found' }

    if (isNew) return { status: 'ready', survey: surveyResult.data, submission: null }
    if (submissionId === null) return { status: 'invalid-id' }
    const submissionResult = getSubmission(submissionId)
    if (!submissionResult.ok) {
      return {
        status: 'error',
        errorCode: submissionResult.error.code,
      }
    }
    if (submissionResult.data === null) return { status: 'not-found' }
    if (submissionResult.data.survey_id !== surveyId) return { status: 'not-found' }
    if (submissionResult.data.status === 'completed') {
      return {
        status: 'completed',
        survey: surveyResult.data,
        submission: submissionResult.data,
      }
    }
    return {
      status: 'ready',
      survey: surveyResult.data,
      submission: submissionResult.data,
    }
  }

  const [state] = useState<LoadState>(load)
  const initialSubmission =
    state.status === 'ready' ? state.submission : null
  const initialSurvey =
    state.status === 'ready'
      ? state.survey
      : state.status === 'completed'
        ? state.survey
        : null
  const initialStepOrders = initialSurvey?.survey.steps
    .map((step) => step.step_order)
    .sort((left, right) => left - right) ?? []
  const restoredActive =
    (() => {
      if (initialSubmission === null || initialSurvey === null) {
        return initialStepOrders[0]
      }
      const savedStep = initialStepOrders.includes(initialSubmission.active_step_order)
        ? initialSubmission.active_step_order
        : initialStepOrders[0]
      if (savedStep === undefined) return undefined
      const savedIndex = initialStepOrders.indexOf(savedStep)
      const firstIncomplete = initialStepOrders.slice(0, savedIndex + 1).find(
        (stepOrder) =>
          validateSubmissionStep(
            initialSurvey,
            stepOrder,
            initialSubmission.answers,
          ).length > 0,
      )
      if (firstIncomplete !== undefined) return firstIncomplete
      return initialStepOrders[savedIndex + 1] ?? savedStep
    })()

  const [submission, setSubmission] = useState<SurveySubmission | null>(initialSubmission)
  const submissionRef = useRef<SurveySubmission | null>(initialSubmission)
  const [activeStepOrder, setActiveStepOrder] = useState<number | null>(restoredActive ?? null)
  const [answers, setAnswers] = useState<SurveySubmissionAnswer[]>(
    initialSubmission?.answers.map((answer) => ({
      question_order: answer.question_order,
      value: Array.isArray(answer.value) ? [...answer.value] : answer.value,
    })) ?? [],
  )
  const [completedStepOrders, setCompletedStepOrders] = useState<number[]>(
    initialSubmission === null
      ? []
      : getCompletedStepOrders(
          initialSurvey,
          initialSubmission.answers,
          initialSubmission.active_step_order,
        ),
  )
  const [errorStepOrders, setErrorStepOrders] = useState<number[]>([])
  const [validationIssues, setValidationIssues] =
    useState<SubmissionValidationIssue[]>([])
  const [storageError, setStorageError] = useState<string | null>(null)
  const allowedNextStepIdRef = useRef<string | null>(null)

  const survey = initialSurvey
  const activeStep =
    survey?.survey.steps.find((step) => step.step_order === activeStepOrder) ?? null
  const sortedSteps = survey?.survey.steps
    .slice()
    .sort((left, right) => left.step_order - right.step_order) ?? []
  const activeIndex = sortedSteps.findIndex((step) => step.step_order === activeStepOrder)
  const isStepValid = (stepOrder: number): boolean =>
    survey !== null &&
    validateSubmissionStep(survey, stepOrder, answers).length === 0

  function canSelectForwardStep(targetIndex: number): boolean {
    if (activeIndex < 0 || targetIndex <= activeIndex) return true

    for (let index = activeIndex; index < targetIndex; index += 1) {
      const step = sortedSteps[index]
      if (step === undefined || !isStepValid(step.step_order)) return false
    }

    return true
  }

  const breadcrumbs: PageBreadcrumb[] =
    surveyId === null
      ? [{ label: t('navigation.surveys'), to: '/' }, { label: t('submissions.title') }]
      : [
          { label: t('navigation.surveys'), to: '/' },
          {
            label: survey?.survey.title ?? t('submissions.title'),
            to: `/surveys/${surveyId}/submissions`,
          },
          { label: isNew ? t('submissions.wizard.takeTitle') : t('submissions.wizard.continueTitle') },
        ]

  function answerValue(questionOrder: number): SubmissionAnswerValue {
    return answers.find((answer) => answer.question_order === questionOrder)?.value ??
      null
  }

  function setAnswer(question: SurveyQuestion, value: SubmissionAnswerValue) {
    const nextAnswers = upsertAnswer(answers, question.question_order, value)
    setAnswers(nextAnswers)
    guard.handleDirtyChange(true)
    setStorageError(null)

    if (survey === null || activeStepOrder === null) {
      setValidationIssues([])
      return
    }

    const hasActiveValidation =
      completedStepOrders.includes(activeStepOrder) ||
      errorStepOrders.includes(activeStepOrder)
    if (!hasActiveValidation) {
      setValidationIssues([])
      return
    }

    const issues = validateSubmissionStep(survey, activeStepOrder, nextAnswers)
    if (issues.length === 0) {
      setCompletedStepOrders((current) =>
        current.includes(activeStepOrder) ? current : [...current, activeStepOrder],
      )
      setErrorStepOrders((current) =>
        current.filter((stepOrder) => stepOrder !== activeStepOrder),
      )
      setValidationIssues([])
      return
    }

    setCompletedStepOrders((current) =>
      current.filter((stepOrder) => stepOrder !== activeStepOrder),
    )
    setErrorStepOrders((current) =>
      current.includes(activeStepOrder) ? current : [...current, activeStepOrder],
    )
    setValidationIssues(issues)
  }

  function selectionCountMessage(question: SurveyQuestion): string {
    const min = getEffectiveMinimumSelections(question)
    const max = question.max_selections
    if (max !== null && min === max) {
      return t('submissions.wizard.validation.selectionExact', { count: min })
    }
    if (max === null) {
      return t('submissions.wizard.validation.selectionMinimum', { min })
    }
    if (min === 0) {
      return t('submissions.wizard.validation.selectionMaximum', { max })
    }
    return t('submissions.wizard.validation.selectionRange', { min, max })
  }

  function issueMessage(
    question: SurveyQuestion | undefined,
    issue: SubmissionValidationIssue,
  ): string {
    if (issue.code === 'answer_required') {
      if (
        question !== undefined &&
        (question.question_type === 'multiple_choice' || isEntityQuestionType(question.question_type)) &&
        question.min_selections > 0
      ) {
        return selectionCountMessage(question)
      }
      return t('submissions.wizard.validation.required')
    }
    if (issue.code === 'selection_count_invalid' && question !== undefined) {
      return selectionCountMessage(question)
    }
    return t('submissions.wizard.validation.invalidAnswer')
  }

  function getQuestionValidationMessages(
    step: SurveyStep | null,
    issues: SubmissionValidationIssue[],
  ): QuestionValidationMessageByOrder {
    if (step === null) return {}

    const messages: QuestionValidationMessageByOrder = {}
    for (const issue of issues) {
      const questionOrder = Number(issue.path.replace('answers.', ''))
      if (!Number.isInteger(questionOrder)) continue
      if (messages[questionOrder] !== undefined) continue
      const question = step.questions.find((item) => item.question_order === questionOrder)
      messages[questionOrder] = issueMessage(question, issue)
    }

    return messages
  }

  const questionValidationMessages =
    getQuestionValidationMessages(activeStep, validationIssues)
  const questionMessages = Object.values(questionValidationMessages)
  const validationMessages =
    validationIssues.length === 0
      ? []
      : questionMessages.length > 0
        ? questionMessages
        : [t('submissions.wizard.validation.invalidAnswer')]

  function ensureSubmission(): SurveySubmission | null {
    if (submissionRef.current !== null) return submissionRef.current
    if (survey === null) return null
    const player = getSubmissionPlayerFromFixture()
    if (player === null) {
      setStorageError(t('submissions.wizard.storageError.noFixturePlayers'))
      return null
    }
    const result = createSubmission(survey.id, {
      id: player.id,
      name: player.label,
    })
    if (!result.ok) {
      setStorageError(storageErrorDescription(result.error))
      return null
    }
    submissionRef.current = result.data
    setSubmission(result.data)
    return result.data
  }

  function answersForStepPersistence(stepOrder: number): SurveySubmissionAnswer[] {
    if (survey === null) return answers

    const allowedQuestionOrders = new Set<number>()
    for (const step of survey.survey.steps) {
      if (step.step_order > stepOrder) continue
      for (const question of step.questions) {
        allowedQuestionOrders.add(question.question_order)
      }
    }

    return answers.filter((answer) => allowedQuestionOrders.has(answer.question_order))
  }

  function persistCurrentStep(complete: boolean): boolean {
    if (survey === null || activeStepOrder === null) return false
    const issues = validateSubmissionStep(survey, activeStepOrder, answers)
    if (issues.length > 0) {
      setValidationIssues(issues)
      setStorageError(null)
      setCompletedStepOrders((current) =>
        current.filter((stepOrder) => stepOrder !== activeStepOrder),
      )
      setErrorStepOrders((current) =>
        current.includes(activeStepOrder) ? current : [...current, activeStepOrder],
      )
      return false
    }
    const record = ensureSubmission()
    if (record === null) return false
    const persistedAnswers = complete ? answers : answersForStepPersistence(activeStepOrder)
    const result = complete
      ? completeSubmission(record.id, activeStepOrder, persistedAnswers)
      : saveSubmissionProgress(record.id, activeStepOrder, persistedAnswers)
    if (!result.ok) {
      setStorageError(storageErrorDescription(result.error))
      setValidationIssues([])
      return false
    }
    submissionRef.current = result.data
    setSubmission(result.data)
    setAnswers(result.data.answers.map((answer) => ({
      question_order: answer.question_order,
      value: Array.isArray(answer.value) ? [...answer.value] : answer.value,
    })))
    guard.allowNavigation()
    setValidationIssues([])
    setCompletedStepOrders((current) =>
      current.includes(activeStepOrder) ? current : [...current, activeStepOrder],
    )
    setErrorStepOrders((current) =>
      current.filter((stepOrder) => stepOrder !== activeStepOrder),
    )
    setStorageError(null)
    if (!complete && isNew) {
      navigate(`/surveys/${survey.id}/submissions/${result.data.id}`, { replace: true })
    } else if (complete) {
      showToast(t('submissions.wizard.completedSuccess'), { type: 'success' })
      navigate(`/surveys/${survey.id}/submissions`, { replace: true })
    }
    return true
  }

  function handleBeforeNext(): boolean {
    allowedNextStepIdRef.current = null
    if (!persistCurrentStep(false)) return false

    const nextStep = activeIndex + 1 < sortedSteps.length
      ? sortedSteps[activeIndex + 1]
      : null
    allowedNextStepIdRef.current =
      nextStep === null ? null : `step-${nextStep.step_order}`
    return true
  }

  function handleSave() {
    persistCurrentStep(true)
  }

  function handleCancel() {
    if (surveyId !== null) {
      navigate(`/surveys/${surveyId}/submissions`)
    }
  }

  function handleStepChange(stepId: string) {
    const target = sortedSteps.find((step) => `step-${step.step_order}` === stepId)
    if (target === undefined) return
    const targetIndex = sortedSteps.findIndex((step) => step.step_order === target.step_order)
    const isAllowedForwardStep = allowedNextStepIdRef.current === stepId
    const isForwardSelectableByValidity = canSelectForwardStep(targetIndex)
    allowedNextStepIdRef.current = null
    if (
      targetIndex > activeIndex &&
      (!completedStepOrders.includes(target.step_order) || !isForwardSelectableByValidity) &&
      !isAllowedForwardStep
    ) {
      return
    }
    if (target.step_order !== activeStepOrder) {
      setValidationIssues([])
    }
    setActiveStepOrder(target.step_order)
  }

  const wizardSteps = sortedSteps.map((step, index) => ({
    id: `step-${step.step_order}`,
    label: step.title,
    status: errorStepOrders.includes(step.step_order)
      ? 'error' as const
      : completedStepOrders.includes(step.step_order)
        ? 'success' as const
        : 'in-progress' as const,
    canSelect:
      step.step_order === activeStepOrder ||
      index <= activeIndex ||
      (completedStepOrders.includes(step.step_order) && canSelectForwardStep(index)),
  }))

  function requiredLabel(question: SurveyQuestion): string | null {
    return question.is_required ? t('submissions.wizard.requiredLabel') : null
  }

  function selectionGuidance(question: SurveyQuestion): string | null {
    if (!isChoiceQuestionType(question.question_type) && !isEntityQuestionType(question.question_type)) {
      return null
    }

    const min = getEffectiveMinimumSelections(question)
    const max = question.max_selections
    if (max !== null && min === max) {
      return t('submissions.wizard.selectionGuidance.exact', { count: min })
    }
    if (max === null && min > 0) {
      return t('submissions.wizard.selectionGuidance.minimum', { min })
    }
    if (max !== null && min === 0) {
      return t('submissions.wizard.selectionGuidance.maximum', { max })
    }
    if (max !== null) {
      return t('submissions.wizard.selectionGuidance.range', { min, max })
    }

    return null
  }

  return {
    state,
    survey,
    submission,
    activeStep,
    activeStepOrder,
    activeStepId: activeStepOrder === null ? '' : `step-${activeStepOrder}`,
    wizardSteps,
    answers,
    answerValue,
    setAnswer,
    handleBeforeNext,
    handleSave,
    handleCancel,
    handleStepChange,
    validationMessages,
    questionValidationMessages,
    requiredLabel,
    selectionGuidance,
    validationTitle: t('submissions.wizard.validation.title'),
    storageError,
    storageErrorTitle: t('submissions.wizard.storageError.title'),
    breadcrumbs,
    language,
    isNew,
    guardOpen: guard.guardOpen,
    guardTitle: t('submissions.unsavedChanges.title'),
    guardDescription: t('submissions.unsavedChanges.description'),
    guardConfirmLabel: t('submissions.unsavedChanges.confirm'),
    guardCancelLabel: t('submissions.unsavedChanges.cancel'),
    handleGuardConfirm: guard.handleGuardConfirm,
    handleGuardOpenChange: guard.handleGuardOpenChange,
    cancelLabel: t('submissions.wizard.cancel'),
    backToSurveysLabel: t('submissions.backToSurveys'),
    invalidIdTitle: t('submissions.invalidId.title'),
    invalidIdDescription: t('submissions.invalidId.description'),
    notFoundTitle: t('submissions.notFound.title'),
    notFoundDescription: t('submissions.notFound.description'),
    pageTitle: survey?.survey.title ?? t('submissions.wizard.takeTitle'),
    loadErrorTitle: t('submissions.wizard.loadError.title'),
    loadErrorDescription: state.status === 'error'
      ? storageErrorDescription({ code: state.errorCode })
      : null,
    completedTitle: t('submissions.wizard.completedTitle'),
    getEntityOptions,
  }
}
