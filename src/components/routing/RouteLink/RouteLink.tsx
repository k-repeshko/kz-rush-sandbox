import { Link } from '@kz-rush/site-ui'
import type { ComponentPropsWithoutRef } from 'react'
import { useRouteLink } from './RouteLink.logic.ts'

type SiteUiLinkProps = ComponentPropsWithoutRef<typeof Link>

export interface RouteLinkProps extends Omit<SiteUiLinkProps, 'href' | 'onClick'> {
  to: string
}

export function RouteLink({ to, ...props }: RouteLinkProps) {
  const { href, handleClick } = useRouteLink(to)

  return <Link {...props} href={href} onClick={handleClick} />
}
