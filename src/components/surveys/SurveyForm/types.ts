import type { SurveyStorageResult } from '../../../storage/surveys/index.ts'
import type { SurveyDraft } from '../../../logic/survey/index.ts'
import type { useSurveyForm } from './SurveyForm.logic.ts'

export type SurveyFormSubmitHandler = (
  draft: SurveyDraft,
) => SurveyStorageResult<unknown>

export type SurveyFormLayout = 'stacked' | 'wizard'

export type SurveyFormProps = {
  /** Optional prefilled working copy for editing. Defaults to a new survey. */
  initialDraft?: SurveyDraft
  /**
   * Keeps the survey type read-only. Applies to an existing survey's edit
   * form; creation leaves the default so the type remains editable.
   */
  lockSurveyType?: boolean
  submitLabel: string
  cancelLabel?: string
  onCancel?: () => void
  /**
   * `'wizard'` shows one survey part at a time; `'stacked'` (the default)
   * shows the whole form at once.
   */
  layout?: SurveyFormLayout
  /**
   * Called only after the draft passes validation and normalization. The page
   * decides whether the clean record is created or updated.
   */
  onSubmit: SurveyFormSubmitHandler
  /**
   * Reports whether the working copy differs from the draft the form started
   * with. Pages can use it to guard navigation away from unsaved changes.
   */
  onDirtyChange?: (isDirty: boolean) => void
}

export type SurveyFormViewProps = ReturnType<typeof useSurveyForm> & {
  submitLabel: string
  cancelLabel?: string
  onCancel?: () => void
  layout: SurveyFormLayout
}
