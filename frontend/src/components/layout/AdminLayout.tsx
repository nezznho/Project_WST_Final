import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { Breadcrumbs } from './Breadcrumbs'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

const COLLAPSED_KEY = 'healthup.sidebar.collapsed'

/** The Super Admin shell: sidebar + top bar + breadcrumbs + page content. */
export function AdminLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggleCollapsed = () =>
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1')
      return !value
    })

  const closeMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Sidebar
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={closeMobile}
        />
        <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[4.25rem]' : 'lg:pl-64')}>
          <Topbar onOpenMobileNav={() => setMobileOpen(true)} />
          <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Breadcrumbs />
            {/* Reset the boundary when the route changes so one broken page doesn't stick */}
            <ErrorBoundary key={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </main>
          <footer className="border-t px-6 py-3 text-center text-xs text-muted-foreground">
            HealthUP · Municipal Health Office of Bongabong, Oriental Mindoro
          </footer>
        </div>
      </div>
    </TooltipProvider>
  )
}
