import './PageLayout.scss'
import type { PageLayoutProps } from './types.ts'

export function PageLayoutView({ children }: PageLayoutProps) {
  return <div className="page-layout">{children}</div>
}
