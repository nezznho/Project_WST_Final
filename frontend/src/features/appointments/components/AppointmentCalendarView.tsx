import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { isoDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAppointmentCalendar } from '../hooks'
import type { CalendarDay } from '../types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Utilization band: under 70% ok, 70-100% busy, over 100% overbooked. */
function band(u: number | null) {
  if (u === null) return { bar: 'bg-slate-300', label: 'No capacity set' }
  if (u > 100) return { bar: 'bg-red-500', label: 'Over capacity' }
  if (u >= 70) return { bar: 'bg-amber-500', label: 'Busy' }
  return { bar: 'bg-emerald-500', label: 'Available' }
}

interface Props {
  month: string // YYYY-MM
  serviceId?: string
  onMonthChange: (month: string) => void
  onSelectDay: (date: string) => void
}

/** Month grid: bookings per day vs. slot capacity. Click a day to see its appointments. */
export function AppointmentCalendarView({ month, serviceId, onMonthChange, onSelectDay }: Props) {
  const calendar = useAppointmentCalendar(month, serviceId)
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const today = isoDate(new Date())
  const shift = (delta: number) => {
    const d = new Date(y, m - 1 + delta, 1)
    onMonthChange(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const cells: (CalendarDay | null)[] = [...Array(first.getDay()).fill(null), ...(calendar.data?.days ?? [])]

  return (
    <Card className="p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft /></Button>
          <h2 className="min-w-40 text-center text-lg font-semibold">{first.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}</h2>
          <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next month"><ChevronRight /></Button>
        </div>
        <ul className="flex flex-wrap gap-3 text-xs text-muted-foreground" aria-label="Legend">
          {[['bg-emerald-500', 'Under 70% of slots'], ['bg-amber-500', '70–100%'], ['bg-red-500', 'Over capacity']].map(([c, l]) => (
            <li key={l} className="flex items-center gap-1.5"><span className={cn('h-1.5 w-4 rounded-full', c)} />{l}</li>
          ))}
        </ul>
      </div>

      {calendar.isLoading ? (
        <Skeleton className="h-[28rem]" />
      ) : (
        <div className="overflow-x-auto">
          <div className="grid min-w-[44rem] grid-cols-7 gap-1.5" role="grid">
            {WEEKDAYS.map((d) => <div key={d} className="pb-1 text-center text-xs font-semibold uppercase text-muted-foreground" role="columnheader">{d}</div>)}
            {cells.map((day, i) =>
              day ? (
                <button
                  key={day.date}
                  type="button"
                  role="gridcell"
                  onClick={() => onSelectDay(day.date)}
                  className={cn('flex min-h-24 cursor-pointer flex-col rounded-lg border p-2 text-left transition-colors hover:border-primary/50 hover:bg-accent/40',
                    day.date === today && 'border-primary ring-1 ring-primary')}
                  aria-label={`${day.date}: ${day.booked} booked of ${day.capacity} slots`}
                >
                  <span className={cn('text-sm font-medium', day.date === today && 'text-primary')}>{Number(day.date.slice(8))}</span>
                  {day.total > 0 ? (
                    <>
                      <span className="mt-1 text-xs"><strong className="tabular-nums">{day.booked}</strong><span className="text-muted-foreground"> / {day.capacity || '—'} slots</span></span>
                      {!!day.by_status.cancelled && <span className="text-[11px] text-muted-foreground">{day.by_status.cancelled} cancelled</span>}
                      <span className="mt-auto h-1.5 w-full overflow-hidden rounded-full bg-muted" title={band(day.utilization).label}>
                        <span className={cn('block h-full rounded-full', band(day.utilization).bar)} style={{ width: `${Math.min(day.utilization ?? 0, 100)}%` }} />
                      </span>
                    </>
                  ) : (
                    <span className="mt-1 text-[11px] text-muted-foreground">{day.capacity ? `${day.capacity} slots` : 'Closed'}</span>
                  )}
                </button>
              ) : (
                <div key={`blank-${i}`} aria-hidden />
              ),
            )}
          </div>
        </div>
      )}
    </Card>
  )
}
