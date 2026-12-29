import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout/index.ts'
import type { MessageKey } from './i18n/index.ts'
import { NotFoundPage } from './pages/NotFoundPage/index.ts'
import { SurveyCreatePage } from './pages/Surveys/SurveyCreatePage/index.ts'
import { SurveyEditPage } from './pages/Surveys/SurveyEditPage/index.ts'
import { SurveySubmissionsPage } from './pages/SurveySubmissions/SurveySubmissionsPage/index.ts'
import { SurveySubmissionPage } from './pages/SurveySubmissions/SurveySubmissionPage/index.ts'
import { SurveysPage } from './pages/Surveys/SurveysPage/index.ts'

type AppRouteHandle = {
  titleKey: MessageKey
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <SurveysPage />,
        handle: { titleKey: 'surveys.title' } satisfies AppRouteHandle,
      },
      {
        path: 'surveys/new',
        element: <SurveyCreatePage />,
        handle: { titleKey: 'surveys.create' } satisfies AppRouteHandle,
      },
      {
        path: 'surveys/:survey_id/edit',
        element: <SurveyEditPage />,
        handle: { titleKey: 'surveys.editPage.title' } satisfies AppRouteHandle,
      },
      {
        path: 'surveys/:survey_id/submissions',
        element: <SurveySubmissionsPage />,
        handle: { titleKey: 'submissions.title' } satisfies AppRouteHandle,
      },
      {
        path: 'surveys/:survey_id/submissions/new',
        element: <SurveySubmissionPage />,
        handle: { titleKey: 'submissions.wizard.takeTitle' } satisfies AppRouteHandle,
      },
      {
        path: 'surveys/:survey_id/submissions/:submission_id',
        element: <SurveySubmissionPage />,
        handle: { titleKey: 'submissions.wizard.continueTitle' } satisfies AppRouteHandle,
      },
      {
        path: '*',
        element: <NotFoundPage />,
        handle: { titleKey: 'notFound.title' } satisfies AppRouteHandle,
      },
    ],
  },
], {
  basename: import.meta.env.BASE_URL,
})
