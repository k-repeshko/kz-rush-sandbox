import type { Country } from './types.ts'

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
