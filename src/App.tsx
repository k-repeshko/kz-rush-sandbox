import { RouterProvider } from 'react-router-dom'
import { I18nProvider } from './i18n/index.ts'
import { router } from './router.tsx'
import { ThemeProvider, ThemedToastContainer } from './theme/index.ts'

function App() {
  return (
    <I18nProvider>
      <ThemeProvider>
        <RouterProvider router={router} />
        <ThemedToastContainer />
      </ThemeProvider>
    </I18nProvider>
  )
}

export default App
