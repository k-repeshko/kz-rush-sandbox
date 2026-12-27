import type { EntityQuestionType } from '../surveys/index.ts'
import { getMapLabel, MAPS } from '../map/index.ts'
import { getUserLabel, USERS } from '../user/index.ts'
import type { EntityOption } from './types.ts'

export { getMapLabel, getUserLabel }

/**
 * The single entry point for entity pickers. It will be backed by an API once
 * one exists, so UI code should not import the fixture module directly.
 */
export function getEntityOptions(questionType: EntityQuestionType): EntityOption[] {
  if (questionType === 'entity_player') {
    return USERS.map((user) => ({
      id: user.id,
      label: getUserLabel(user),
      avatar: user.avatar ?? null,
    }))
  }

  return MAPS.map((map) => ({
    id: map.id,
    label: getMapLabel(map),
    avatar: null,
  }))
}

export function getEntityOption(
  questionType: EntityQuestionType,
  entityId: number,
): EntityOption | null {
  return getEntityOptions(questionType).find((option) => option.id === entityId) ?? null
}

export function getEntityLabel(
  questionType: EntityQuestionType,
  entityId: number,
): string | null {
  return getEntityOption(questionType, entityId)?.label ?? null
}
