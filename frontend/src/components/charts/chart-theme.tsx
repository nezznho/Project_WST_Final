import type { TooltipProps } from 'recharts'

/**
 * Chart colors: the validated categorical palette (fixed order, never cycled).
 * Slot 1 is also the single-series color. UI chrome keeps the teal brand color.
 */
export const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#6250d6', '#e34948'] as const

export const AXIS = {
  stroke: 'hsl(214 25% 84%)',
  tick: { fill: 'hsl(215 16% 42%)', fontSize: 12 },
  tickLine: false,
} as const

export const GRID = { stroke: 'hsl(214 25% 92%)', strokeDasharray: '0', vertical: false } as const

/** Thin bars with a 4px rounded data-end. */
export const BAR_RADIUS: [number, number, number, number] = [4, 4, 0, 0]
export const HBAR_RADIUS: [number, number, number, number] = [0, 4, 4, 0]

type Formatter = (value: number, name: string) => string

/** Shared tooltip: label on top, one row per series with its color swatch. */
export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter }: TooltipProps<number, string> & {
  labelFormatter?: (label: string) => string
  valueFormatter?: Formatter
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg">
      {label !== undefined && <p className="mb-1 font-medium text-foreground">{labelFormatter ? labelFormatter(String(label)) : String(label)}</p>}
      <ul className="space-y-0.5">
        {payload.map((item) => (
          <li key={String(item.dataKey ?? item.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2.5 rounded-sm" style={{ background: item.color ?? item.payload?.fill }} aria-hidden />
              {item.name}
            </span>
            <span className="font-medium tabular-nums text-foreground">
              {valueFormatter ? valueFormatter(Number(item.value), String(item.name)) : Number(item.value).toLocaleString('en-PH')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Compact legend rendered in HTML (text uses text colors; the swatch carries identity). */
export function ChartLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: item.color }} aria-hidden />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')))
