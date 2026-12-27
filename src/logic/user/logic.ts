import type { User } from './types.ts'

export function getUserLabel(user: User): string {
  return user.renderable_name ?? user.name
}
