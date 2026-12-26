import type { Messages } from './types.ts'

export const ru = {
  app: {
    brand: 'KZ-Rush',
    name: 'Опросы KZ-Rush',
  },
  navigation: {
    label: 'Основная навигация',
    surveys: 'Опросы',
  },
  language: {
    label: 'Язык',
    english: 'English',
    russian: 'Русский',
  },
  footer: {
    copyright: '© {year} KZ-Rush',
  },
  notFound: {
    title: 'Страница не найдена',
    description: 'Страница, которую вы ищете, не существует или была перемещена.',
    action: 'Вернуться к опросам',
  },
} satisfies Messages
