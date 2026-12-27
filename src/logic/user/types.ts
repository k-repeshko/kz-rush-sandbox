import type { Country } from '../country/index.ts'

export type User = {
  id: number
  name: string
  renderable_name?: string
  email: string
  avatar?: string
  created_at: string
  updated_at: string
  country?: Country
}
