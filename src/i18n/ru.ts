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
  surveys: {
    title: 'Опросы',
    description: 'Создавайте опросы, просматривайте их и редактируйте в этом браузере.',
    create: 'Создать опрос',
    table: {
      title: 'Название',
      type: 'Тип',
      startsAt: 'Начало',
      endsAt: 'Окончание',
      updatedAt: 'Обновлено',
      actions: 'Действия',
    },
    types: {
      poll: 'Опрос',
      vote: 'Голосование',
    },
    edit: 'Редактировать',
    editLabel: 'Редактировать опрос: {title}',
    empty: {
      title: 'Опросов пока нет',
      description: 'Создайте первый опрос, чтобы начать.',
    },
    error: {
      title: 'Не удалось загрузить опросы',
      malformed: 'Сохранённые данные опросов повреждены или некорректны. Они не были изменены.',
      unavailable:
        'Хранилище браузера недоступно. Проверьте настройки браузера и попробуйте снова.',
      generic: 'Не удалось прочитать сохранённые опросы. Попробуйте снова.',
      retry: 'Попробовать снова',
    },
  },
} satisfies Messages
