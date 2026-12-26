import { useHref, useLinkClickHandler } from 'react-router-dom'

export function useRouteLink(to: string) {
  const href = useHref(to)
  const handleClick = useLinkClickHandler(to)

  return { href, handleClick }
}
