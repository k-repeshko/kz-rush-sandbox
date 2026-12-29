import type { DataTableColumn, DataTableRowKey, DataTableSorting, ResultStatus } from '@kz-rush/site-ui'
import type { ReactNode } from 'react'

export type DataPageHeader = {
  title: ReactNode
  description?: ReactNode
  breadcrumbs?: ReactNode
  actions?: ReactNode
}

export type DataPageToolbar = {
  start?: ReactNode
  selection?: ReactNode
  end?: ReactNode
}

export type DataPageSorting = {
  value: DataTableSorting
  onChange: (sorting: DataTableSorting) => void
}

export type DataPageColumnVisibility<Row> = {
  columns: readonly DataTableColumn<Row>[]
  visibleColumns: ReadonlySet<string>
  onVisibilityChange: (visibleColumns: Set<string>) => void
  label?: ReactNode
  renderInToolbar?: boolean
}

export type DataPageEmptyState = {
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export type DataPagePagination = {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  previousLabel?: ReactNode
  nextLabel?: ReactNode
  ariaLabel: string
  className?: string
}

export type DataPageResult = {
  status?: ResultStatus
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

export type DataPageProps<Row> = {
  header: DataPageHeader
  toolbar?: DataPageToolbar
  columns: readonly DataTableColumn<Row>[]
  rows: readonly Row[]
  getRowKey: (row: Row, rowIndex: number) => DataTableRowKey
  onRowClick?: (row: Row, rowIndex: number) => void
  isRowClickable?: (row: Row, rowIndex: number) => boolean
  getRowAriaLabel?: (row: Row, rowIndex: number) => string | undefined
  sorting?: DataPageSorting
  columnVisibility?: DataPageColumnVisibility<Row>
  emptyState?: DataPageEmptyState
  pagination?: DataPagePagination
  result?: DataPageResult | null
}
