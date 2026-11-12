import { ChevronRight, Home } from 'lucide-react'
import { Fragment } from 'react'
import { Link, useMatches } from 'react-router-dom'

/**
 * Breadcrumbs come from each route's `handle.crumb` (see routes/router.tsx).
 *   { path: 'staff', handle: { crumb: 'Staff Management' } }
 */
export interface RouteHandle {
  crumb?: string
}

export function Breadcrumbs() {
  const crumbs = useMatches()
    .filter((match) => (match.handle as RouteHandle | undefined)?.crumb)
    .map((match) => ({ label: (match.handle as RouteHandle).crumb!, path: match.pathname }))

  if (crumbs.length === 0) return null

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link to="/dashboard" className="flex items-center hover:text-foreground" aria-label="Home">
            <Home className="size-3.5" />
          </Link>
        </li>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.path + crumb.label}>
            <li aria-hidden>
              <ChevronRight className="size-3.5" />
            </li>
            <li>
              {index === crumbs.length - 1 ? (
                <span className="font-medium text-foreground" aria-current="page">
                  {crumb.label}
                </span>
              ) : (
                <Link to={crumb.path} className="hover:text-foreground">
                  {crumb.label}
                </Link>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}
