export type PageBreadcrumb = {
  label: string
  to?: string
}

export type PageBreadcrumbsProps = {
  items: readonly PageBreadcrumb[]
}

export type PageBreadcrumbLinkProps = PageBreadcrumb & { to: string }
