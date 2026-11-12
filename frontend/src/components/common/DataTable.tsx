import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Paginated } from '@/types/api'
import { EmptyState } from './EmptyState'

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Column<T> = ColumnDef<T, any>

interface DataTableProps<T> {
  /** Column `id` = the API sort key; set `enableSorting: true` on sortable columns. */
  columns: Column<T>[]
  page: Paginated<T> | undefined
  isLoading?: boolean
  isFetching?: boolean
  sort?: string
  direction?: 'asc' | 'desc'
  onSortChange?: (sort: string, direction: 'asc' | 'desc') => void
  onPageChange?: (page: number) => void
  onPerPageChange?: (perPage: number) => void
  onRowClick?: (row: T) => void
  rowClassName?: (row: T) => string | undefined
  empty?: { icon?: LucideIcon; title: string; description?: string }
}

/**
 * Server-side table: the API does the sorting, filtering and pagination;
 * this component only renders the current page and reports clicks.
 */
export function DataTable<T>({
  columns,
  page,
  isLoading,
  isFetching,
  sort,
  direction = 'desc',
  onSortChange,
  onPageChange,
  onPerPageChange,
  onRowClick,
  rowClassName,
  empty = { title: 'No records found', description: 'Try changing the search or filters.' },
}: DataTableProps<T>) {
  const sorting: SortingState = sort ? [{ id: sort, desc: direction === 'desc' }] : []

  const table = useReactTable({
    data: page?.data ?? [],
    columns,
    state: { sorting },
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    getCoreRowModel: getCoreRowModel(),
  })

  const toggleSort = (id: string) => {
    if (!onSortChange) return
    onSortChange(id, sort === id && direction === 'asc' ? 'desc' : sort === id ? 'asc' : 'desc')
  }

  const meta = page?.meta

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className={cn('transition-opacity', isFetching && !isLoading && 'opacity-60')}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sortable = header.column.getCanSort() && !!onSortChange
                  const active = sort === header.column.id
                  return (
                    <TableHead key={header.id} style={{ width: header.column.columnDef.size !== 150 ? header.column.columnDef.size : undefined }}
                      aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined}>
                      {header.isPlaceholder ? null : sortable ? (
                        <button type="button" onClick={() => toggleSort(header.column.id)} className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-foreground">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {active ? direction === 'asc' ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-40" />}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {columns.map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-36" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length}>
                  <EmptyState icon={empty.icon} title={empty.title} description={empty.description} />
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(row.original) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(onRowClick && 'cursor-pointer focus-visible:bg-accent', rowClassName?.(row.original))}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-foreground">{formatNumber(meta.from)}</strong>–<strong className="text-foreground">{formatNumber(meta.to)}</strong> of{' '}
              <strong className="text-foreground">{formatNumber(meta.total)}</strong>
            </span>
            {onPerPageChange && (
              <select
                value={meta.per_page}
                onChange={(e) => onPerPageChange(Number(e.target.value))}
                className="h-8 cursor-pointer rounded-md border bg-card px-2 text-sm"
                aria-label="Rows per page"
              >
                {[10, 15, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>{n} / page</option>
                ))}
              </select>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={meta.current_page <= 1} onClick={() => onPageChange?.(meta.current_page - 1)}>
              <ChevronLeft /> Previous
            </Button>
            <span className="tabular-nums">
              Page {meta.current_page} of {meta.last_page}
            </span>
            <Button variant="outline" size="sm" disabled={meta.current_page >= meta.last_page} onClick={() => onPageChange?.(meta.current_page + 1)}>
              Next <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
