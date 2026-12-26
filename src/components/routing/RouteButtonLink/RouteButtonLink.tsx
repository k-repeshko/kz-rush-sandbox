import { Button } from '@kz-rush/site-ui'
import type { LinkButtonProps } from '@kz-rush/site-ui'
import { useRouteButtonLink } from './RouteButtonLink.logic.ts'

export interface RouteButtonLinkProps extends Omit<LinkButtonProps, 'href' | 'onClick'> {
  to: string
}

export function RouteButtonLink({ to, ...props }: RouteButtonLinkProps) {
  const { href, handleClick } = useRouteButtonLink(to)

  return <Button {...props} href={href} onClick={handleClick} />
}
