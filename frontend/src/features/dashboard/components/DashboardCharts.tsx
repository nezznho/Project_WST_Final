import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard } from '@/components/common/ChartCard'
import { AXIS, BAR_RADIUS, ChartLegend, ChartTooltip, GRID, HBAR_RADIUS, SERIES, shortDate } from '@/components/charts/chart-theme'
import { humanize } from '@/lib/utils'
import type { DashboardCharts as Charts } from '../types'

interface Props {
  data: Charts | undefined
  loading: boolean
}

/** The five dashboard charts. Each card can switch to a table view. */
export function DashboardCharts({ data, loading }: Props) {
  const perDay = data?.appointments_per_day ?? []
  const byDept = data?.services_by_department ?? []
  const docs = (data?.documents_by_status ?? []).filter((d) => d.total > 0)
  const months = data?.registrations_per_month ?? []
  const top = data?.top_services ?? []

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Change over time -> line (2 series: legend + distinct colors) */}
      <ChartCard
        className="lg:col-span-2"
        title="Appointments per day"
        description="Last 30 days"
        loading={loading}
        empty={!perDay.some((d) => d.total)}
        table={{ columns: [{ key: 'date', label: 'Date' }, { key: 'total', label: 'Total' }, { key: 'completed', label: 'Completed' }, { key: 'cancelled', label: 'Cancelled / no-show' }], rows: perDay }}
      >
        <ChartLegend items={[{ label: 'Total booked', color: SERIES[0] }, { label: 'Completed', color: SERIES[2] }]} />
        <ResponsiveContainer width="100%" height="88%">
          <LineChart data={perDay} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="date" tickFormatter={shortDate} {...AXIS} minTickGap={24} />
            <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
            <Tooltip content={<ChartTooltip labelFormatter={shortDate} />} cursor={{ stroke: AXIS.stroke }} />
            <Line type="monotone" dataKey="total" name="Total booked" stroke={SERIES[0]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
            <Line type="monotone" dataKey="completed" name="Completed" stroke={SERIES[2]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Part-to-whole with few categories -> donut, every slice labeled in the legend */}
      <ChartCard
        title="Document applications"
        description="By status"
        loading={loading}
        empty={docs.length === 0}
        table={{ columns: [{ key: 'status', label: 'Status' }, { key: 'total', label: 'Applications' }], rows: docs.map((d) => ({ ...d, status: humanize(d.status) })) }}
      >
        <div className="flex h-full flex-col">
          <ResponsiveContainer width="100%" height="70%">
            <PieChart>
              <Tooltip content={<ChartTooltip />} />
              <Pie data={docs.map((d) => ({ ...d, name: humanize(d.status) }))} dataKey="total" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={1} stroke="#fff" strokeWidth={2}>
                {docs.map((_, i) => (
                  <Cell key={i} fill={SERIES[i % SERIES.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {docs.map((d, i) => (
              <li key={d.status} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2.5 rounded-sm" style={{ background: SERIES[i] }} aria-hidden />
                  {humanize(d.status)}
                </span>
                <span className="font-medium tabular-nums">{d.total}</span>
              </li>
            ))}
          </ul>
        </div>
      </ChartCard>

      {/* Magnitude by category -> horizontal bars (long department names) */}
      <ChartCard
        className="lg:col-span-2"
        title="Services by department"
        description="Appointments and walk-in consultations, last 30 days"
        loading={loading}
        empty={byDept.length === 0}
        height={300}
        table={{ columns: [{ key: 'department', label: 'Department' }, { key: 'total', label: 'Services' }], rows: byDept }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={byDept} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={4}>
            <CartesianGrid {...GRID} horizontal={false} vertical />
            <XAxis type="number" allowDecimals={false} {...AXIS} />
            <YAxis type="category" dataKey="department" width={130} {...AXIS} axisLine={false} interval={0} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
            <Bar dataKey="total" name="Services" fill={SERIES[0]} radius={HBAR_RADIUS} maxBarSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="New patient registrations"
        description="Per month"
        loading={loading}
        empty={!months.some((m) => m.total)}
        height={300}
        table={{ columns: [{ key: 'label', label: 'Month' }, { key: 'total', label: 'Registrations' }], rows: months }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis dataKey="label" {...AXIS} tickFormatter={(l: string) => l.split(' ')[0]} />
            <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
            <Bar dataKey="total" name="Registrations" fill={SERIES[0]} radius={BAR_RADIUS} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Ranked list -> a simple bar list reads better than a chart for 5 items */}
      <ChartCard
        className="lg:col-span-3"
        title="Top 5 most-used services"
        description="By appointments, last 90 days"
        loading={loading}
        empty={top.length === 0}
        height={top.length * 44 + 8}
      >
        <ol className="space-y-3">
          {top.map((item, i) => {
            const max = top[0]?.total || 1
            return (
              <li key={item.service} className="grid grid-cols-[1.5rem_minmax(8rem,14rem)_1fr_3rem] items-center gap-3 text-sm">
                <span className="text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="truncate font-medium">{item.service}</span>
                <span className="h-2.5 rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full" style={{ width: `${(item.total / max) * 100}%`, background: SERIES[0] }} />
                </span>
                <span className="text-right font-medium tabular-nums">{item.total.toLocaleString('en-PH')}</span>
              </li>
            )
          })}
        </ol>
      </ChartCard>
    </div>
  )
}
