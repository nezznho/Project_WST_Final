import { Bell, KeyRound, LogOut, Menu, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useQuery } from '@tanstack/react-query'
import { useLogout, useMe } from '@/features/auth/hooks'
import { dashboardApi } from '@/features/dashboard/api'
import { dashboardKeys } from '@/features/dashboard/hooks'
import { usePermission } from '@/hooks/usePermission'
import { getErrorMessage } from '@/lib/http'
import { humanize, initials } from '@/lib/utils'

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { data: user } = useMe()
  const logout = useLogout()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const { can } = usePermission()
  const summary = useQuery({ queryKey: dashboardKeys.summary, queryFn: dashboardApi.summary, enabled: can('dashboard.view'), refetchInterval: 60_000 })
  const att = summary.data?.attention
  const alerts = att
    ? [
        { label: 'Pending patient verifications', value: att.pending_verifications, to: '/patients?registration_status=pending' },
        { label: 'Overdue document applications', value: att.overdue_document_applications, to: '/documents?overdue=1' },
        { label: 'Unresolved complaints', value: att.unresolved_complaints, to: '/feedback?type=complaint' },
        { label: 'Overdue laboratory requests', value: att.overdue_lab_requests, to: '/laboratory?overdue=1' },
      ].filter((a) => a.value > 0)
    : []
  const alertCount = alerts.reduce((sum, a) => sum + a.value, 0)

  // Global search: looks up patients by name or Patient ID (HUP-YYYY-000001).
  const onSearch = (event: FormEvent) => {
    event.preventDefault()
    const term = query.trim()
    if (term) navigate(`/patients?search=${encodeURIComponent(term)}`)
  }

  const onLogout = () =>
    logout.mutate(undefined, {
      onSuccess: () => {
        toast.success('You have been signed out.')
        navigate('/login', { replace: true })
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    })

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobileNav} aria-label="Open navigation">
        <Menu />
      </Button>

      <form onSubmit={onSearch} className="relative max-w-md flex-1" role="search">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search patients by name or Patient ID…"
          aria-label="Global search"
          className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        />
      </form>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {/* Notification bell: items that need the admin's attention */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Notifications${alertCount ? `, ${alertCount} need attention` : ''}`} className="relative">
              <Bell />
              {alertCount > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white">
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Needs attention</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {alerts.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">You're all caught up.</p>
            ) : (
              alerts.map((a) => (
                <DropdownMenuItem key={a.label} onSelect={() => navigate(a.to)} className="justify-between">
                  {a.label}
                  <span className="rounded-full bg-amber-100 px-2 text-xs font-semibold text-amber-900">{a.value}</span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <span className="grid size-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {user ? initials(user.full_name) : '?'}
              </span>
              <span className="hidden text-left leading-tight md:block">
                <span className="block text-sm font-medium">{user?.full_name}</span>
                <span className="block text-xs text-muted-foreground">{user?.roles[0] ? humanize(user.roles[0]) : ''}</span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <span className="block font-medium">{user?.full_name}</span>
              <span className="block truncate text-xs text-muted-foreground">{user?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/account/password')}>
              <KeyRound /> Change password
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={onLogout} disabled={logout.isPending}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
