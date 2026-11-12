import { BarChart3, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { EmptyState } from './EmptyState'

interface ChartCardProps {
  title: string
  description?: string
  loading?: boolean
  empty?: boolean
  height?: number
  actions?: ReactNode
  className?: string
  /** Accessible table view of the same data (toggle in the header). */
  table?: { columns: { key: string; label: string }[]; rows: Record<string, unknown>[] }
  children: ReactNode
}

export function ChartCard({ title, description, loading, empty, height = 260, actions, className, table, children }: ChartCardProps) {
  const [showTable, setShowTable] = useState(false)

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-row items-start justify-between gap-3 pb-2">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription className="mt-1">{description}</CardDescription>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {actions}
          {table && !loading && !empty && (
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              className="grid size-8 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label={showTable ? 'Show chart' : 'Show data table'}
              title={showTable ? 'Show chart' : 'Show data table'}
            >
              {showTable ? <BarChart3 className="size-4" /> : <Table2 className="size-4" />}
            </button>
          )}
        </div>
      </CardHeader>
      <div className="px-5 pb-5">
        {loading ? (
          <Skeleton style={{ height }} className="w-full" />
        ) : empty ? (
          <div style={{ height }} className="grid place-items-center">
            <EmptyState title="No data yet" description="Nothing to show for this period." className="py-0" />
          </div>
        ) : showTable && table ? (
          <div style={{ maxHeight: height }} className="overflow-y-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  {table.columns.map((c) => (
                    <TableHead key={c.key}>{c.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row, i) => (
                  <TableRow key={i}>
                    {table.columns.map((c) => (
                      <TableCell key={c.key} className="tabular-nums">{String(row[c.key] ?? '—')}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div style={{ height }} className="w-full">{children}</div>
        )}
      </div>
    </Card>
  )
}
