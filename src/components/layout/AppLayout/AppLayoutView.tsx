import {
  ActionGroup,
  StandaloneLayout,
  StandaloneLayoutContent,
  StandaloneLayoutFooter,
  StandaloneLayoutHeader,
} from '@kz-rush/site-ui'
import { LanguageSwitch } from '../LanguageSwitch/index.ts'
import { ThemeSwitch } from '../ThemeSwitch/index.ts'
import { RouteLink } from '../../routing/RouteLink/index.ts'
import './AppLayout.scss'
import type { AppLayoutViewProps } from './types.ts'

export function AppLayoutView({
  brandName,
  navigationLabel,
  surveysLinkLabel,
  copyright,
  children,
}: AppLayoutViewProps) {
  return (
    <StandaloneLayout className="app-layout">
      <StandaloneLayoutHeader>
        <ActionGroup justify="between" align="center" wrap>
          <ActionGroup align="center" wrap>
            <strong>
              <RouteLink to="/">{brandName}</RouteLink>
            </strong>
            <nav aria-label={navigationLabel}>
              <ActionGroup align="center">
                <RouteLink to="/">{surveysLinkLabel}</RouteLink>
              </ActionGroup>
            </nav>
          </ActionGroup>
          <ActionGroup align="center" wrap>
            <ThemeSwitch />
            <LanguageSwitch />
          </ActionGroup>
        </ActionGroup>
      </StandaloneLayoutHeader>

      <StandaloneLayoutContent>{children}</StandaloneLayoutContent>

      <StandaloneLayoutFooter>
        <span>{copyright}</span>
      </StandaloneLayoutFooter>
    </StandaloneLayout>
  )
}
