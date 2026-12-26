export interface Country {
  id: number
  code: string
  renderable_name?: string
  name_ru: string
  name_en: string
}

export interface User {
  id: number
  name: string
  renderable_name?: string
  email: string
  avatar?: string
  created_at: string
  updated_at: string
  country?: Country
}

export interface Map {
  id: number
  type: number
  name: string
  route: string
  alternative_route?: string
  force_alternative_route: boolean
  full_name?: string
  game_id: number
}

export interface Game {
  id: number
  sid: string
  name: string
  icon: string
  order: number
}
