import { useRef, useState } from 'react'
import { showToast } from '@kz-rush/site-ui'
import { useNavigate } from 'react-router-dom'
import type { PageBreadcrumb } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useUnsavedChangesGuard } from '../../hooks/unsavedChangesGuard/index.ts'
import { useI18n } from '../../i18n/index.ts'
import type {
  Survey,
  SurveyQuestion,
} from '../../logic/survey/index.ts'
import type {
  SubmissionAnswerValue,
  SurveySubmission,
  SurveySubmissionAnswer,
} from '../../logic/submission/index.ts'
import {
  completeSubmission,
  createSubmission,
  getSubmission,
  saveSubmissionProgress,
} from '../../storage/submissions/index.ts'
import { getSurvey } from '../../storage/surveys/index.ts'
import { getUserLabel } from '../../logic/user/index.ts'
import type { User } from '../../logic/user/types.ts'
import { getEntityOptions } from '../../logic/entity/index.ts'
import { validateSubmissionStep } from '../../logic/submission/index.ts'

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
      const firstIncomplete = initialStepOrders.find(
        (stepOrder) =>
          validateSubmissionStep(
            initialSurvey,
            stepOrder,
            initialSubmission.answers,
          ).length > 0,
      )
      return firstIncomplete ?? savedStep
    })()

  const [submission, setSubmission] = useState<SurveySubmission | null>(initialSubmission)
  const submissionRef = useRef<SurveySubmission | null>(initialSubmission)
  const [selectedPlayer, setSelectedPlayer] = useState<User | null>(null)
  const [activeStepOrder, setActiveStepOrder] = useState<number | null>(restoredActive ?? null)
  const [answers, setAnswers] = useState<SurveySubmissionAnswer[]>(
    initialSubmission?.answers.map((answer) => ({
      question_order: answer.question_order,
      value: Array.isArray(answer.value) ? [...answer.value] : answer.value,
    })) ?? [],
  )
  const [validationMessages, setValidationMessages] = useState<string[]>([])
  const [storageError, setStorageError] = useState<string | null>(null)
  const [playerError, setPlayerError] = useState(false)

  const survey = initialSurvey
  const activeStep =
    survey?.survey.steps.find((step) => step.step_order === activeStepOrder) ?? null
  const sortedSteps = survey?.survey.steps
    .slice()
    .sort((left, right) => left.step_order - right.step_order) ?? []
  const activeIndex = sortedSteps.findIndex((step) => step.step_order === activeStepOrder)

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
    setAnswers((current) => {
      const next = current.filter((answer) => answer.question_order !== question.question_order)
      next.push({ question_order: question.question_order, value })
      return next.sort((left, right) => left.question_order - right.question_order)
    })
    guard.handleDirtyChange(true)
    setValidationMessages([])
    setStorageError(null)
  }

  function handlePlayerChange(player: User) {
    setSelectedPlayer(player)
    setPlayerError(false)
    setStorageError(null)
    guard.handleDirtyChange(true)
  }

  function ensureSubmission(): SurveySubmission | null {
    if (submissionRef.current !== null) return submissionRef.current
    if (selectedPlayer === null) {
      setPlayerError(true)
      return null
    }
    if (survey === null) return null
    const result = createSubmission(survey.id, {
      id: selectedPlayer.id,
      name: getUserLabel(selectedPlayer),
    })
    if (!result.ok) {
      setStorageError(storageErrorDescription(result.error))
      return null
    }
    submissionRef.current = result.data
    setSubmission(result.data)
    return result.data
  }

  function persistCurrentStep(complete: boolean): boolean {
    if (survey === null || activeStepOrder === null) return false
    if (submissionRef.current === null && selectedPlayer === null) {
      setPlayerError(true)
      setValidationMessages([])
      setStorageError(null)
      return false
    }
    const issues = validateSubmissionStep(survey, activeStepOrder, answers)
    if (issues.length > 0) {
      setValidationMessages(issues.map((issue) =>
        issue.code === 'answer_required'
          ? t('submissions.wizard.validation.required')
          : t('submissions.wizard.validation.invalidAnswer'),
      ))
      setStorageError(null)
      return false
    }
    const record = ensureSubmission()
    if (record === null) return false
    const result = complete
      ? completeSubmission(record.id, activeStepOrder, answers)
      : saveSubmissionProgress(record.id, activeStepOrder, answers)
    if (!result.ok) {
      setStorageError(storageErrorDescription(result.error))
      setValidationMessages([])
      return false
    }
    submissionRef.current = result.data
    setSubmission(result.data)
    setAnswers(result.data.answers.map((answer) => ({
      question_order: answer.question_order,
      value: Array.isArray(answer.value) ? [...answer.value] : answer.value,
    })))
    guard.allowNavigation()
    setValidationMessages([])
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
    return persistCurrentStep(false)
  }

  function handleSave() {
    persistCurrentStep(true)
  }

  function handleStepChange(stepId: string) {
    const target = sortedSteps.find((step) => `step-${step.step_order}` === stepId)
    if (target === undefined) return
    const targetIndex = sortedSteps.findIndex((step) => step.step_order === target.step_order)
    if (targetIndex > activeIndex) {
      if (!persistCurrentStep(false)) return
    }
    setActiveStepOrder(target.step_order)
  }

  const wizardSteps = sortedSteps.map((step, index) => ({
    id: `step-${step.step_order}`,
    label: step.title,
    status: index < activeIndex
      ? 'success' as const
      : index === activeIndex
        ? 'in-progress' as const
        : 'in-progress' as const,
  }))

  return {
    state,
    survey,
    submission,
    selectedPlayer,
    activeStep,
    activeStepOrder,
    activeStepId: activeStepOrder === null ? '' : `step-${activeStepOrder}`,
    wizardSteps,
    answers,
    answerValue,
    setAnswer,
    handlePlayerChange,
    handleBeforeNext,
    handleSave,
    handleStepChange,
    validationMessages,
    validationTitle: t('submissions.wizard.validation.title'),
    storageError,
    storageErrorTitle: t('submissions.wizard.storageError.title'),
    playerError,
    playerErrorMessage: t('submissions.wizard.playerRequired'),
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
    playerLabel: t('submissions.wizard.playerLabel'),
    playerPlaceholder: t('submissions.wizard.playerPlaceholder'),
    playerSearchPlaceholder: t('submissions.wizard.playerSearchPlaceholder'),
    playerSearchAriaLabel: t('submissions.wizard.playerSearchAriaLabel'),
    playerEmptyText: t('submissions.wizard.playerEmptyText'),
    getEntityOptions,
  }
}
