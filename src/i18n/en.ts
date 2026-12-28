export const en = {
  app: {
    brand: 'KZ-Rush',
    name: 'KZ-Rush Surveys',
  },
  navigation: {
    label: 'Main navigation',
    breadcrumbs: 'Breadcrumb navigation',
    surveys: 'Surveys',
  },
  language: {
    label: 'Language',
    english: 'English',
    russian: 'Русский',
  },
  theme: {
    label: 'Theme',
    light: 'Light',
    dark: 'Dark',
  },
  wizard: {
    stepsLabel: 'Wizard steps',
    back: 'Back',
    next: 'Next',
    save: 'Save',
    status: {
      inProgress: 'In progress',
      success: 'Completed',
      error: 'Error',
    },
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
    create: 'Add survey',
    table: {
      title: 'Title',
      type: 'Type',
      startsAt: 'Starts',
      endsAt: 'Ends',
      updatedAt: 'Updated',
      actions: 'Actions',
      columnsLabel: 'Columns',
    },
    pagination: {
      label: 'Surveys table pagination',
      previous: 'Previous',
      next: 'Next',
    },
    types: {
      poll: 'Poll',
      vote: 'Vote',
    },
    filters: {
      searchLabel: 'Search surveys by title',
      searchPlaceholder: 'Search by title...',
      typeLabel: 'Filter by survey type',
      allTypes: 'All types',
    },
    filteredEmpty: {
      title: 'No surveys found',
      description: 'Try changing the search text or type filter.',
    },
    edit: 'Edit',
    editLabel: 'Edit survey: {title}',
    delete: 'Delete',
    deleteLabel: 'Delete survey: {title}',
    deleteDialog: {
      title: 'Delete survey?',
      description:
        'This will permanently delete “{title}”. This action cannot be undone.',
      confirm: 'Delete survey',
      cancel: 'Cancel',
    },
    deleteSuccess: 'Survey deleted.',
    deleteError: {
      notFound: 'The survey no longer exists. The list has been refreshed.',
      malformed:
        'The saved survey data is damaged or invalid. The survey was not deleted.',
      unavailable: 'Browser storage is not available. The survey was not deleted.',
      quota: 'Browser storage is full. The survey was not deleted.',
      write:
        'The survey was not deleted because it could not be written to browser storage. Try again.',
      generic: 'The survey could not be deleted. Try again.',
    },
    generator: {
      label: 'Generate random survey',
      success: 'Random survey generated.',
      error: {
        malformed:
          'The saved survey data is damaged or invalid. No survey was generated.',
        unavailable: 'Browser storage is not available. No survey was generated.',
        quota: 'Browser storage is full. No survey was generated.',
        write: 'The random survey could not be saved. No survey was added — try again.',
        validation:
          'The generated survey is invalid. No survey was added — try again.',
        generic: 'The random survey could not be generated. Try again.',
      },
      content: {
        titles: [
          'Community feedback poll',
          'KZ-Rush player survey',
          'Quick jump server check-in',
          'Session preferences vote',
        ],
        descriptions: [
          'Share your thoughts about the KZ-Rush community and help us improve the servers.',
          'A short set of questions about maps, players, and your play style.',
          'Tell us what you enjoy most and what we should focus on next.',
          'Your answers help us plan upcoming community events and server updates.',
        ],
        stepTitles: [
          'Getting started',
          'Your preferences',
          'Maps and players',
          'Community thoughts',
          'Final details',
          'Server feedback',
        ],
        questions: {
          single_choice: [
            {
              text: 'Which part of the server do you enjoy most?',
              options: [
                'Jump maps',
                'Climb challenges',
                'Community events',
                'Server rankings',
              ],
            },
            {
              text: 'How did you first hear about KZ-Rush?',
              options: [
                'Friends',
                'A server browser',
                'A community post',
                'A search engine',
              ],
            },
          ],
          multiple_choice: [
            {
              text: 'Which map styles would you like to see more often?',
              options: ['Surf', 'Bhop', 'Kreedz', 'Trikz'],
            },
            {
              text: 'What do you like about the community?',
              options: [
                'Friendly players',
                'Helpful admins',
                'Regular events',
                'Active chat',
              ],
            },
          ],
          text_short: [
            {
              text: 'What is your favourite map name?',
              placeholder: 'Enter a map name',
            },
            {
              text: 'How many hours do you play each week?',
              placeholder: 'Enter the number of hours',
            },
          ],
          text_long: [
            {
              text: 'What could we improve on the servers?',
              placeholder: 'Share your ideas for improvement',
            },
            {
              text: 'Describe your best moment on KZ-Rush.',
              placeholder: 'Tell us about your favourite moment',
            },
          ],
          entity_player: [
            { text: 'Which player would you like to play with?' },
            { text: 'Who is your favourite KZ-Rush player?' },
          ],
          entity_map: [
            { text: 'Which map should we play next?' },
            { text: 'Which map is your favourite?' },
          ],
        },
      },
    },
    createPage: {
      description:
        'Fill in the survey details and build its questions before saving it in this browser.',
      cancel: 'Cancel',
      success: 'Survey created.',
    },
    editPage: {
      title: 'Edit survey',
      description: 'Update the survey details and questions, then save your changes.',
      cancel: 'Cancel',
      submit: 'Save changes',
      success: 'Survey updated.',
      backToList: 'Back to surveys',
      notFound: {
        title: 'Survey not found',
        description: 'This survey does not exist or was deleted.',
      },
      invalidId: {
        title: 'Invalid survey link',
        description:
          'The survey ID in this link is not valid. Return to the list and choose a survey to edit.',
      },
      loadError: {
        title: 'Could not load the survey',
        malformed: 'The saved survey data is damaged or invalid. It has not been changed.',
        unavailable:
          'Browser storage is not available. Check your browser settings and try again.',
        generic: 'The saved survey could not be read. Try again.',
      },
    },
    unsavedChanges: {
      title: 'Discard unsaved changes?',
      description:
        'Your changes to this survey have not been saved. If you leave this page, they will be lost.',
      confirm: 'Discard changes',
      cancel: 'Keep editing',
    },
    editor: {
      detailsTitle: 'Survey details',
      fields: {
        type: 'Survey type',
        typeLocked: 'The survey type cannot be changed after the survey is created.',
        title: 'Title',
        description: 'Description',
        widget: 'Enable widget',
        widgetDescription: 'Allow this survey to be used as a widget.',
        startsAt: 'Starts at',
        endsAt: 'Ends at',
        datePreview: 'Local time:',
      },
      questionTypes: {
        single_choice: 'Single choice',
        multiple_choice: 'Multiple choice',
        text_short: 'Short text',
        text_long: 'Long text',
        entity_player: 'Player',
        entity_map: 'Map',
      },
      steps: {
        sectionTitle: 'Steps',
        sectionDescription:
          'Group questions into steps. Use the arrow buttons to change their order.',
        empty: 'No steps yet. Add a step to start adding questions.',
        title: 'Step {index}',
        titleField: 'Step title',
        titlePlaceholder: 'For example, Introduction',
        add: 'Add step',
        moveUp: 'Move step {index} up',
        moveDown: 'Move step {index} down',
        remove: 'Remove step {index}',
        removeDialog: {
          title: 'Remove step?',
          description:
            'This step contains a title or questions. Removing it will discard that content from this survey.',
          confirm: 'Remove step',
          cancel: 'Cancel',
        },
        questionsEmpty: 'No questions in this step yet.',
      },
      questions: {
        sectionTitle: 'Questions',
        title: 'Question {index}',
        text: 'Question text',
        type: 'Question type',
        required: 'Required',
        answerMode: 'Answer mode',
        answerModeDescription:
          'Choose fixed options to preselect players or maps, or search mode to let participants search later.',
        answerModeFixed: 'Fixed options',
        answerModeSearch: 'Search by participant',
        add: 'Add question',
        moveUp: 'Move question {index} up',
        moveDown: 'Move question {index} down',
        remove: 'Remove question {index}',
        minSelections: 'Minimum selections',
        maxSelections: 'Maximum selections',
        selectionRangeHelp:
          'Use 0 for no minimum. The maximum cannot exceed the number of options.',
        singleChoiceHelp: 'Single choice questions always allow exactly one selection.',
        placeholder: 'Placeholder',
        placeholderHelp: 'Hint shown inside the empty answer field.',
      },
      options: {
        sectionTitle: 'Options',
        choiceHelp: 'People choose their answer from these options.',
        entityHelp: 'Search for a player or map to add it as an answer option.',
        entitySearchHelp: 'Participants will search for a player or map when answering.',
        entitySearchDescription:
          'No fixed options are required in search mode. Participants will search and choose an applicable player or map.',
        empty: 'No options yet.',
        title: 'Option {index}',
        label: 'Option text',
        add: 'Add option',
        moveUp: 'Move option {index} up',
        moveDown: 'Move option {index} down',
        remove: 'Remove option {index}',
        playerPlaceholder: 'Select a player',
        playerSearchPlaceholder: 'Search players',
        playerSearchLabel: 'Search players',
        playerResultsLabel: 'Player options',
        playerEmpty: 'No players found.',
        mapPlaceholder: 'Select a map',
        mapSearchPlaceholder: 'Search maps',
        mapSearchLabel: 'Search maps',
        mapResultsLabel: 'Map options',
        mapEmpty: 'No maps found.',
      },
      validation: {
        title: 'Please fix the following before saving:',
        survey_type_invalid: 'Select a valid survey type.',
        title_required: 'Enter a survey title.',
        starts_at_invalid: 'Enter a valid start date and time.',
        ends_at_invalid: 'Enter a valid end date and time.',
        ends_at_not_after_starts_at: 'The end date must be later than the start date.',
        steps_required: 'Add at least one step.',
        questions_required: 'Add at least one question.',
        question_text_required: 'Enter the question text.',
        question_type_invalid: 'Select a valid question type.',
        single_choice_options_required: 'Single choice questions need at least two options.',
        options_required: 'Add at least one option.',
        min_selections_invalid: 'Enter a valid minimum number of selections.',
        max_selections_invalid: 'Enter a valid maximum number of selections.',
        selection_range_invalid: 'The minimum cannot be greater than the maximum.',
        max_selections_exceeds_options: 'The maximum cannot exceed the number of options.',
        required_min_selections: 'Required questions need a minimum of at least one selection.',
        option_label_required: 'Enter text for this option.',
        option_entity_required: 'Select a player or map for this option.',
      },
      error: {
        title: 'Could not save the survey',
        malformed_data: 'The saved survey data is damaged or invalid. Your form has not been saved.',
        storage_unavailable: 'Browser storage is not available. Your form has not been saved.',
        quota_exceeded: 'Browser storage is full. Your form has not been saved.',
        write_failed: 'The survey could not be saved. Your form has been kept — try again.',
        validation_failed: 'The survey could not be validated. Review the form and try again.',
        not_found: 'The survey no longer exists. Your form has been kept.',
      },
    },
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
