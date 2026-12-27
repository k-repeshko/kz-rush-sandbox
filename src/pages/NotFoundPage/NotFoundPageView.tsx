import { Button, Result } from '@kz-rush/site-ui'
import './NotFoundPage.scss'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import type { NotFoundPageViewProps } from './types.ts'

export function NotFoundPageView({
  title,
  description,
  actionLabel,
  breadcrumbs,
  goToSurveys,
}: NotFoundPageViewProps) {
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
