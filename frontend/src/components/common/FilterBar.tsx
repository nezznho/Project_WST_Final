import { RotateCcw, Search } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/utils'

/** One row of filters above a table: search box + any number of filter controls. */
export function FilterBar({ children, onReset, className }: { children: ReactNode; onReset?: () => void; className?: string }) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-end gap-3', className)} role="search">
      {children}
      {onReset && (
        <Button variant="ghost" size="sm" onClick={onReset} className="h-9">
          <RotateCcw /> Reset
        </Button>
      )}
    </div>
  )
}

/** Debounced search input. */
export function SearchFilter({ value, onChange, placeholder = 'Search…', className }: { value?: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const [text, setText] = useState(value ?? '')
  const debounced = useDebounce(text)

  useEffect(() => setText(value ?? ''), [value])
  useEffect(() => {
    if (debounced !== (value ?? '')) onChange(debounced)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="pl-9" />
    </div>
  )
}

interface SelectFilterProps {
  label: string
  value?: string
  onChange: (v: string) => void
  options: { value: string | number; label: string }[]
  allLabel?: string
  className?: string
}

export function SelectFilter({ label, value, onChange, options, allLabel = 'All', className }: SelectFilterProps) {
  return (
    <label className={cn('flex min-w-36 flex-col gap-1 text-xs font-medium text-muted-foreground', className)}>
      {label}
      <Select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </label>
  )
}

export function DateRangeFilter({ from, to, onChange }: { from?: string; to?: string; onChange: (from?: string, to?: string) => void }) {
  return (
    <div className="flex items-end gap-2">
      <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
        From
        <Input type="date" value={from ?? ''} max={to} onChange={(e) => onChange(e.target.value || undefined, to)} className="w-40" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
        To
        <Input type="date" value={to ?? ''} min={from} onChange={(e) => onChange(from, e.target.value || undefined)} className="w-40" />
      </label>
    </div>
  )
}
