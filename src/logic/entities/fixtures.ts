import type { Country } from '../country/index.ts'
import type { Game } from '../game/index.ts'
import type { Map } from '../map/index.ts'
import type { User } from '../user/index.ts'

const russia: Country = {
  id: 1,
  code: 'RU',
  renderable_name: 'Russia',
  name_ru: 'Россия',
  name_en: 'Russia',
}

const belarus: Country = {
  id: 2,
  code: 'BY',
  name_ru: 'Беларусь',
  name_en: 'Belarus',
}

const kazakhstan: Country = {
  id: 3,
  code: 'KZ',
  renderable_name: 'Kazakhstan',
  name_ru: 'Казахстан',
  name_en: 'Kazakhstan',
}

const ukraine: Country = {
  id: 4,
  code: 'UA',
  name_ru: 'Украина',
  name_en: 'Ukraine',
}

export const COUNTRIES: readonly Country[] = [russia, belarus, kazakhstan, ukraine]

export const GAMES: readonly Game[] = [
  {
    id: 1,
    sid: 'cs16',
    name: 'Counter-Strike 1.6',
    icon: 'cs16',
    order: 0,
  },
]

function createAvatar(initials: string, background: string): string {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
    `<rect width="64" height="64" rx="32" fill="${background}" />`,
    '<text x="32" y="41" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="#ffffff">',
    initials,
    '</text>',
    '</svg>',
  ].join('')

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export const USERS: readonly User[] = [
  {
    id: 1,
    name: 'kz_legend',
    renderable_name: 'KZ Legend',
    email: 'kz.legend@example.com',
    avatar: createAvatar('KL', '#2f6fed'),
    created_at: '2026-01-12T09:15:00.000Z',
    updated_at: '2026-11-02T18:40:00.000Z',
    country: russia,
  },
  {
    id: 2,
    name: 'n1ks',
    email: 'n1ks@example.com',
    avatar: createAvatar('N', '#0f9d76'),
    created_at: '2026-02-03T11:20:00.000Z',
    updated_at: '2026-10-18T07:05:00.000Z',
    country: belarus,
  },
  {
    id: 3,
    name: 'strafe_queen',
    renderable_name: 'Strafe Queen',
    email: 'strafe.queen@example.com',
    avatar: createAvatar('SQ', '#8b5cf6'),
    created_at: '2026-03-21T15:45:00.000Z',
    updated_at: '2026-09-27T21:10:00.000Z',
    country: kazakhstan,
  },
  {
    id: 4,
    name: 'long_jump_larry',
    email: 'long.jump.larry@example.com',
    created_at: '2026-04-08T06:30:00.000Z',
    updated_at: '2026-08-14T12:00:00.000Z',
    country: ukraine,
  },
  {
    id: 5,
    name: 'bhop_bob',
    renderable_name: 'BHop Bob',
    email: 'bhop.bob@example.com',
    avatar: createAvatar('BB', '#d97706'),
    created_at: '2026-05-16T17:10:00.000Z',
    updated_at: '2026-11-23T19:25:00.000Z',
    country: russia,
  },
]

export const MAPS: readonly Map[] = [
  {
    id: 1,
    type: 1,
    name: 'kz_beginner',
    route: 'kz_beginner',
    alternative_route: 'kz_beginner_hard',
    force_alternative_route: false,
    full_name: 'KZ Beginner',
    game_id: 1,
  },
  {
    id: 2,
    type: 1,
    name: 'kz_cliff',
    route: 'kz_cliff',
    force_alternative_route: false,
    game_id: 1,
  },
  {
    id: 3,
    type: 1,
    name: 'kz_longjumps',
    route: 'kz_longjumps',
    alternative_route: 'kz_longjumps_pro',
    force_alternative_route: true,
    full_name: 'KZ Longjumps',
    game_id: 1,
  },
  {
    id: 4,
    type: 1,
    name: 'kz_bhop',
    route: 'kz_bhop',
    force_alternative_route: false,
    full_name: 'KZ Bhop',
    game_id: 1,
  },
  {
    id: 5,
    type: 1,
    name: 'kz_strafe',
    route: 'kz_strafe',
    alternative_route: 'kz_strafe_alt',
    force_alternative_route: false,
    game_id: 1,
  },
]
