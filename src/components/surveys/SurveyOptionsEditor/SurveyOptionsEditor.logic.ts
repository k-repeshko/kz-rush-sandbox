import { useI18n } from '../../../i18n/index.ts'
import { getEntityOptions } from '../../../utils/entities/index.ts'
import type { EntityOption } from '../../../utils/entities/index.ts'
import {
  createEmptyChoiceOption,
  createEmptyEntityOption,
  moveItem,
} from '../../../utils/surveys/index.ts'
import type {
  ChoiceQuestionType,
  EntityQuestionType,
  MoveDirection,
  SurveyDraftOption,
} from '../../../utils/surveys/index.ts'

export type SelectableQuestionType = ChoiceQuestionType | EntityQuestionType

export interface SurveyOptionsEditorProps {
  questionType: SelectableQuestionType
  options: SurveyDraftOption[]
  /** Root-relative path of the owning question, for example `steps[0].questions[1]`. */
  questionPath: string
  errors: Record<string, string>
  onChange: (options: SurveyDraftOption[]) => void
}

export interface SurveyOptionRow {
  option: SurveyDraftOption
  index: number
  title: string
  labelError: string | null
  entityError: string | null
  entity: EntityOption | null
  moveUpLabel: string
  moveDownLabel: string
  removeLabel: string
  canMoveUp: boolean
  canMoveDown: boolean
}

export function useSurveyOptionsEditor({
  questionType,
  options,
  questionPath,
  errors,
  onChange,
}: SurveyOptionsEditorProps) {
  const { t } = useI18n()
  const isEntity =
    questionType === 'entity_player' || questionType === 'entity_map'
  const entityOptions = isEntity ? getEntityOptions(questionType) : []

  const rows: SurveyOptionRow[] = options.map((option, index) => {
    const entity =
      isEntity && option.entity_id !== null
        ? (entityOptions.find((candidate) => candidate.id === option.entity_id) ?? null)
        : null

    return {
      option,
      index,
      title: t('surveys.editor.options.title', { index: index + 1 }),
      labelError: errors[`${questionPath}.options[${index}].label`] ?? null,
      entityError: errors[`${questionPath}.options[${index}].entity_id`] ?? null,
      entity,
      moveUpLabel: t('surveys.editor.options.moveUp', { index: index + 1 }),
      moveDownLabel: t('surveys.editor.options.moveDown', { index: index + 1 }),
      removeLabel: t('surveys.editor.options.remove', { index: index + 1 }),
      canMoveUp: index > 0,
      canMoveDown: index < options.length - 1,
    }
  })

  const playerCopy = {
    placeholder: t('surveys.editor.options.playerPlaceholder'),
    searchPlaceholder: t('surveys.editor.options.playerSearchPlaceholder'),
    searchLabel: t('surveys.editor.options.playerSearchLabel'),
    resultsLabel: t('surveys.editor.options.playerResultsLabel'),
    emptyText: t('surveys.editor.options.playerEmpty'),
  }

  const mapCopy = {
    placeholder: t('surveys.editor.options.mapPlaceholder'),
    searchPlaceholder: t('surveys.editor.options.mapSearchPlaceholder'),
    searchLabel: t('surveys.editor.options.mapSearchLabel'),
    resultsLabel: t('surveys.editor.options.mapResultsLabel'),
    emptyText: t('surveys.editor.options.mapEmpty'),
  }

  function handleAdd() {
    onChange([
      ...options,
      isEntity ? createEmptyEntityOption() : createEmptyChoiceOption(),
    ])
  }

  function handleRemove(index: number) {
    onChange(options.filter((_, optionIndex) => optionIndex !== index))
  }

  function handleMove(index: number, direction: MoveDirection) {
    onChange(moveItem(options, index, direction))
  }

  function handleLabelChange(index: number, label: string) {
    onChange(
      options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, label } : option,
      ),
    )
  }

  function handleEntityChange(index: number, entityId: number) {
    onChange(
      options.map((option, optionIndex) =>
        optionIndex === index
          ? { ...option, label: null, entity_id: entityId }
          : option,
      ),
    )
  }

  return {
    isEntity,
    entityOptions,
    entityCopy: questionType === 'entity_player' ? playerCopy : mapCopy,
    rows,
    optionsError: errors[`${questionPath}.options`] ?? null,
    sectionTitle: t('surveys.editor.options.sectionTitle'),
    sectionHelp: t(
      isEntity ? 'surveys.editor.options.entityHelp' : 'surveys.editor.options.choiceHelp',
    ),
    emptyLabel: t('surveys.editor.options.empty'),
    addLabel: t('surveys.editor.options.add'),
    optionTextPlaceholder: t('surveys.editor.options.label'),
    handleAdd,
    handleRemove,
    handleMove,
    handleLabelChange,
    handleEntityChange,
  }
}
