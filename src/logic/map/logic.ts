import type { Map } from './types.ts'

export function getMapLabel(map: Map): string {
  return map.full_name ?? map.name
}
