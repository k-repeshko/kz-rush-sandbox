import { Button, Result } from '@kz-rush/site-ui'
import './styles.css'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { useNotFoundPage } from './NotFoundPage.logic.ts'

export function NotFoundPage() {
  const { title, description, actionLabel, breadcrumbs, goToSurveys } =
    useNotFoundPage()

  return (
    <div className="not-found-page">
      <PageBreadcrumbs items={breadcrumbs} />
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
    </div>
  )
}
