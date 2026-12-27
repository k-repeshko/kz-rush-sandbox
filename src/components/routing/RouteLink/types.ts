import type { Link } from '@kz-rush/site-ui'
import type { ComponentPropsWithoutRef } from 'react'

type SiteUiLinkProps = ComponentPropsWithoutRef<typeof Link>

export type RouteLinkProps = Omit<SiteUiLinkProps, 'href' | 'onClick'> & {
  to: string
}
