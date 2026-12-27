import { Link } from '@kz-rush/site-ui'
import { useRouteLink } from './RouteLink.logic.ts'
import type { RouteLinkProps } from './types.ts'

export function RouteLink({ to, ...props }: RouteLinkProps) {
  const { href, handleClick } = useRouteLink(to)

  return <Link {...props} href={href} onClick={handleClick} />
}
