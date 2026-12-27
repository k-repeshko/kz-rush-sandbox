import { Button, Result } from '@kz-rush/site-ui'
import { PageLayout } from '../../components/layout/PageLayout/index.ts'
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
    <PageLayout>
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
    </PageLayout>
  )
}
