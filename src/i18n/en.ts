export const en = {
  app: {
    brand: 'KZ-Rush',
    name: 'KZ-Rush Surveys',
  },
  navigation: {
    label: 'Main navigation',
    surveys: 'Surveys',
  },
  language: {
    label: 'Language',
    english: 'English',
    russian: 'Русский',
  },
  footer: {
    copyright: '© {year} KZ-Rush',
  },
  notFound: {
    title: 'Page not found',
    description: 'The page you are looking for does not exist or has been moved.',
    action: 'Back to surveys',
  },
  surveys: {
    title: 'Surveys',
    description: 'Create, review, and edit surveys saved in this browser.',
    create: 'Create survey',
    table: {
      title: 'Title',
      type: 'Type',
      startsAt: 'Starts',
      endsAt: 'Ends',
      updatedAt: 'Updated',
      actions: 'Actions',
    },
    types: {
      poll: 'Poll',
      vote: 'Vote',
    },
    edit: 'Edit',
    editLabel: 'Edit survey: {title}',
    empty: {
      title: 'No surveys yet',
      description: 'Create your first survey to get started.',
    },
    error: {
      title: 'Could not load surveys',
      malformed: 'The saved survey data is damaged or invalid. It has not been changed.',
      unavailable:
        'Browser storage is not available. Check your browser settings and try again.',
      generic: 'The saved surveys could not be read. Try again.',
      retry: 'Try again',
    },
  },
} as const
