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
import './SurveySubmissionsPage.scss'
import { PageLayout } from '../../components/layout/PageLayout/index.ts'
import { PageBreadcrumbs } from '../../components/routing/PageBreadcrumbs/index.ts'
import { RouteButtonLink } from '../../components/routing/RouteButtonLink/index.ts'
import { RouteLink } from '../../components/routing/RouteLink/index.ts'
import type {
  SubmissionColumnId,
  SubmissionRow,
} from './SurveySubmissionsPage.logic.ts'
import type { SurveySubmissionsPageViewProps } from './types.ts'

export function SurveySubmissionsPageView(page: SurveySubmissionsPageViewProps) {
  const columns: (DataTableColumn<SubmissionRow> & { id: SubmissionColumnId })[] = [
    {
      id: 'player',
      header: page.columns.player,
      sortable: true,
      cell: (row) => row.playerName,
    },
    {
      id: 'type',
      header: page.columns.type,
      sortable: true,
      cell: (row) => <Badge variant={row.typeBadgeVariant}>{row.typeLabel}</Badge>,
    },
    {
      id: 'status',
      header: page.columns.status,
      sortable: true,
      cell: (row) => (
        <Badge variant={row.statusBadgeVariant}>{row.statusLabel}</Badge>
      ),
    },
    {
      id: 'createdAt',
      header: page.columns.createdAt,
      sortable: true,
      cell: (row) => (
        <FormattedDateTime value={row.createdAt} format="LLL" lang={page.language} />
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
          {row.status === 'in_progress' ? (
            <RouteLink to={row.continueTo} aria-label={row.continueLabel}>
              {page.continueLabel}
            </RouteLink>
          ) : (
            <Button type="button" size="sm" variant="outline" disabled>
              {page.continueLabel}
            </Button>
          )}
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

  if (page.problem !== null) {
    return (
      <PageLayout>
        <PageBreadcrumbs items={page.breadcrumbs} />
        <Result
          status="error"
          title={page.problem.title}
          description={page.problem.description}
          actions={
            <ActionGroup>
              {page.canRetry ? (
                <Button type="button" onClick={page.reload}>
                  {page.retryLabel}
                </Button>
              ) : null}
              <RouteButtonLink to="/">{page.backToSurveysLabel}</RouteButtonLink>
            </ActionGroup>
          }
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <PageHeader
        title={page.surveyTitle || page.pageTitle}
        description={page.pageDescription}
        breadcrumbs={<PageBreadcrumbs items={page.breadcrumbs} />}
        actions={
          page.surveyId !== null ? (
            <RouteButtonLink
              to={`/surveys/${page.surveyId}/submissions/new`}
              aria-label={page.takeLabel}
            >
              {page.takeSurveyLabel}
            </RouteButtonLink>
          ) : undefined
        }
      />
      <DataTableToolbar
        start={
          <>
            <div className="survey-submissions-page__player-filter">
              <Input
                type="search"
                value={page.playerQuery}
                onChange={(event) =>
                  page.handlePlayerQueryChange(event.currentTarget.value)
                }
                placeholder={page.playerSearchPlaceholder}
                aria-label={page.playerSearchLabel}
              />
            </div>
            <div className="survey-submissions-page__filter">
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
            <div className="survey-submissions-page__filter">
              <Select
                value={page.statusFilter}
                aria-label={page.statusFilterLabel}
                onChange={(event) =>
                  page.handleStatusFilterChange(event.currentTarget.value)
                }
              >
                <option value="">{page.allStatusesLabel}</option>
                <option value="in_progress">{page.inProgressLabel}</option>
                <option value="completed">{page.completedLabel}</option>
              </Select>
            </div>
          </>
        }
        end={
          <DataTableColumnVisibility
            columns={columns}
            visibleColumns={page.visibleColumns}
            onVisibilityChange={page.handleColumnVisibilityChange}
            label={page.columnVisibilityLabel}
          />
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
          className="survey-submissions-page__pagination"
        />
      )}
    </PageLayout>
  )
}
