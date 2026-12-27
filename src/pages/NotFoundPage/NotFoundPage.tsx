import { NotFoundPageView } from './NotFoundPageView.tsx'
import { useNotFoundPage } from './NotFoundPage.logic.ts'

export function NotFoundPage() {
  const view = useNotFoundPage()

  return <NotFoundPageView {...view} />
}
