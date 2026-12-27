import { Outlet } from 'react-router-dom'
import { useAppLayout } from './AppLayout.logic.ts'
import { AppLayoutView } from './AppLayoutView.tsx'

export function AppLayout() {
  const { brandName, navigationLabel, surveysLinkLabel, copyright } = useAppLayout()

  return (
    <AppLayoutView
      brandName={brandName}
      navigationLabel={navigationLabel}
      surveysLinkLabel={surveysLinkLabel}
      copyright={copyright}
    >
      <Outlet />
    </AppLayoutView>
  )
}
