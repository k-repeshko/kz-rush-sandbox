import { Button, Result } from '@kz-rush/site-ui'
import { useNotFoundPage } from './NotFoundPage.logic.ts'

export function NotFoundPage() {
  const { title, description, actionLabel, goToSurveys } = useNotFoundPage()

  return (
    <Result
      status="error"
      title={title}
      description={description}
      actions={
        <Button type="button" onClick={goToSurveys}>
          {actionLabel}
        </Button>
      }
    />
  )
}
