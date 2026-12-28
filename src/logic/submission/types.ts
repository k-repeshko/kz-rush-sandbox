import type { User } from '../user/index.ts'

export type SubmissionStatus = 'in_progress' | 'completed'

export type SubmissionAnswerValue = string | number | number[] | null

export type SurveySubmissionAnswer = {
  question_order: number
  value: SubmissionAnswerValue
}

export type SurveySubmission = {
  id: number
  survey_id: number
  player_id: number
  player_name: string
  status: SubmissionStatus
  active_step_order: number
  answers: SurveySubmissionAnswer[]
  created_at: string
  updated_at: string
}

export type SubmissionPlayer = Pick<User, 'id' | 'name'>

export function isSubmissionStatus(value: unknown): value is SubmissionStatus {
  return value === 'in_progress' || value === 'completed'
}
