import {
  ActionGroup,
  StandaloneLayout,
  StandaloneLayoutContent,
  StandaloneLayoutFooter,
  StandaloneLayoutHeader,
} from '@kz-rush/site-ui'
import { Outlet } from 'react-router-dom'
import { LanguageSwitch } from '../LanguageSwitch/index.ts'
import { ThemeSwitch } from '../ThemeSwitch/index.ts'
import { RouteLink } from '../../routing/RouteLink/index.ts'
import { useAppLayout } from './AppLayout.logic.ts'

export function AppLayout() {
  const { brandName, navigationLabel, surveysLinkLabel, copyright } = useAppLayout()

  return (
    <StandaloneLayout>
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

      <StandaloneLayoutContent>
        <Outlet />
      </StandaloneLayoutContent>

      <StandaloneLayoutFooter>
        <span>{copyright}</span>
      </StandaloneLayoutFooter>
    </StandaloneLayout>
  )
}
