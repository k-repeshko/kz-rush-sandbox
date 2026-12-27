import { Button } from '@kz-rush/site-ui'
import { useRouteButtonLink } from './RouteButtonLink.logic.ts'
import type { RouteButtonLinkProps } from './types.ts'

export function RouteButtonLink({ to, ...props }: RouteButtonLinkProps) {
  const { href, handleClick } = useRouteButtonLink(to)

  return <Button {...props} href={href} onClick={handleClick} />
}
