import type { SurveyStorageResult } from '../../../storage/surveys/index.ts'
import type { SurveyDraft } from '../../../utils/surveys/index.ts'

export type SurveyFormSubmitHandler = (
  draft: SurveyDraft,
) => SurveyStorageResult<unknown>

export type SurveyFormProps = {
  /** Optional prefilled working copy for editing. Defaults to a new survey. */
  initialDraft?: SurveyDraft
  submitLabel: string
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
