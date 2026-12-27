import { BreadcrumbItem, Breadcrumbs } from '@kz-rush/site-ui'
import { useRouteLink } from '../RouteLink/index.ts'
import { usePageBreadcrumbs } from './PageBreadcrumbs.logic.ts'
import type {
  PageBreadcrumbLinkProps,
  PageBreadcrumbsProps,
} from './types.ts'

function PageBreadcrumbLink({ label, to }: PageBreadcrumbLinkProps) {
  const { href, handleClick } = useRouteLink(to)

  return (
    <BreadcrumbItem href={href} onClick={handleClick}>
      {label}
    </BreadcrumbItem>
  )
}

export function PageBreadcrumbs({ items }: PageBreadcrumbsProps) {
  const { ariaLabel } = usePageBreadcrumbs()

  return (
    <Breadcrumbs aria-label={ariaLabel}>
      {items.map((item, index) =>
        item.to === undefined ? (
          <BreadcrumbItem key={index} current>
            {item.label}
          </BreadcrumbItem>
        ) : (
          <PageBreadcrumbLink key={index} label={item.label} to={item.to} />
        ),
      )}
    </Breadcrumbs>
  )
}
