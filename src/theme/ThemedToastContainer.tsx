import { RushToastContainer } from '@kz-rush/site-ui'
import { useTheme } from './useTheme.ts'

export function ThemedToastContainer() {
  const { theme } = useTheme()

  return <RushToastContainer theme={theme} />
}
