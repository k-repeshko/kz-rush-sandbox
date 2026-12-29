import {
  DataTable,
  DataTableColumnVisibility,
  DataTableToolbar,
  PageHeader,
  Pagination,
  Result,
} from '@kz-rush/site-ui'
import { PageLayout } from '../../layout/PageLayout/index.ts'
import type { DataPageProps } from './types.ts'

export function DataPageView<Row>(page: DataPageProps<Row>) {
  const hasToolbar =
    page.toolbar !== undefined || page.columnVisibility !== undefined

  if (page.result !== null && page.result !== undefined) {
    return (
      <PageLayout>
        <PageHeader
          title={page.header.title}
          description={page.header.description}
          breadcrumbs={page.header.breadcrumbs}
          actions={page.header.actions}
        />
        <Result
          status={page.result.status}
          title={page.result.title}
          description={page.result.description}
          actions={page.result.actions}
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader
        title={page.header.title}
        description={page.header.description}
        breadcrumbs={page.header.breadcrumbs}
        actions={page.header.actions}
      />
      {hasToolbar ? (
        <DataTableToolbar
          start={page.toolbar?.start}
          selection={page.toolbar?.selection}
          end={
            <>
              {page.columnVisibility !== undefined &&
              page.columnVisibility.renderInToolbar !== false ? (
                <DataTableColumnVisibility
                  columns={page.columnVisibility.columns}
                  visibleColumns={page.columnVisibility.visibleColumns}
                  onVisibilityChange={page.columnVisibility.onVisibilityChange}
                  label={page.columnVisibility.label}
                />
              ) : null}
              {page.toolbar?.end}
            </>
          }
        />
      ) : null}
      <DataTable
        columns={page.columns}
        data={page.rows}
        getRowKey={page.getRowKey}
        onRowClick={page.onRowClick}
        isRowClickable={page.isRowClickable}
        getRowAriaLabel={page.getRowAriaLabel}
        sorting={page.sorting?.value}
        onSortChange={page.sorting?.onChange}
        columnVisibility={
          page.columnVisibility === undefined
            ? undefined
            : { visibleColumns: page.columnVisibility.visibleColumns }
        }
        emptyTitle={page.emptyState?.title}
        emptyDescription={page.emptyState?.description}
        emptyAction={page.emptyState?.action}
      />
      {page.pagination !== undefined ? (
        <Pagination
          page={page.pagination.page}
          pageCount={page.pagination.pageCount}
          onPageChange={page.pagination.onPageChange}
          previousLabel={page.pagination.previousLabel}
          nextLabel={page.pagination.nextLabel}
          aria-label={page.pagination.ariaLabel}
          className={page.pagination.className}
        />
      ) : null}
    </PageLayout>
  )
}
