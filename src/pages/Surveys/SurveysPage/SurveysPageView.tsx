import {
  ActionGroup,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DataTableColumnVisibility,
  DataTableToolbar,
  FormattedDateTime,
  Input,
  PageHeader,
  Pagination,
  Result,
  Select,
} from '@kz-rush/site-ui'
import type { DataTableColumn } from '@kz-rush/site-ui'
import './SurveysPage.scss'
import { PageLayout } from '../../../components/layout/PageLayout/index.ts'
import { PageBreadcrumbs } from '../../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../../components/routing/RouteButtonLink/index.ts'
import { RouteLink } from '../../../components/routing/RouteLink/index.ts'
import type { SurveyColumnId, SurveyRow } from './SurveysPage.logic.ts'
import type { SurveysPageViewProps } from './types.ts'

export function SurveysPageView(page: SurveysPageViewProps) {
  const columns: (DataTableColumn<SurveyRow> & { id: SurveyColumnId })[] = [
    {
      id: 'title',
      header: page.columns.title,
      sortable: true,
      cell: (row) => row.title,
    },
    {
      id: 'type',
      header: page.columns.type,
      sortable: true,
      cell: (row) => <Badge variant={row.typeBadgeVariant}>{row.typeLabel}</Badge>,
    },
    {
      id: 'startsAt',
      header: page.columns.startsAt,
      sortable: true,
      cell: (row) => (
        <FormattedDateTime value={row.startsAt} format="LLL" lang={page.language} />
      ),
    },
    {
      id: 'endsAt',
      header: page.columns.endsAt,
      sortable: true,
      cell: (row) => (
        <FormattedDateTime value={row.endsAt} format="LLL" lang={page.language} />
      ),
    },
    {
      id: 'updatedAt',
      header: page.columns.updatedAt,
      sortable: true,
      cell: (row) => (
        <FormattedDateTime value={row.updatedAt} format="LLL" lang={page.language} />
      ),
    },
    {
      id: 'actions',
      header: page.columns.actions,
      sortable: true,
      cell: (row) => (
        <ActionGroup wrap>
          <RouteLink to={row.submissionsTo} aria-label={row.submissionsLabel}>
            {page.submissionsLabel}
          </RouteLink>
          <RouteLink to={row.editTo} aria-label={row.editLabel}>
            {page.editLabel}
          </RouteLink>
          <ConfirmDialog
            title={page.deleteDialogTitle}
            description={row.deleteDescription}
            confirmLabel={page.deleteDialogConfirmLabel}
            cancelLabel={page.deleteDialogCancelLabel}
            confirmVariant="destructive"
            onConfirm={() => page.handleDelete(row.id)}
          >
            {(triggerProps) => (
              <Button
                {...triggerProps}
                type="button"
                variant="destructive"
                size="sm"
                aria-label={row.deleteLabel}
              >
                {page.deleteLabel}
              </Button>
            )}
          </ConfirmDialog>
        </ActionGroup>
      ),
    },
  ]

  return (
    <PageLayout>
      <PageHeader
        title={page.pageTitle}
        description={page.pageDescription}
        breadcrumbs={<PageBreadcrumbs items={page.breadcrumbs} />}
      />

      {page.status === 'error' ? (
        <Result
          status="error"
          title={page.errorTitle}
          description={page.errorDescription}
          actions={
            <Button type="button" onClick={page.reload}>
              {page.retryLabel}
            </Button>
          }
        />
      ) : (
        <>
          <DataTableToolbar
            start={
              <>
                <div className="surveys-page__search-control">
                  <Input
                    type="search"
                    value={page.searchQuery}
                    onChange={(event) =>
                      page.handleSearchChange(event.currentTarget.value)
                    }
                    placeholder={page.searchPlaceholder}
                    aria-label={page.searchLabel}
                  />
                </div>
                <div className="surveys-page__type-filter">
                  <Select
                    value={page.typeFilter}
                    aria-label={page.typeFilterLabel}
                    onChange={(event) =>
                      page.handleTypeFilterChange(event.currentTarget.value)
                    }
                  >
                    <option value="">{page.allTypesLabel}</option>
                    <option value="poll">{page.pollTypeLabel}</option>
                    <option value="vote">{page.voteTypeLabel}</option>
                  </Select>
                </div>
              </>
            }
            end={
              <>
                <Button type="button" variant="outline" onClick={page.handleGenerate}>
                  {page.generateLabel}
                </Button>
                <DataTableColumnVisibility
                  columns={columns}
                  visibleColumns={page.visibleColumns}
                  onVisibilityChange={page.handleColumnVisibilityChange}
                  label={page.columnVisibilityLabel}
                />
                <div className="surveys-page__create-action">
                  <RouteButtonLink to="/surveys/new">{page.createLabel}</RouteButtonLink>
                </div>
              </>
            }
          />
          <DataTable
            columns={columns}
            data={page.rows}
            getRowKey={(row) => row.id}
            sorting={page.sorting}
            onSortChange={page.handleSortChange}
            columnVisibility={{ visibleColumns: page.visibleColumns }}
            emptyTitle={page.isFilteredEmpty ? page.filteredEmptyTitle : page.emptyTitle}
            emptyDescription={
              page.isFilteredEmpty
                ? page.filteredEmptyDescription
                : page.emptyDescription
            }
          />
          {page.pageCount > 1 && (
            <Pagination
              page={page.currentPage}
              pageCount={page.pageCount}
              onPageChange={page.handlePageChange}
              previousLabel={page.paginationPreviousLabel}
              nextLabel={page.paginationNextLabel}
              aria-label={page.paginationLabel}
              className="surveys-page__pagination"
            />
          )}
        </>
      )}
    </PageLayout>
  )
}
