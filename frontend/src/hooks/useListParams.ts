import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export type ParamValue = string | number | boolean | null | undefined

/**
 * List state (page, search, sort, filters) lives in the URL query string,
 * so refresh, back/forward and shared links keep the same view.
 *
 *   const { params, setParams } = useListParams({ sort: 'name', direction: 'asc' })
 *   setParams({ status: 'active' })   // also resets to page 1
 */
export function useListParams(defaults: Record<string, string> = {}) {
  const [searchParams, setSearchParams] = useSearchParams()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableDefaults = useMemo(() => defaults, [JSON.stringify(defaults)])

  const params = useMemo<Record<string, string>>(
    () => ({ ...stableDefaults, ...Object.fromEntries(searchParams.entries()) }),
    [searchParams, stableDefaults],
  )

  const setParams = useCallback(
    (patch: Record<string, ParamValue>) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)
          for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === null || value === '' || value === false) next.delete(key)
            else next.set(key, String(value))
          }
          if (!('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const reset = useCallback(() => setSearchParams(new URLSearchParams(), { replace: true }), [setSearchParams])

  return { params, setParams, reset }
}
