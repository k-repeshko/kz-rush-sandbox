import { RouterProvider } from 'react-router-dom'
import { I18nProvider } from './i18n/index.ts'
import { router } from './router.tsx'

function App() {
  return (
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  )
}

export default App
