import type { LinkButtonProps } from '@kz-rush/site-ui'

export type RouteButtonLinkProps = Omit<LinkButtonProps, 'href' | 'onClick'> & {
  to: string
}
