import { Loader2 } from 'lucide-react'

export function FullPageLoader({ label = 'Loading HealthUP…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-muted-foreground" role="status">
      <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
      <p className="text-sm">{label}</p>
    </div>
  )
}
