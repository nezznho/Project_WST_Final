import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Shows a value the API already masked (e.g. "J*** D** S.", "09** *** 4567").
 * The lock icon reminds users the full value is protected under RA 10173.
 */
export function MaskedText({ value, className }: { value: string | null | undefined; className?: string }) {
  if (!value) return <span className="text-muted-foreground">—</span>
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-mono text-[13px]', className)} title="Masked under the Data Privacy Act (RA 10173)">
      <Lock className="size-3 shrink-0 text-muted-foreground" aria-hidden />
      <span>{value}</span>
      <span className="sr-only">(masked)</span>
    </span>
  )
}

/** Badge-like marker for confidential records. */
export function ConfidentialTag({ label = 'Confidential record' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
      <Lock className="size-3" aria-hidden />
      {label}
    </span>
  )
}
