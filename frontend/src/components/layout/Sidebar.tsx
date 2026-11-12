import { ChevronDown, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { filterNavigation, navigation, type NavItem } from '@/config/navigation'
import { usePermission } from '@/hooks/usePermission'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'

interface SidebarProps {
  /** Desktop: icons-only mode */
  collapsed: boolean
  onToggleCollapsed: () => void
  /** Mobile/tablet: off-canvas drawer state */
  mobileOpen: boolean
  onCloseMobile: () => void
}

export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const { can } = usePermission()
  const items = filterNavigation(navigation, can)
  const location = useLocation()

  // Close the mobile drawer after navigating (onCloseMobile is a stable callback)
  useEffect(() => {
    onCloseMobile()
  }, [location.pathname, onCloseMobile])

  return (
    <>
      {/* Backdrop for the mobile drawer */}
      <div
        className={cn('fixed inset-0 z-30 bg-slate-900/40 lg:hidden', mobileOpen ? 'block' : 'hidden')}
        onClick={onCloseMobile}
        aria-hidden
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-sidebar-border bg-sidebar transition-[width,transform] duration-200',
          'w-64 -translate-x-full lg:translate-x-0',
          mobileOpen && 'translate-x-0',
          collapsed && 'lg:w-[4.25rem]',
        )}
        aria-label="Main navigation"
      >
        <div className={cn('flex h-16 shrink-0 items-center border-b border-sidebar-border px-4', collapsed && 'lg:justify-center lg:px-0')}>
          <BrandMark compact={collapsed} className={cn(collapsed && 'lg:[&>span:last-child]:hidden')} />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {items.map((item) =>
              item.children ? (
                <NavGroup key={item.label} item={item} collapsed={collapsed} />
              ) : (
                <li key={item.path}>
                  <NavEntry item={item} collapsed={collapsed} />
                </li>
              ),
            )}
          </ul>
        </nav>

        <div className="hidden shrink-0 border-t border-sidebar-border p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  )
}

function NavEntry({ item, collapsed, nested = false }: { item: NavItem; collapsed: boolean; nested?: boolean }) {
  const Icon = item.icon
  const link = (
    <NavLink
      to={item.path!}
      // "/settings" should not stay active on "/settings/backups"
      end={item.path === '/settings'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-accent hover:text-accent-foreground',
          isActive && 'bg-accent text-accent-foreground',
          nested && !collapsed && 'py-1.5 pl-9 font-normal',
          collapsed && 'lg:justify-center lg:px-0',
        )
      }
    >
      <Icon className={cn('size-[18px] shrink-0', nested && !collapsed && 'size-4')} aria-hidden />
      <span className={cn('truncate', collapsed && 'lg:sr-only')}>{item.label}</span>
    </NavLink>
  )

  if (!collapsed) return link

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" className="hidden lg:block">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

function NavGroup({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const location = useLocation()
  const childActive = item.children!.some((child) => child.path && location.pathname.startsWith(child.path))
  // Open by default while one of its pages is active; the user can still toggle it.
  const [manualOpen, setManualOpen] = useState<boolean | null>(null)
  const open = manualOpen ?? childActive
  const setOpen = (fn: (v: boolean) => boolean) => setManualOpen(fn(open))
  const Icon = item.icon

  // Icons-only mode: show the children directly (each with a tooltip)
  if (collapsed) {
    return (
      <>
        <li className="hidden lg:block">
          <div className="mx-auto my-2 h-px w-6 bg-border" aria-hidden />
        </li>
        {item.children!.map((child) => (
          <li key={child.path}>
            <NavEntry item={child} collapsed />
          </li>
        ))}
      </>
    )
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-accent hover:text-accent-foreground',
          childActive && 'text-accent-foreground',
        )}
      >
        <Icon className="size-[18px] shrink-0" aria-hidden />
        <span className="flex-1 truncate text-left">{item.label}</span>
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <ul className="mt-1 space-y-0.5">
          {item.children!.map((child) => (
            <li key={child.path}>
              <NavEntry item={child} collapsed={false} nested />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
